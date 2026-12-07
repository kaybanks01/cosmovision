import os
import sys
import sqlite3
import json
import time
import datetime
import urllib.request
import os
import urllib.error
from flask import Flask, request, session, jsonify, send_from_directory, abort
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.secret_key = "change-this-secret-before-submitting"   
DB = os.environ.get("COSMO_DB", "cosmovision.db")

NASA_KEY = os.environ.get("NASA_KEY")

OPENAI_KEY = os.environ.get("OPENAI_KEY")
GEMINI_KEY = os.environ.get("GEMINI_KEY")
GEMINI_MODEL = "gemini-3.8-flash"   
OPENAI_MODEL = "gpt-5.4-mini"  
cache = {}  


def db():
    """Open the database. Rows can be read by column name."""
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con


def setup():
    """First run only: create the tables and one demo user."""
    first_time = not os.path.exists(DB)
    con = db()
    if first_time:
        con.executescript(open("schema.sql").read())
        con.execute("INSERT INTO users (name, password_hash) VALUES (?, ?)",
                    ("demo", generate_password_hash("demo1234")))
        con.commit()
    con.close()


# ---------- pages ----------
@app.route("/")
def home():
    return send_from_directory(".", "index.html")


@app.route("/<path:name>")
def files(name):

    if not name.endswith((".html", ".css", ".js", ".jpg", ".gif", ".png")):
        abort(404)
    return send_from_directory(".", name)


# NASA and space news
def get_json(url, minutes):
    """Download JSON from a web address. Reuse the saved answer if it is newer than `minutes`."""
    now = time.time()
    if url in cache and now - cache[url][0] < minutes * 60:
        return cache[url][1]
    req = urllib.request.Request(url, headers={"User-Agent": "CosmoVision-student-project"})
    with urllib.request.urlopen(req, timeout=10) as response:
        data = json.loads(response.read().decode("utf-8"))
    cache[url] = (now, data)
    return data


def good_picture(d):
    """True if this APOD entry has a real picture (not NASA's logo or a placeholder)."""
    if d.get("title") == "NASA Science":
        return False
    if "logo" in str(d.get("url", "")).lower():
        return False
    return True


def picture_from_news(explanation):
    """Backup plan: NASA's own picture-of-the-day post, found through the space news API."""
    d = get_json("https://api.spaceflightnewsapi.net/v4/articles/?search=APOD&ordering=-published_at&limit=10", 60)
    for a in d["results"]:
        if a["title"].startswith("APOD") and a.get("image_url"):
            title = a["title"].replace("\u2013", "-").split(" - ")[-1].strip()    # remove the "APOD: date -" part
            return {"title": title, "date": a["published_at"][:10], "url": a["image_url"],
                    "media_type": "image", "copyright": None,
                    "explanation": explanation or a["summary"]}
    return None


@app.route("/api/apod")
def apod():
    try:

        week_ago = (datetime.date.today() - datetime.timedelta(days=7)).isoformat()
        days = get_json("https://api.nasa.gov/planetary/apod?api_key=" + NASA_KEY + "&start_date=" + week_ago, 360)
        keep = ["title", "date", "explanation", "url", "media_type", "copyright"]
        for d in reversed(days):
            if good_picture(d):
                return jsonify({k: d.get(k) for k in keep})
    

        backup = picture_from_news(days[-1].get("explanation"))
        if backup:
            return jsonify(backup)
        return jsonify(title="Picture unavailable today", date=days[-1].get("date"),
                       explanation=days[-1].get("explanation"), url="", media_type="image", copyright=None)
    except Exception:
        return jsonify(error="Could not load NASA's picture right now."), 502


@app.route("/api/news")
def news():
    try:
        d = get_json("https://api.spaceflightnewsapi.net/v4/articles/?limit=12", 15)
        articles = []
        for a in d["results"]:
            if a["title"].startswith("APOD"):   
                continue
            articles.append({"title": a["title"], "summary": a["summary"], "url": a["url"],
                             "site": a["news_site"], "date": a["published_at"][:10],
                             "image": a.get("image_url")})
        return jsonify(articles=articles[:6])
    except Exception:
        return jsonify(error="Could not load news right now."), 502


#login
@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()
    name = data.get("name", "").strip()
    password = data.get("password", "")
    if len(name) < 3 or len(password) < 6:
        return jsonify(error="Name needs 3+ characters and password 6+ characters"), 400
    con = db()
    try:
        cur = con.execute("INSERT INTO users (name, password_hash) VALUES (?, ?)",
                          (name, generate_password_hash(password)))
        con.commit()
    except sqlite3.IntegrityError:
        return jsonify(error="That name is already taken"), 400
    session["user_id"] = cur.lastrowid
    session["name"] = name
    return jsonify(name=name)


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    con = db()
    user = con.execute("SELECT * FROM users WHERE name = ?", (data.get("name", ""),)).fetchone()
    if user is None or not check_password_hash(user["password_hash"], data.get("password", "")):
        return jsonify(error="Wrong name or password"), 401
    session["user_id"] = user["id"]
    session["name"] = user["name"]
    return jsonify(name=user["name"])


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify(ok=True)


