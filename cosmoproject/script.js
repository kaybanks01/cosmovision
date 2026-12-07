var planets = [
 {n:"Mercury",c:"#9a9a9a",size:"4,879 km",sun:"58 million km",earth:"77-222 million km",temp:"-180 to 430 C",atm:"Almost none",disc:"Known since ancient times",rings:false,fact:"A year on Mercury lasts only 88 Earth days.",rel:["Venus","Mars"]},
 {n:"Venus",c:"#e6b86a",size:"12,104 km",sun:"108 million km",earth:"38-261 million km",temp:"465 C",atm:"Thick carbon dioxide",disc:"Known since ancient times",rings:false,fact:"Venus spins backwards compared to most planets.",rel:["Mercury","Earth"]},
 {n:"Earth",c:"#3b82f6",size:"12,742 km",sun:"150 million km",earth:"0",temp:"15 C average",atm:"Nitrogen and oxygen",disc:"Our home",rings:false,fact:"Earth is the only known planet with life.",rel:["Venus","Mars"]},
 {n:"Mars",c:"#d2553a",size:"6,779 km",sun:"228 million km",earth:"55-401 million km",temp:"-63 C average",atm:"Thin carbon dioxide",disc:"Known since ancient times",rings:false,fact:"Mars has the tallest volcano in the solar system, Olympus Mons.",rel:["Earth","Jupiter"]},
 {n:"Jupiter",c:"#c9a27a",size:"139,820 km",sun:"779 million km",earth:"588-968 million km",temp:"-110 C",atm:"Hydrogen and helium",disc:"Known since ancient times",rings:true,fact:"The Great Red Spot is a storm bigger than Earth.",rel:["Saturn","Mars"]},
 {n:"Saturn",c:"#e3cf9b",size:"116,460 km",sun:"1.4 billion km",earth:"1.2-1.7 billion km",temp:"-140 C",atm:"Hydrogen and helium",disc:"Known since ancient times",rings:true,fact:"Saturn is light enough to float on water.",rel:["Jupiter","Uranus"]},
 {n:"Uranus",c:"#7fd6dc",size:"50,724 km",sun:"2.9 billion km",earth:"2.6-3.2 billion km",temp:"-195 C",atm:"Hydrogen, helium, methane",disc:"William Herschel, 1781",rings:true,fact:"Uranus rotates on its side.",rel:["Neptune","Saturn"]},
 {n:"Neptune",c:"#3f54d6",size:"49,244 km",sun:"4.5 billion km",earth:"4.3-4.7 billion km",temp:"-200 C",atm:"Hydrogen, helium, methane",disc:"Le Verrier and Galle, 1846",rings:true,fact:"Neptune has the fastest winds in the solar system.",rel:["Uranus","Jupiter"]}
];
var cons = [
 {n:"Orion",months:[12,1,2,3],stars:7,info:"The Hunter, with three stars in his belt."},
 {n:"Ursa Major",months:[3,4,5,6],stars:7,info:"Contains the Big Dipper, which points to the North Star."},
 {n:"Scorpius",months:[6,7,8],stars:15,info:"A curved tail and the red star Antares."},
 {n:"Cassiopeia",months:[9,10,11,12],stars:5,info:"A W-shaped group of five bright stars."},
 {n:"Cygnus",months:[7,8,9,10],stars:5,info:"The Swan, also called the Northern Cross."},
 {n:"Leo",months:[3,4,5],stars:9,info:"The Lion, with a backwards question mark shape."},
 {n:"Crux",months:[4,5,6],stars:4,info:"The Southern Cross, seen from the southern hemisphere."}
];
var events = [
 {n:"Leonid meteor shower peak",d:"2026-11-17"},
 {n:"Geminid meteor shower peak",d:"2026-12-13"},
 {n:"Ursid meteor shower peak",d:"2026-12-22"},
 {n:"Quadrantid meteor shower peak",d:"2027-01-03"}
];
var obs = [
 {n:"Royal Observatory Greenwich",lat:51.4769,lng:-0.0005,rate:4.6},
 {n:"Griffith Observatory, Los Angeles",lat:34.1184,lng:-118.3004,rate:4.8},
 {n:"Mauna Kea Observatories, Hawaii",lat:19.8207,lng:-155.468,rate:4.9},
 {n:"South African Astronomical Obs., Cape Town",lat:-33.9347,lng:18.4777,rate:4.5},
 {n:"Jantar Mantar, Jaipur",lat:26.9246,lng:75.8246,rate:4.6},
 {n:"Sydney Observatory",lat:-33.8587,lng:151.2049,rate:4.4}
];
var news = [
 {t:"Space telescopes keep finding new exoplanets",x:"Astronomers confirm more planets outside our solar system every year. Many are found by watching stars dim slightly as a planet passes in front. Some of these planets sit in the habitable zone where liquid water could exist."},
 {t:"Meteor showers explained",x:"Meteor showers happen when Earth passes through trails of dust left by comets. The dust burns up in the atmosphere and makes streaks of light. The best views come from dark places away from city lights."},
 {t:"Why dark skies matter",x:"Light pollution hides faint stars from most city dwellers. Switching to shielded lights helps restore the night sky. Dark sky parks give a view of the Milky Way with the naked eye."}
];
var places = {loc:null,score:null};
var months = ["January","February","March","April","May","June","July","August","September","October","November","December"];

