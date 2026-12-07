var authMode = "login";    
var reopenChat = false;

function sendJSON(url, data){
  return fetch(url, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(data)
  }).then(function(r){ return r.json(); });
}


function showUser(){
  $("loginBtn").textContent = currentUser ? "Log out (" + currentUser + ")" : "Log in";
}


function loadStats(){
  fetch("/api/stats").then(function(r){ return r.json(); }).then(function(d){
    localStorage.setItem("cv_stats", JSON.stringify(d));
    showStats();
  });
}


function setMode(mode){
  authMode = mode;
  var reg = (mode == "register");
  $("authTitle").textContent = reg ? "Create your account" : "Welcome back";
  $("authSub").textContent = reg ? "It only takes a few seconds." : "Log in to continue.";
  $("authPass2Row").hidden = !reg;
  $("authGo").textContent = reg ? "Create account" : "Log in";
  $("authSwitchText").textContent = reg ? "Already have an account?" : "New here?";
  $("authSwitch").textContent = reg ? "Log in" : "Create an account";
  $("authMsg").textContent = "";
}


function openLogin(note, andChat){
  reopenChat = !!andChat;
  $("authNote").textContent = note || "";
  $("authNote").hidden = !note;
  setMode("login");
  $("loginBox").hidden = false;
  $("authName").focus();
}


function submitAuth(){
  var name = $("authName").value.trim(), pass = $("authPass").value;
  if (name.length < 3){ $("authMsg").textContent = "Name must have at least 3 characters."; return; }
  if (pass.length < 6){ $("authMsg").textContent = "Password must have at least 6 characters."; return; }
  if (authMode == "register" && pass != $("authPass2").value){ $("authMsg").textContent = "The two passwords do not match."; return; }

  $("authGo").disabled = true;
  $("authMsg").textContent = "Please wait...";
  sendJSON("/api/" + authMode, {name: name, password: pass})
    .then(function(d){
      if (d.error){ $("authMsg").textContent = d.error; return; }
      currentUser = d.name;
      $("loginBox").hidden = true;
      $("authPass").value = ""; $("authPass2").value = "";
      showUser();
      loadStats();
      if (reopenChat) $("chat").hidden = false;
    })
    .catch(function(){ $("authMsg").textContent = "Server is not running. Start it with: py app.py"; })
    .then(function(){ $("authGo").disabled = false; });  
}

$("loginBtn").onclick = function(){
  if (currentUser){
    sendJSON("/api/logout", {}).catch(function(){});   
    currentUser = null;
    localStorage.removeItem("cv_stats");  
    $("chat").hidden = true;              
    $("chatLog").innerHTML = "";
    showUser();
    showStats();
  } else {
    openLogin("", false);
  }
};
$("authGo").onclick = submitAuth;
$("authSwitch").onclick = function(){ setMode(authMode == "login" ? "register" : "login"); };
$("authCancel").onclick = function(){ $("loginBox").hidden = true; };
$("showPass").onchange = function(){
  var type = this.checked ? "text" : "password";
  $("authPass").type = type; $("authPass2").type = type;
};
$("loginBox").onkeydown = function(e){
  if (e.key == "Enter") submitAuth();
  if (e.key == "Escape") $("loginBox").hidden = true;
};


fetch("/api/me").then(function(r){ return r.json(); }).then(function(d){
  currentUser = d.name;
  showUser();
  if (currentUser) loadStats();
}).catch(function(){});