/* Swing Fit launch sign-up panel.
   Inert unless signup-config.js sets enabled:true and a valid https endpoint. Nothing is sent, and no provider
   script is loaded, until the visitor presses the button inside the panel. The email address is held only in the
   form field: it is never written to storage, the address bar, the console or any analytics.

   Direct link: https://swing-fit.com.au/#notify (with or without campaign tags before the #) opens this same panel once
   the page is ready. It never submits anything. Closing the panel removes only the #notify from the address bar
   (no reload, no new history entry); the path and any query parameters are left exactly as they are. If the
   sign-up is switched off, #notify does nothing and the page shows as normal. */
(function(){
"use strict";
var cfg=window.SWINGFIT_SIGNUP,dlg=document.getElementById("signup");
if(!cfg||cfg.enabled!==true||!dlg||typeof dlg.showModal!=="function"||typeof window.fetch!=="function"||typeof window.FormData!=="function"||typeof window.AbortController!=="function")return;
var P=cfg.provider||{},endpoint=cleanUrl(P.action),embed=cleanEmbed(P.embed);
if(!endpoint&&!embed)return;

var root=document.documentElement,
form=document.getElementById("signup-form"),email=document.getElementById("signup-email"),
msg=document.getElementById("signup-msg"),submit=document.getElementById("signup-submit"),
betaWrap=document.getElementById("signup-beta-wrap"),beta=document.getElementById("signup-beta"),
formView=document.getElementById("signup-form-view"),doneView=document.getElementById("signup-done"),
doneMsg=document.getElementById("signup-done-msg"),title=document.getElementById("signup-title"),
support=cfg.supportEmail||"support@swing-fit.com.au",
betaOk=!!(P.beta&&P.beta.verified===true&&P.beta.field&&P.beta.value),
SUBMIT_LABEL=submit.textContent,
TEXT={
  invalid:"Enter a valid email address.",
  fail:"We couldn\u2019t confirm your request. Please try again.",
  slow:"Too many attempts. Please wait a moment and try again."
},
opener=null,busy=false,ctl=null,why="",fails=0,scrollTop0=0,providerLoad=null,backdropDown=false,
HASH="#notify",byHash=false;

function cleanUrl(a){
  if(typeof a!=="string"||!a)return "";
  var u;try{u=new URL(a,location.href)}catch(e){return ""}
  var local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  return (u.protocol==="https:"||(local&&u.origin===location.origin))?u.href:"";
}

/* The provider's embedded form (D-017): validated public values only. */
function cleanEmbed(e){
  if(!e||typeof e!=="object")return null;
  var src=cleanUrl(e.scriptSrc);
  if(!src||!/^\d{1,12}$/.test(e.accountId||"")||!/^[A-Za-z0-9]{3,24}$/.test(e.formId||""))return null;
  return{accountId:e.accountId,formId:e.formId,src:src};
}
var embedBox=document.getElementById("signup-embed"),embedStatus=document.getElementById("signup-embed-status"),
embedMsg=document.getElementById("signup-embed-msg"),embedState="idle",embedHost=null,embedScript=null,embedTimer=0,embedWatch=null,embedAsked=false;
if(embed&&!embedBox)return;

/* Reveal the entry points and hide the Coming soon fallback. */
if(embed){form.hidden=true;embedBox.hidden=false}
if(!betaOk||embed){betaWrap.hidden=true;beta.disabled=true}
root.classList.add("signup-live");

function hero(fn){var h=window.SwingFitHero;if(h){try{fn(h)}catch(e){}}}

/* Tell the optional campaign measurement (analytics.js) what happened: only a real closed-to-open change with the
   button's placement, or a failed form load with a broad reason. A page event only: nothing is sent from here, and
   nothing happens if measurement is off. Errors in a listener cannot affect the sign-up. */
function announce(d){
  /* A direct link can open the panel before analytics.js has loaded. Until it is listening, keep at most a few of
     these page events in memory for it to read once; nothing is stored or sent from here. */
  try{if(!window.SwingFitMeasureReady){var q=window.SwingFitSignupEarly=window.SwingFitSignupEarly||[];if(q.length<10)q.push(d)}}catch(e){}
  try{document.dispatchEvent(new CustomEvent("swingfit:signup",{detail:d}))}catch(e){}
}

function open(from,placement){
  if(dlg.open)return;
  opener=from||document.activeElement;
  scrollTop0=window.pageYOffset||0;
  root.style.setProperty("--signup-sb",Math.max(0,window.innerWidth-root.clientWidth)+"px");
  root.classList.add("signup-open");
  hero(function(h){h.suspend()});
  showForm();
  if(embed)loadEmbed();else loadProvider();
  dlg.showModal();
  watchViewport();
  var coarse=window.matchMedia&&matchMedia("(pointer: coarse)").matches;
  (coarse||embed?title:email).focus({preventScroll:true});
  if(dlg.open)announce({type:"open",placement:placement||(from&&from.getAttribute&&from.getAttribute("data-signup-placement"))||""});
}

function showForm(){formView.hidden=false;doneView.hidden=true;clearMsg();setBusy(false)}
function showDone(){formView.hidden=true;doneView.hidden=false;doneMsg.focus({preventScroll:true})}
function clearMsg(){msg.textContent="";email.removeAttribute("aria-invalid")}
function problem(t,invalid){
  msg.textContent=t;
  if(invalid)email.setAttribute("aria-invalid","true");else email.removeAttribute("aria-invalid");
}
function setBusy(b){busy=b;submit.setAttribute("aria-disabled",b?"true":"false");submit.textContent=b?"Sending\u2026":SUBMIT_LABEL}

function loadProvider(){
  var src=cleanUrl(P.scriptSrc);
  if(providerLoad||!src)return;
  providerLoad=new Promise(function(done){
    var s=document.createElement("script");s.src=src;s.async=true;s.onload=done;s.onerror=done;document.head.appendChild(s);
  });
}

/* Embedded mode: nothing from the provider loads until the panel is opened. The provider's own script then draws its
   form into .ml-embedded. We cannot see inside it, so there is no "done" view of our own. */
function embedFail(reason){
  if(embedState!=="loading")return;
  announce({type:"load_error",reason:reason==="timeout"?"timeout":"network"});
  clearTimeout(embedTimer);
  if(embedWatch){embedWatch.disconnect();embedWatch=null}
  if(embedScript&&embedScript.parentNode)embedScript.parentNode.removeChild(embedScript);
  if(embedHost&&embedHost.parentNode)embedHost.parentNode.removeChild(embedHost);
  embedScript=embedHost=null;embedState="idle";
  embedStatus.textContent="";
  embedMsg.textContent="We couldn\u2019t load the sign-up form. Close this and try again, or email "+support+".";
}
function loadEmbed(){
  if(embedState==="loading"||embedState==="ready")return;
  embedState="loading";embedMsg.textContent="";embedStatus.textContent="Loading the sign-up form\u2026";
  embedHost=document.createElement("div");embedHost.className="ml-embedded";embedHost.setAttribute("data-form",embed.formId);
  embedBox.insertBefore(embedHost,embedStatus);
  if(typeof MutationObserver==="function"){
    embedWatch=new MutationObserver(function(){
      if(embedHost&&embedHost.childNodes.length){clearTimeout(embedTimer);embedState="ready";embedStatus.textContent="";embedWatch.disconnect();embedWatch=null}
    });
    embedWatch.observe(embedHost,{childList:true});
  }
  var w=window;
  if(!embedAsked){embedAsked=true;w.ml=w.ml||function(){(w.ml.q=w.ml.q||[]).push(arguments)};w.ml("account",embed.accountId)}
  embedScript=document.createElement("script");embedScript.src=embed.src;embedScript.async=true;
  var mine=embedScript;embedScript.onerror=function(){if(embedScript===mine)embedFail("network")};
  if(!embedWatch)embedScript.onload=function(){clearTimeout(embedTimer);embedState="ready";embedStatus.textContent=""};
  embedTimer=setTimeout(function(){if(embedState==="loading")embedFail("timeout")},P.timeoutMs||15000);
  document.head.appendChild(embedScript);
}

/* Keep the panel above the on-screen keyboard (iOS keeps the layout viewport, so use the visual viewport). */
function fit(){
  var vv=window.visualViewport;if(!vv)return;
  var kb=Math.round(window.innerHeight-vv.height-vv.offsetTop);
  if(kb>80&&vv.scale<=1.01){dlg.classList.add("kb");dlg.style.setProperty("--kb",kb+"px");dlg.style.setProperty("--vvh",Math.round(vv.height)+"px")}
  else{dlg.classList.remove("kb");dlg.style.removeProperty("--kb");dlg.style.removeProperty("--vvh")}
}
function watchViewport(){var vv=window.visualViewport;if(vv){vv.addEventListener("resize",fit);vv.addEventListener("scroll",fit);fit()}}
function unwatchViewport(){var vv=window.visualViewport;if(vv){vv.removeEventListener("resize",fit);vv.removeEventListener("scroll",fit)}dlg.classList.remove("kb");dlg.style.removeProperty("--kb");dlg.style.removeProperty("--vvh")}

function validEmail(v){return v.length>0&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)}

function hasEmailError(j){
  try{return !!(j&&j.errors&&JSON.stringify(j.errors).toLowerCase().indexOf("email")>-1)}catch(e){return false}
}
function judge(r){
  if(r.ok&&r.json&&r.json.success===true)return "ok";
  if(r.status===429)return "slow";
  if((r.status===400||r.status===422)&&hasEmailError(r.json))return "invalid";
  return "fail";
}

function send(address){
  var fd=new FormData(),k,h=P.hiddenFields||{};
  fd.append(P.emailField||"fields[email]",address);
  for(k in h){if(Object.prototype.hasOwnProperty.call(h,k))fd.append(k,h[k])}
  if(betaOk&&beta.checked)fd.append(P.beta.field,P.beta.value);
  setBusy(true);clearMsg();why="";
  ctl=new AbortController();
  var mine=ctl,timer=setTimeout(function(){why="timeout";mine.abort()},P.timeoutMs||15000);
  fetch(endpoint,{method:"POST",body:fd,headers:{Accept:"application/json"},credentials:"omit",cache:"no-store",signal:mine.signal})
  .then(function(res){return res.text().then(function(t){var j=null;try{j=JSON.parse(t)}catch(e){}return{status:res.status,ok:res.ok,json:j}})})
  .then(function(r){finish(judge(r),mine)},function(){finish("fail",mine)});
  /* clearTimeout runs in finish() */
  mine.timer=timer;
}
function finish(result,mine){
  clearTimeout(mine.timer);
  if(ctl!==mine||why==="closed")return;
  ctl=null;setBusy(false);
  if(result==="ok"){
    fails=0;email.value="";beta.checked=false;showDone();return;
  }
  if(result==="invalid"){problem(TEXT.invalid,true);email.focus();return}
  fails+=1;
  var t=result==="slow"?TEXT.slow:TEXT.fail;
  if(fails>=2)t+=" If this keeps happening, email "+support+".";
  problem(t,false);email.focus();
}

form.addEventListener("submit",function(e){
  e.preventDefault();
  if(busy)return;
  var v=email.value.trim();
  if(!validEmail(v)){problem(TEXT.invalid,true);email.focus();return}
  send(v);
});
email.addEventListener("input",function(){if(msg.textContent&&email.getAttribute("aria-invalid")==="true")clearMsg()});
email.addEventListener("focus",function(){setTimeout(function(){if(dlg.open&&document.activeElement===email&&email.scrollIntoView)email.scrollIntoView({block:"center"})},320)});

/* One delegated opener; one close path. Handlers are bound once, so reopening never duplicates them. */
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("[data-signup-open]"):null;
  if(t){e.preventDefault();open(t)}
});
document.getElementById("signup-close").addEventListener("click",function(){dlg.close()});
doneView.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-signup-close]"))dlg.close()});
dlg.addEventListener("pointerdown",function(e){backdropDown=(e.target===dlg)});
dlg.addEventListener("click",function(e){if(e.target===dlg&&backdropDown)dlg.close();backdropDown=false});
dlg.addEventListener("close",function(){
  if(ctl){why="closed";ctl.abort();ctl=null}
  setBusy(false);unwatchViewport();
  root.classList.remove("signup-open");root.style.removeProperty("--signup-sb");
  if((window.pageYOffset||0)!==scrollTop0)window.scrollTo(0,scrollTop0);
  hero(function(h){h.release()});
  /* Direct link: drop only the #notify, so a reload or a copied address does not open the panel again. */
  byHash=false;
  if(atNotify()){try{history.replaceState(history.state,"",location.pathname+location.search)}catch(x){}}
  var t=opener;opener=null;
  if(!t||!document.contains(t)||t.offsetParent===null)t=document.querySelector("[data-signup-open]");
  if(t){try{t.focus({preventScroll:true})}catch(x){}}
});

/* Direct link (#notify): open on arrival once the page is ready, and when the address changes to #notify while the
   page is open. Leaving #notify with the browser's Back button closes a panel that the link opened. */
function atNotify(){return String(location.hash||"").toLowerCase()===HASH}
function fromLink(){if(!atNotify()||dlg.open)return;byHash=true;open(null,"direct_link")}
window.addEventListener("hashchange",function(){if(atNotify())fromLink();else if(byHash&&dlg.open)dlg.close()});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fromLink);else fromLink();
})();