// HELPERS 
var currentUser = null;   // 
function $(id){return document.getElementById(id);}
function track(name){
  var s = JSON.parse(localStorage.getItem("cv_stats") || "{}");
  s[name] = (s[name] || 0) + 1;
  localStorage.setItem("cv_stats", JSON.stringify(s));
  if (currentUser) sendJSON("/api/track", {item: name});   
}

function esc(t){
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function findPlanet(name){
  for (var i = 0; i < planets.length; i++) if (planets[i].n.toLowerCase() == name.toLowerCase()) return planets[i];
  return null;
}

// DASHBOARD
function tick(){ $("clock").textContent = new Date().toLocaleString(); }
setInterval(tick, 1000); tick();

var next = events.filter(function(e){ return new Date(e.d) >= new Date(); })[0];
if (next) $("event").textContent = next.n + " (" + next.d + ")";

$("locBtn").onclick = function(){
  track("Sky check");
  if (!navigator.geolocation){ $("tip").textContent = "Geolocation is not supported."; return; }
  navigator.geolocation.getCurrentPosition(function(p){
    var lat = p.coords.latitude, lng = p.coords.longitude;
    places.loc = {lat:lat, lng:lng};
    $("loc").textContent = lat.toFixed(2) + ", " + lng.toFixed(2);
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lng +
      "&current=cloud_cover,relative_humidity_2m,is_day";
    fetch(url).then(function(r){return r.json();}).then(function(d){
      var cloud = d.current.cloud_cover, hum = d.current.relative_humidity_2m, day = d.current.is_day;
      var score = Math.round((100 - cloud) * 0.8 + (100 - hum) * 0.2);
      if (day) score = Math.min(score, 10);
      places.score = score;
      $("score").textContent = score;
      $("gauge").style.setProperty("--s", score);
      $("tip").textContent = day ? "It is daytime. Come back after sunset for the best view."
        : score > 70 ? "Excellent night. Look for planets and the Milky Way."
        : score > 40 ? "Fair night. Bright planets and the Moon should be visible."
        : "Poor night. Clouds or humidity will block most stars.";
      showObs();
    }).catch(function(){ $("tip").textContent = "Could not load weather. Check your internet connection."; });
  }, function(){ $("tip").textContent = "Location blocked. Allow location access and try again."; });
};

// 3D GLOBE (Three.js)
var holder = $("globeWrap");
var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
var renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
renderer.setPixelRatio(window.devicePixelRatio);
holder.appendChild(renderer.domElement);
function resizeGlobe(){
  var w = holder.clientWidth, h = holder.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
resizeGlobe(); window.onresize = resizeGlobe;
scene.add(new THREE.AmbientLight(0x303040, 1.0));     
var sunLight = new THREE.DirectionalLight(0xffffff, 1.05); 
sunLight.position.set(-5, 2, 4);
scene.add(sunLight);

var loader = new THREE.TextureLoader();
function tex(file){ return loader.load("textures/" + file); }

var setup = {
 Mercury:{map:"mercurymap.jpg", bump:"mercurybump.jpg", tilt:0.0, cam:3.6},
 Venus:{map:"venusmap.jpg", bump:"venusbump.jpg", tilt:3.09, cam:3.6},
 Earth:{map:"earthmap1k.jpg", bump:"earthbump1k.jpg", spec:"earthspec1k.jpg", clouds:"earthcloudmap.jpg", tilt:0.41, cam:3.6},
 Mars:{map:"marsmap1k.jpg", bump:"marsbump1k.jpg", tilt:0.44, cam:3.6},
 Jupiter:{map:"jupitermap.jpg", tilt:0.05, cam:3.6},
 Saturn:{map:"saturnmap.jpg", tilt:0.47, cam:5.8, ring:["saturnringcolor.jpg","saturnringpattern.gif",1.25,2.3]},
 Uranus:{map:"uranusmap.jpg", tilt:1.7, cam:5.2, ring:["uranusringcolour.jpg","uranusringtrans.gif",1.35,1.9]},
 Neptune:{map:"neptunemap.jpg", tilt:0.5, cam:3.6}
};
var group = null, planetMesh = null, clouds = null;

function makeRing(colorFile, alphaFile, inner, outer){
  var g = new THREE.RingGeometry(inner, outer, 128);
  var pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (var i = 0; i < pos.count; i++){       
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - inner) / (outer - inner), 1);
  }
  var m = new THREE.MeshBasicMaterial({map:tex(colorFile), alphaMap:tex(alphaFile), side:THREE.DoubleSide, transparent:true});
  var ring = new THREE.Mesh(g, m);
  ring.rotation.x = Math.PI / 2;
  return ring;
}
function showGlobe(name){
  var s = setup[name];
  if (group) scene.remove(group);
  group = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({map:tex(s.map), shininess:4});
  if (s.bump){ mat.bumpMap = tex(s.bump); mat.bumpScale = 0.04; }
  if (s.spec){ mat.specularMap = tex(s.spec); mat.specular = new THREE.Color(0x444444); mat.shininess = 20; }
  planetMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), mat);
  group.add(planetMesh);
  clouds = null;
  if (s.clouds){
    clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 64, 64),
      new THREE.MeshPhongMaterial({map:tex(s.clouds), alphaMap:tex(s.clouds), transparent:true, depthWrite:false}));
    group.add(clouds);
  }
  if (s.ring) group.add(makeRing(s.ring[0], s.ring[1], s.ring[2], s.ring[3]));
  group.rotation.z = s.tilt;
  group.rotation.x = s.ring ? 0.35 : 0;
  camera.position.z = s.cam;
  scene.add(group);
}
function animate(){
  requestAnimationFrame(animate);
  if (planetMesh) planetMesh.rotation.y += 0.003;
  if (clouds) clouds.rotation.y += 0.0042;
  renderer.render(scene, camera);
}
animate();

