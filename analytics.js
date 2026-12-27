/* Swing Fit campaign measurement: aggregate counts only.
   This file is loaded ONLY when the switch near the end of index.html is on. While it is off, the browser never
   requests this file or analytics-config.js, and nothing is counted, sent or stored.

   What it sends (and nothing else): an event name, one campaign label taken from the reviewed allowlist in
   analytics-config.js (or "untagged" / "unattributed"), how the panel was opened ("hero" / "lower" button, or
   "direct_link" for the #notify link) and, for a form load
   failure, a broad reason ("timeout" / "network"). No address, URL, query string, referrer, identifier, form value,
   cookie or storage. Requests go without cookies and without a Referer header. Nothing is retried. Browsers that send
   Global Privacy Control or Do Not Track are not counted at all.
   Attribution lives in this page's memory only and ends when the page is closed, reloaded or left. */
(function(){
"use strict";
var C=window.SWINGFIT_ANALYTICS;
if(!C||typeof C!=="object"||window.SwingFitMeasure||typeof window.fetch!=="function")return;
/* Objection without storage: a browser that sends Global Privacy Control or Do Not Track is never counted. */
try{var N=navigator;if(N.globalPrivacyControl===true||N.doNotTrack==="1"||N.doNotTrack==="yes"||window.doNotTrack==="1")return}catch(e){return}

var EVENTS={landing_view:1,signup_open:1,signup_open_first:1,signup_load_error:1},
PLACES={hero:1,lower:1,direct_link:1},REASONS={timeout:1,network:1},
CODE=/^[a-z0-9_]{1,40}$/,COMBO=/^[a-z0-9_]{1,40}\/[a-z0-9_]{1,40}\/[a-z0-9_]{1,40}$/,
MAX_EVENTS=40,UTM=["utm_source","utm_medium","utm_campaign","utm_content"];

var send=transport();
if(!send)return;
var allow=allowlist(C.campaigns),label=attribute(),count=0,viewed=false,firstOpen=false;
window.SwingFitMeasure={label:label};   /* read-only marker for local tests; holds nothing personal */
stripTags();

/* Only https endpoints (or this computer's own preview server). Anything else: measurement stays off. */
function endpointOk(a){
  if(typeof a!=="string"||!a)return "";
  var u;try{u=new URL(a,location.href)}catch(e){return ""}
  var local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if(u.search||u.hash||u.username||u.password)return "";
  return (u.protocol==="https:"||(local&&u.origin===location.origin))?u.href:"";
}
function transport(){
  var url=endpointOk(C.endpoint);if(!url)return null;
  var base={method:"GET",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",mode:"no-cors",keepalive:true};
  if(C.provider==="goatcounter")return function(ev){
    /* One GoatCounter "event" per name/placement/label, for example signup_open/hero/swingfit_prelaunch/instagram/organic_social/bio */
    var path=[ev.e,ev.p||ev.r||"-",ev.c].join("/");
    return fetch(url+"?p="+encodeURIComponent(path)+"&t="+encodeURIComponent(ev.e)+"&e=true&rnd="+Math.random().toString(36).slice(2,8),base);
  };
  if(C.provider==="collector")return function(ev){
    /* Plain JSON to an approved collector (the local preview server's mock, or a future approved endpoint) */
    var o={};for(var k in base)o[k]=base[k];
    o.method="POST";o.headers={"Content-Type":"text/plain"};o.body=JSON.stringify(ev);
    return fetch(url,o);
  };
  return null;
}

/* The reviewed allowlist: { campaign: ["source/medium/content", ...] }. Badly formed entries are ignored. */
function allowlist(c){
  var out={};if(!c||typeof c!=="object")return out;
  Object.keys(c).forEach(function(k){
    if(!CODE.test(k)||!Array.isArray(c[k]))return;
    c[k].forEach(function(x){if(typeof x==="string"&&COMBO.test(x))out[k+"/"+x]=true});
  });
  return out;
}

/* Campaign label for THIS landing page only. No tags: "untagged". Any tag partial, repeated, malformed,
   too long or not on the allowlist: "unattributed". Other parameters (fbclid, utm_term, ...) are ignored. */
function attribute(){
  var q;try{q=new URLSearchParams(location.search)}catch(e){return "unattributed"}
  var any=false,bad=false,v=[];
  UTM.forEach(function(k){
    var all=q.getAll(k);if(all.length)any=true;
    if(all.length!==1){bad=true;return}
    var x=all[0];if(x.length>60){bad=true;return}
    x=x.trim().toLowerCase();if(!CODE.test(x)){bad=true;return}
    v.push(x);
  });
  if(!any)return "untagged";
  if(bad)return "unattributed";
  var key=v[2]+"/"+v[0]+"/"+v[1]+"/"+v[3];
  return Object.prototype.hasOwnProperty.call(allow,key)?key:"unattributed";
}

/* Remove utm_ tags from the address bar (anchor and other parameters kept), so a reload, a back/forward visit
   or a copied address is not counted against the link again. */
function stripTags(){
  try{
    var q=new URLSearchParams(location.search),keys=[],changed=false;
    q.forEach(function(_,k){keys.push(k)});
    keys.forEach(function(k){if(/^utm_/i.test(k)){q.delete(k);changed=true}});
    if(!changed)return;
    var s=q.toString();
    history.replaceState(history.state,"",location.pathname+(s?"?"+s:"")+location.hash);
  }catch(e){}
}

function emit(e,p,r){
  if(!EVENTS[e]||count>=MAX_EVENTS)return;
  count+=1;
  var ev={e:e,c:label};if(p)ev.p=p;if(r)ev.r=r;
  try{var pr=send(ev);if(pr&&pr.catch)pr.catch(function(){})}catch(x){}
}

/* landing_view: once per landing page that is actually shown (not while prerendered or in a background tab).
   A page restored from the back/forward cache does not run this script again, so it is not counted twice. */
function whenShown(fn){
  if(document.prerendering){document.addEventListener("prerenderingchange",function(){whenShown(fn)},{once:true});return}
  if(document.visibilityState!=="hidden"){fn();return}
  document.addEventListener("visibilitychange",function v(){
    if(document.visibilityState==="hidden")return;
    document.removeEventListener("visibilitychange",v);fn();
  });
}
whenShown(function(){if(viewed)return;viewed=true;emit("landing_view")});

/* signup.js announces real panel openings and form load failures; it does not wait for this file. */
function heard(d){
  d=d||{};
  if(d.type==="open"){
    var p=Object.prototype.hasOwnProperty.call(PLACES,d.placement)?d.placement:"unknown";
    emit("signup_open",p);
    if(!firstOpen){firstOpen=true;emit("signup_open_first",p)}
  }else if(d.type==="load_error"){
    emit("signup_load_error",null,Object.prototype.hasOwnProperty.call(REASONS,d.reason)?d.reason:"other");
  }
}
document.addEventListener("swingfit:signup",function(e){heard(e&&e.detail)});
/* Anything signup.js announced before this file loaded (a #notify link opens the panel straight away), read once. */
window.SwingFitMeasureReady=true;
var early=window.SwingFitSignupEarly;window.SwingFitSignupEarly=null;
if(Array.isArray(early))early.slice(0,10).forEach(heard);
})();