@app.route("/api/me")
def me():
    return jsonify(name=session.get("name"))


#visitor analytics 
@app.route("/api/track", methods=["POST"])
def track():
    if "user_id" not in session:
        return jsonify(saved=False)
    item = request.get_json().get("item", "")
    con = db()
    con.execute("INSERT INTO activity (user_id, item, count) VALUES (?, ?, 1) "
                "ON CONFLICT(user_id, item) DO UPDATE SET count = count + 1",
                (session["user_id"], item))
    con.commit()
    return jsonify(saved=True)


@app.route("/api/stats")
def stats():
    if "user_id" not in session:
        return jsonify({})
    rows = db().execute("SELECT item, count FROM activity WHERE user_id = ?", (session["user_id"],))
    return jsonify({r["item"]: r["count"] for r in rows})


#chatbot
def chat_rules(score):
    """The instructions we give the AI so it stays on topic."""
    rules = ("You are the CosmoVision astronomy assistant for beginners. Answer in 3 sentences or fewer. "
             "Only talk about astronomy, space and stargazing.")
    if score is not None:
        rules += " The user's sky visibility score tonight is " + str(score) + " out of 100."
    return rules


def ask_gemini(message, score):
    """Send the question to Google Gemini (free tier) and return its answer as text."""
    url = "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI_MODEL + ":generateContent"
    body = json.dumps({"systemInstruction": {"parts": [{"text": chat_rules(score)}]},
                       "contents": [{"parts": [{"text": message}]}],
                       "generationConfig": {"thinkingConfig": {"thinkingLevel": "low"}}}).encode("utf-8")
    
    req = urllib.request.Request(url, data=body,
                                 headers={"Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY})
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        print("Gemini error:", e.read().decode("utf-8"))     
        raise
    text = ""
    for part in data["candidates"][0]["content"]["parts"]:
        text += part.get("text", "")
    return text.strip()


def ask_openai(message, score):
    """Send the question to OpenAI and return its answer as text."""
    rules = chat_rules(score)
    body = json.dumps({"model": OPENAI_MODEL, "instructions": rules, "input": message}).encode("utf-8")
    req = urllib.request.Request("https://api.openai.com/v1/responses", data=body,
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + OPENAI_KEY})
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        print("OpenAI error:", e.read().decode("utf-8"))      
        raise
    text = ""
    for item in data.get("output", []):                      
        if item.get("type") == "message":
            for part in item.get("content", []):
                if part.get("type") == "output_text":
                    text += part["text"]
    return text.strip()


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json()
    message = data.get("message", "")[:300]       
    question = message.lower()
    score = data.get("score")
    con = db()
    answer = None

    if "tonight" in question or "visible" in question:
        if score is None:
            answer = "Press Check my sky first so I know your weather."
        else:
            answer = "Your sky score is " + str(score) + "/100. Jupiter and Saturn are good targets when skies are clear."
    elif "ring" in question:
        names = [r["name"] for r in con.execute("SELECT name FROM planets WHERE rings = 1")]
        answer = "These planets have rings: " + ", ".join(names) + "."
    else:
        for p in con.execute("SELECT * FROM planets"):
            if p["name"].lower() in question:
                answer = p["name"] + ": " + p["fact"] + " Temperature: " + p["temp"] + "."
        for c in con.execute("SELECT * FROM constellations"):
            if c["name"].lower() in question:
                answer = c["name"] + ": " + c["info"]

    if answer is None:
        answer = "I can answer questions about planets, constellations, rings and tonight's sky."

   
    if (GEMINI_KEY or OPENAI_KEY) and "user_id" in session:
        try:
            if GEMINI_KEY:
                answer = ask_gemini(message, score) or answer
            else:
                answer = ask_openai(message, score) or answer
        except Exception as e:
            print("AI problem, using the database answer:", e)

    if "user_id" in session:
        con.execute("INSERT INTO chat_log (user_id, question, answer) VALUES (?, ?, ?)",
                    (session["user_id"], question, answer))
        con.commit()
    return jsonify(answer=answer)


if __name__ == "__main__":
    setup()
    if len(sys.argv) > 1 and sys.argv[1] == "backup":
        open("backup.sql", "w").write("\n".join(db().iterdump()))
        print("Database saved to backup.sql")
    else:
        app.run(debug=True)