//PLANETS + RECOMMENDATION
function showPlanets(){
  var html = "";
  planets.forEach(function(p, i){
    html += '<button class="tab" id="tab' + i + '" onclick="openPlanet(' + i + ')">' + p.n + '</button>';
  });
  $("planetTabs").innerHTML = html;
}
function openPlanet(i, quiet){
  var p = planets[i];
  if (!quiet) track(p.n);
  for (var k = 0; k < planets.length; k++) $("tab" + k).className = "tab" + (k == i ? " on" : "");
  showGlobe(p.n);
  $("planetInfo").innerHTML = "<h3>" + p.n + "</h3><p>Size: " + p.size + "<br>Distance from Sun: " + p.sun +
    "<br>Distance from Earth: " + p.earth + "<br>Temperature: " + p.temp + "<br>Atmosphere: " + p.atm +
    "<br>Discovery: " + p.disc + "<br>Rings: " + (p.rings ? "Yes" : "No") + "</p><p><b>AI fact:</b> " + p.fact +
    "</p><p><b>You may also like:</b> " + p.rel.join(", ") + "</p>";
}


$("qBtn").onclick = function(){
  var q = $("q").value.toLowerCase(), out = "";
  track("Search");
  if (q.indexOf("ring") > -1){
    out += "<p>Planets with rings:</p>";
    planets.forEach(function(p){ if (p.rings) out += "<p>" + p.n + "</p>"; });
  }
  months.forEach(function(m, i){
    if (q.indexOf(m.toLowerCase()) > -1){
      out += "<p>Constellations visible in " + m + ":</p>";
      cons.forEach(function(c){ if (c.months.indexOf(i + 1) > -1) out += "<p>" + c.n + " - " + c.info + "</p>"; });
    }
  });
  planets.forEach(function(p){ if (q.indexOf(p.n.toLowerCase()) > -1) out += "<p><b>" + p.n + "</b>: " + p.fact + "</p>"; });
  if (q.indexOf("observator") > -1) out += '<p>See the <a href="#observatories">Observatories</a> section.</p>';
  $("results").innerHTML = out || "<p>No match. Try a planet name, a month, or the word rings.</p>";
};

//CONSTELLATIONS
months.forEach(function(m, i){
  var o = document.createElement("option"); o.value = i + 1; o.text = m; $("month").appendChild(o);
});
$("month").value = new Date().getMonth() + 1;
function showCons(){
  var m = Number($("month").value), html = "";
  cons.forEach(function(c){
    if (c.months.indexOf(m) > -1) html += '<div class="box"><b>' + c.n + '</b><p>' + c.info + '</p></div>';
  });
  $("conList").innerHTML = html || "<p>No constellations listed for this month.</p>";
}
$("month").onchange = function(){ track("Constellations"); showCons(); };


$("photo").onchange = function(e){
  var img = new Image();
  img.onload = function(){
    var cv = $("cv"), ctx = cv.getContext("2d");
    ctx.drawImage(img, 0, 0, 300, 200);
    var d = ctx.getImageData(0, 0, 300, 200).data, stars = 0;
    for (var y = 2; y < 198; y += 4){
      for (var x = 2; x < 298; x += 4){
        var i = (y * 300 + x) * 4, lum = (d[i] + d[i+1] + d[i+2]) / 3;
        if (lum > 200) stars++;
      }
    }
    var best = cons[0], diff = 999;
    cons.forEach(function(c){ var df = Math.abs(c.stars - stars); if (df < diff){ diff = df; best = c; } });
    $("photoResult").textContent = "Found about " + stars + " bright points. Closest match by star count: " + best.n +
      ". This is a simple demo. A real model needs TensorFlow or OpenCV.";
    track("Photo upload");
  };
  img.src = URL.createObjectURL(e.target.files[0]);
};

//OBSERVATORIES 
function distance(a, b, c, d){
  var r = Math.PI / 180, dLat = (c - a) * r, dLng = (d - b) * r;
  var h = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(a*r) * Math.cos(c*r) * Math.sin(dLng/2) * Math.sin(dLng/2);
  return 12742 * Math.asin(Math.sqrt(h));
}
function showObs(){
  var list = obs.slice();
  if (places.loc){
    list.forEach(function(o){ o.km = distance(places.loc.lat, places.loc.lng, o.lat, o.lng); });
    list.sort(function(a, b){ return a.km - b.km; });
  }
  var html = "";
  list.forEach(function(o){
    html += '<div class="box"><b>' + o.n + '</b><p>Rating: ' + o.rate + '/5' + (o.km ? '<br>' + Math.round(o.km) + ' km away' : '') +
      '</p><a href="https://www.google.com/maps/dir/?api=1&destination=' + o.lat + ',' + o.lng + '" target="_blank" rel="noopener">Get directions</a></div>';
  });
  $("obsList").innerHTML = html;
}

// NEWS + SUMMARIZER
function drawNews(){
  var html = "";
  news.forEach(function(n, i){
    var img = n.image ? '<img src="' + esc(n.image) + '" alt="" onerror="this.style.display=\'none\'">' : "";
    html += '<div class="box newsCard' + (n.image ? ' hasImg' : '') + '">' + img + '<div><b>' + esc(n.t) + '</b>' +
      (n.site ? '<small>' + esc(n.site) + ' - ' + esc(n.date) + '</small>' : '') +
      '<p id="n' + i + '">' + esc(n.x) + '</p><button onclick="summarize(' + i + ')">Summarize</button> ' +
      (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">Read full article</a>' : '') + '</div></div>';
  });
  $("newsList").innerHTML = html;
}

function showNews(){
  drawNews();
  fetch("/api/news").then(function(r){ return r.json(); }).then(function(d){
    if (!d.articles) return;
    news = d.articles.map(function(a){ return {t:a.title, x:a.summary, url:a.url, site:a.site, date:a.date, image:a.image}; });
    drawNews();
  }).catch(function(){});
}
function summarize(i){
  var first = news[i].x.split(". ")[0]; 
  $("n" + i).textContent = "Summary: " + first + ".";
  track("News summary");
}

// ANALYTICS 
function showStats(){
  var s = JSON.parse(localStorage.getItem("cv_stats") || "{}"), html = "", top = "", max = 0;
  for (var k in s){
    html += k + " (" + s[k] + ')<div class="bar" style="width:' + Math.min(s[k] * 20, 100) + '%"></div>';
    if (s[k] > max){ max = s[k]; top = k; }
  }
  $("stats").innerHTML = html ? html + "<p>Recommended for you: more of <b>" + top + "</b></p>" : "Explore the portal and your activity will show here.";
}

// CHATBOT
function reply(q){
  q = q.toLowerCase();
  if (q.indexOf("tonight") > -1 || q.indexOf("visible") > -1)
    return places.score === null ? "Press Check my sky first so I know your weather." : "Your sky score is " + places.score + "/100. Jupiter and Saturn are good targets when skies are clear.";
  if (q.indexOf("ring") > -1) return "Jupiter, Saturn, Uranus and Neptune have rings. Saturn's are the brightest.";
  for (var i = 0; i < planets.length; i++) if (q.indexOf(planets[i].n.toLowerCase()) > -1) return planets[i].n + ": " + planets[i].fact + " Temperature: " + planets[i].temp + ".";
  for (var j = 0; j < cons.length; j++) if (q.indexOf(cons[j].n.toLowerCase()) > -1) return cons[j].n + ": " + cons[j].info;
  if (q.indexOf("observator") > -1) return "See the Observatories section for the closest ones and directions.";
  if (q.indexOf("hello") > -1 || q.indexOf("hi") == 0) return "Hello! Ask me about a planet, a constellation, or tonight's sky.";
  return "I can answer questions about planets, constellations, rings, observatories and tonight's sky.";
}
$("chatToggle").onclick = function(){
  if (!currentUser){ openLogin("Log in to use the AI chatbot.", true); return; }   // visitors must log in first
  $("chat").hidden = !$("chat").hidden;
};
function addChat(who, text){
  var p = document.createElement("p");
  p.textContent = who + ": " + text;
  if (who == "You") p.className = "me";
  $("chatLog").appendChild(p);
  $("chatLog").scrollTop = 99999;
  return p;
}
function sendChat(){
  var q = $("chatIn").value;
  if (!q) return;
  $("chatIn").value = "";
  track("Chatbot");
  addChat("You", q);
  var waiting = addChat("AI", "thinking...");          // shown until the answer arrives
  sendJSON("/api/chat", {message: q, score: places.score})
    .then(function(d){ waiting.textContent = "AI: " + (d.error || d.answer); })
    .catch(function(){ waiting.textContent = "AI: " + reply(q); });   // server is off, so use the simple local answer
}
$("chatSend").onclick = sendChat;
$("chatIn").onkeydown = function(e){ if (e.key == "Enter") sendChat(); };

//  INTERACTIVE STAR MAP 

var skyData = {
 "Orion":{stars:[["Betelgeuse",5.919,7.41,3,"#ff9a6b"],["Rigel",5.242,-8.20,3,"#9db8ff"],["Bellatrix",5.419,6.35,2,"#bcd0ff"],["Saiph",5.796,-9.67,2,"#bcd0ff"],["Alnitak",5.679,-1.94,2,"#bcd0ff"],["Alnilam",5.604,-1.20,2,"#bcd0ff"],["Mintaka",5.533,-0.30,2,"#bcd0ff"],["Meissa",5.585,9.93,1,"#fff"]],
  lines:"Meissa-Betelgeuse,Meissa-Bellatrix,Betelgeuse-Alnitak,Bellatrix-Mintaka,Alnitak-Alnilam,Alnilam-Mintaka,Alnitak-Saiph,Mintaka-Rigel"},
 "Ursa Major":{stars:[["Dubhe",11.062,61.75,2],["Merak",11.031,56.38,2],["Phecda",11.897,53.69,2],["Megrez",12.257,57.03,1],["Alioth",12.900,55.96,2],["Mizar",13.399,54.93,2],["Alkaid",13.792,49.31,2]],
  lines:"Dubhe-Merak,Merak-Phecda,Phecda-Megrez,Megrez-Dubhe,Megrez-Alioth,Alioth-Mizar,Mizar-Alkaid"},
 "Scorpius":{stars:[["Graffias",16.090,-19.81,1],["Dschubba",16.006,-22.62,2],["Pi",15.981,-26.11,1],["Sigma",16.353,-25.59,1],["Antares",16.490,-26.43,3,"#ff8a5c"],["Tau",16.598,-28.22,1],["Epsilon",16.836,-34.29,2],["Mu",16.864,-38.05,1],["Zeta",16.909,-42.36,1],["Eta",17.203,-43.24,1],["Sargas",17.622,-43.00,2],["Iota",17.793,-40.13,1],["Kappa",17.708,-39.03,1],["Shaula",17.560,-37.10,2]],
  lines:"Graffias-Dschubba,Dschubba-Pi,Dschubba-Sigma,Sigma-Antares,Antares-Tau,Tau-Epsilon,Epsilon-Mu,Mu-Zeta,Zeta-Eta,Eta-Sargas,Sargas-Iota,Iota-Kappa,Kappa-Shaula"},
 "Cassiopeia":{stars:[["Caph",0.153,59.15,2],["Schedar",0.675,56.54,2,"#ffd7a8"],["Navi",0.945,60.72,2],["Ruchbah",1.430,60.24,2],["Segin",1.907,63.67,1]],
  lines:"Caph-Schedar,Schedar-Navi,Navi-Ruchbah,Ruchbah-Segin"},
 "Cygnus":{stars:[["Deneb",20.690,45.28,3],["Sadr",20.370,40.26,2],["Albireo",19.512,27.96,1],["Gienah",20.770,33.97,2],["Delta",19.750,45.13,2]],
  lines:"Deneb-Sadr,Sadr-Albireo,Delta-Sadr,Sadr-Gienah"},
 "Leo":{stars:[["Regulus",10.139,11.97,3,"#b9ccff"],["Eta",10.122,16.76,1],["Algieba",10.333,19.84,2,"#ffd7a8"],["Adhafera",10.278,23.42,1],["Rasalas",9.879,26.01,1],["Epsilon",9.764,23.77,1],["Zosma",11.235,20.52,2],["Denebola",11.818,14.57,2],["Chertan",11.237,15.43,1]],
  lines:"Regulus-Eta,Eta-Algieba,Algieba-Adhafera,Adhafera-Rasalas,Rasalas-Epsilon,Algieba-Zosma,Zosma-Denebola,Denebola-Chertan,Chertan-Regulus,Zosma-Chertan"},
 "Crux":{stars:[["Acrux",12.443,-63.10,3,"#9db8ff"],["Gacrux",12.519,-57.11,2,"#ff9a6b"],["Mimosa",12.795,-59.69,3,"#9db8ff"],["Delta Crucis",12.252,-58.75,1]],
  lines:"Acrux-Gacrux,Mimosa-Delta Crucis"}
};
var mapName = "Orion";
var mapStars = [];      
var hoverStar = null;


function placeStars(){
  var list = skyData[mapName].stars, W = $("mapCv").width, H = $("mapCv").height;
  var ra0 = 0, dec0 = 0;
  list.forEach(function(s){ ra0 += s[1] / list.length; dec0 += s[2] / list.length; });
  var pts = list.map(function(s){
    return {name:s[0], ra:s[1], dec:s[2], size:s[3], color:s[4] || "#ffffff",
            x:-(s[1] - ra0) * 15 * Math.cos(dec0 * Math.PI / 180), y:-(s[2] - dec0)};
  });
  var minX = 999, maxX = -999, minY = 999, maxY = -999;
  pts.forEach(function(p){ minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
  var scale = Math.min((W - 220) / (maxX - minX), (H - 120) / (maxY - minY));
  pts.forEach(function(p){
    p.x = W / 2 + (p.x - (minX + maxX) / 2) * scale;
    p.y = H / 2 + (p.y - (minY + maxY) / 2) * scale;
  });
  mapStars = pts;
}
function starByName(n){
  for (var i = 0; i < mapStars.length; i++) if (mapStars[i].name == n) return mapStars[i];
}
function drawMap(){
  var c = $("mapCv"), ctx = c.getContext("2d");
  ctx.fillStyle = "#070b1d";
  ctx.fillRect(0, 0, c.width, c.height);
  for (var i = 0; i < 140; i++){                      
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect((i * 97) % c.width, (i * 57 + i * i * 13) % c.height, 1.5, 1.5);
  }
  if ($("optLines").checked){                        
    ctx.strokeStyle = "rgba(122,162,255,0.65)";
    ctx.lineWidth = 1.5;
    skyData[mapName].lines.split(",").forEach(function(pair){
      var a = starByName(pair.split("-")[0]), b = starByName(pair.split("-")[1]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
  }
  mapStars.forEach(function(s){
    var r = s.size * 2 + 2.5;
    ctx.shadowColor = s.color; ctx.shadowBlur = 14;
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 6.3); ctx.fill();
    ctx.shadowBlur = 0;
    if (s == hoverStar){ ctx.strokeStyle = "#ffc857"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, r + 6, 0, 6.3); ctx.stroke(); }
    if ($("optNames").checked || s == hoverStar){
      ctx.fillStyle = "#eaf1ff"; ctx.font = "15px Arial";
      ctx.fillText(s.name, s.x + r + 6, s.y + 5);
    }
  });
}
function chooseConstellation(name){
  mapName = name; hoverStar = null;
  var tabs = $("mapTabs").children;
  for (var i = 0; i < tabs.length; i++) tabs[i].className = "tab" + (tabs[i].textContent == name ? " on" : "");
  var months = "";
  cons.forEach(function(c){ if (c.n == name) months = c.months.map(function(m){ return monthNames[m - 1]; }).join(", ") + ". " + c.info; });
  $("mapInfo").textContent = name + " - best seen in: " + months + " Hover over a star to see its position.";
  placeStars(); drawMap();
}
var monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function initMap(){
  Object.keys(skyData).forEach(function(n){
    var b = document.createElement("button");
    b.className = "tab"; b.textContent = n;
    b.onclick = function(){ track("Star map"); chooseConstellation(n); };
    $("mapTabs").appendChild(b);
  });
  $("mapCv").onmousemove = function(e){
    var box = this.getBoundingClientRect();
    var x = (e.clientX - box.left) * this.width / box.width, y = (e.clientY - box.top) * this.height / box.height;
    var found = null;
    mapStars.forEach(function(s){ if (Math.abs(s.x - x) < 16 && Math.abs(s.y - y) < 16) found = s; });
    if (found != hoverStar){
      hoverStar = found; drawMap();
      if (found) $("mapInfo").textContent = found.name + " - RA " + found.ra.toFixed(2) + " h, Dec " + found.dec.toFixed(1) + " degrees";
    }
  };
  $("optLines").onchange = drawMap; $("optNames").onchange = drawMap;
  chooseConstellation("Orion");
}

// NASA PICTURE OF THE DAY
function showApod(){
  fetch("/api/apod").then(function(r){ return r.json(); }).then(function(d){
    if (d.error){ $("apodText").textContent = d.error; return; }
    if (!d.url)
      $("apodImg").innerHTML = "";
    else if (d.media_type == "image")
      $("apodImg").innerHTML = '<img src="' + esc(d.url) + '" alt="' + esc(d.title) + '">';
    else
      $("apodImg").innerHTML = '<a href="' + esc(d.url) + '" target="_blank" rel="noopener">Watch today\'s video</a>';
    $("apodText").innerHTML = "<small>" + esc(d.date) + "</small><h3>" + esc(d.title) + "</h3><p>" + esc(d.explanation) +
      "</p><small>Credit: NASA APOD" + (d.copyright ? " / " + esc(d.copyright) : "") + "</small>";
  }).catch(function(){ $("apodText").textContent = "Start the server with: py app.py"; });
}


showPlanets(); openPlanet(2, true); showCons(); showObs(); showNews(); showStats(); showApod(); initMap();