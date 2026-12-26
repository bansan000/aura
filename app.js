"use strict";
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const money = value => "$"+Math.round(value).toLocaleString("en-US");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const modal = document.querySelector("dialog");
let toastTimer;
function notify(message){
  $("toast").textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$("toast").textContent="",3600);
}
function show(title, html){
  $("title").textContent=title;
  $("content").innerHTML=html;
  document.body.classList.add("lock");
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  $("close").focus({preventScroll:true});
}
$("close").onclick=()=>modal.close();
modal.onclose=()=>document.body.classList.remove("lock");
modal.onclick=e=>{if(e.target===modal && !modal.matches(":hover"))modal.close()};
document.addEventListener("error",e=>{
  const img=e.target;
  if(img.tagName==="IMG" && !img.dataset.failed){
    img.dataset.failed="1";
    img.alt="Image unavailable";
    img.removeAttribute("src");
  }
},true);

// Navigation and motion
const sections=all("main section");
const labels=["Home","Inventory","Featured","Financing","Trade-In","Testimonials","About","Contact"];
$("nav").innerHTML=sections.map((s,i)=>`<a href="#${s.id}">${labels[i]}</a>`).join("");
const links=all("nav a");
function menu(open){
  $("nav").classList.toggle("open",open);
  $("menu").setAttribute("aria-expanded",open);
}
$("menu").onclick=()=>menu(!$("nav").classList.contains("open"));
document.addEventListener("click",e=>{if(!e.target.closest("#menu")) menu(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape")menu(false)});
let consent=false, decided=false;
try{
  consent=document.cookie.includes("auraTheme=");
  decided=consent||sessionStorage.auraDismissed==="yes";
}catch{}
function setTheme(day){
  document.documentElement.classList.toggle("day",day);
  $("theme").setAttribute("aria-pressed",day);
  $("theme").firstChild.innerHTML=day?"&#xf186;":"&#xf185;";
  if(consent) document.cookie="auraTheme="+(day?"day":"night")+";max-age=31536000;SameSite=Lax";
}
setTheme(consent&&document.cookie.includes("auraTheme=day"));
$("theme").onclick=()=>setTheme(!document.documentElement.classList.contains("day"));
$("privacy").onclick=()=>$("cookies").hidden=false;
function preference(allow){
  consent=allow; decided=true;
  $("cookies").hidden=true;
  try{
    sessionStorage.auraDismissed="yes";
    if(allow)setTheme(document.documentElement.classList.contains("day"));
    else document.cookie="auraTheme=;max-age=0";
  }catch{}
  notify(allow?"Theme preferences enabled":"Optional cookies disabled");
}
$("allow").onclick=()=>preference(true);
$("deny").onclick=()=>preference(false);
function onScroll(){
  let index=sections.findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.35);
  if(innerHeight+scrollY>=document.body.scrollHeight-4)index=sections.length-1;
  links.forEach((a,i)=>{
    a.classList.toggle("active",i===index);
    if(i===index)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");
  });
  $("progress").style.transform="scaleX("+scrollY/(document.documentElement.scrollHeight-innerHeight)+")";
  $("floating").hidden=scrollY<innerHeight*.6;
  if(!decided&&scrollY>innerHeight*.65)$("cookies").hidden=false;
}
addEventListener("scroll",onScroll,{passive:true});
addEventListener("resize",onScroll);
onScroll();
if(!reduced){
  const start=performance.now();
  function tick(t){
    const fraction=Math.max(0,Math.min(1,(t-start-270)/1150));
    all("[data-end]").forEach(el=>el.textContent=Math.round(el.dataset.end*(1-(1-fraction)**3)).toLocaleString("en-US"));
    if(fraction<1)requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  if(matchMedia("(pointer:fine)").matches){
    $("home").onpointermove=e=>$("hero").style.translate=(e.clientX/innerWidth-.5)*10+"px "+(e.clientY/innerHeight-.5)*8+"px";
    $("cars").onpointermove=e=>{
      const c=e.target.closest(".card");
      if(!c)return;
      const b=c.getBoundingClientRect();
      c.style.transform=`perspective(900px) rotateY(${(e.clientX-b.left)/b.width*5-2.5}deg) rotateX(${2-(e.clientY-b.top)/b.height*4}deg)`;
      c.onpointerleave=()=>c.style.transform="";
    };
  }
}

// Hero and featured gallery
const featured=[vehicles[0],vehicles[2],vehicles[1]];
let slide=0;
function spotlight(step){
  slide=(slide+step+featured.length)%featured.length;
  const car=featured[slide];
  if(step){
    const img=$("hero").cloneNode();
    img.src=slide?car.src:"assets/hero.jpg";
    img.alt=car.name;
    $("hero").replaceWith(img);
    img.style.filter=slide?"brightness(.67)":"";
  }
  $("slide").innerHTML=`<b>0${slide+1}</b><span><u style="width:${100*(slide+1)/3}%"></u></span>03`;
  $("spotName").textContent=car.name;
}
spotlight(0);
all("[data-step]").forEach(b=>b.onclick=()=>spotlight(+b.dataset.step));
$("spotName").onclick=()=>details(featured[slide]);
$("deck").innerHTML=featured.map(c=>`<article><img loading="lazy" src="${c.src}" alt="${c.name}"><div>
<small>${c.year} · ${c.hp} HP · ${c.status}</small><h3>${c.name}</h3>
<button class="btn" data-detail="${c.id}">${money(c.price)} &nbsp; ↗</button></div></article>`).join("");
function moveDeck(direction){
  const d=$("deck"), step=d.firstChild.offsetWidth+20, max=d.scrollWidth-d.clientWidth;
  let left=d.scrollLeft+direction*step;
  if(direction>0&&d.scrollLeft>=max-2)left=0;
  if(direction<0&&d.scrollLeft<2)left=max;
  d.scrollTo({left,behavior:reduced?"instant":"smooth"});
}
$("next").onclick=()=>moveDeck(1);
$("prev").onclick=()=>moveDeck(-1);

// Inventory and persistent shortlist
let saved=new Set(), expanded=false;
try{saved=new Set(JSON.parse(localStorage.auraSaved||"[]").filter(id=>vehicles.some(c=>c.id===id)))}catch{}
function payment(amount,apr=6.5,months=60){
  const r=apr/1200;
  return r?amount*r/(1-(1+r)**-months):amount/months;
}
const specs=c=>`${c.year} · ${c.miles.toLocaleString("en-US")} mi · ${c.hp} hp<br>${c.fuel} · ${c.gear}`;
function card(c){
  return `<article class="card">
  <button class="photo" data-detail="${c.id}"><img loading="lazy" src="${c.src}" alt="View ${c.name}"></button>
  <span class="badge">${c.status}</span><button class="round heart" data-save="${c.id}" aria-label="Save ${c.name}" aria-pressed="${saved.has(c.id)}"><i class="${saved.has(c.id)?"":"regular"}">&#xf004;</i></button>
  <div class="info"><h3>${c.name}</h3><p>${specs(c)}</p>
  <div class="row"><b>${money(c.price)}</b><small>Est. ${money(payment(c.price*.8))}/mo</small></div>
  <div class="actions"><button class="btn primary" data-detail="${c.id}">View Details</button><button class="btn" data-contact="${c.id}">Contact Seller</button></div></div></article>`;
}
const facets={brand:"All brands",model:"All models",fuel:"Fuel type",gear:"Transmission",status:"Availability"};
function options(key,list){
  $(key).replaceChildren(new Option(facets[key],""));
  [...new Set(list.map(c=>c[key]))].sort().forEach(v=>$(key).add(new Option(v,v)));
}
Object.keys(facets).forEach(k=>options(k,vehicles));
function render(){
  const search=$("search").value.trim().toLowerCase();
  const [low,high]=$("price").value?$("price").value.split(",").map(Number):[0,Infinity];
  const matches=vehicles.filter(c=>c.price>=low&&c.price<high&&
    Object.keys(facets).every(k=>!$(k).value||$(k).value===c[k])&&
    search.split(/\s+/).every(word=>[c.year,c.name,c.fuel,c.gear,c.status].join(" ").toLowerCase().includes(word)));
  $("results").textContent=matches.length?matches.length+" vehicle"+(matches.length===1?"":"s"):"No matches. Try clearing a filter.";
  $("cars").innerHTML=matches.slice(0,expanded?Infinity:6).map(card).join("");
  $("more").hidden=matches.length<=6;
  $("more").textContent=expanded?"Show fewer":"Show all "+matches.length+" vehicles";
  $("count").textContent=saved.size;
  $("saved").setAttribute("aria-label",saved.size+" saved vehicles");
}
$("filters").onsubmit=e=>e.preventDefault();
$("filters").oninput=e=>{
  if(e.target.id==="brand")options("model",vehicles.filter(c=>!e.target.value||c.brand===e.target.value));
  expanded=false;render();
};
$("clear").onclick=()=>{$("filters").reset();options("model",vehicles);expanded=false;render()};
$("more").onclick=()=>{expanded=!expanded;render();if(!expanded)$("inventory").scrollIntoView()};
render();
function shortlist(){
  show("Saved vehicles",vehicles.filter(c=>saved.has(c.id)).map(card).join("")||"<p>Choose a heart on any vehicle to save it here.</p><a class='btn' href='#inventory'>Explore inventory</a>");
}
$("saved").onclick=shortlist;
function details(c){
  const gallery=vehicles.filter(v=>$("cars").querySelector('[data-detail="'+v.id+'"]'));
  const list=gallery.includes(c)&&gallery.length>1?gallery:vehicles;
  const i=list.indexOf(c);
  show(c.name,`<button class="gallery" aria-label="Toggle photo zoom"><img src="${c.src}" alt="${c.name}"></button>
  <div class="row"><button class="round" aria-label="Previous vehicle" data-detail="${list[(i+list.length-1)%list.length].id}">←</button><small>Gallery ${i+1} / ${list.length} · Tap to zoom</small><button class="round" aria-label="Next vehicle" data-detail="${list[(i+1)%list.length].id}">→</button></div>
  <p>${specs(c)} · ${c.status}</p><h3>${money(c.price)}</h3><br>
  <button class="btn primary" data-contact="${c.id}">Contact Seller</button>
  <button class="btn" data-loan="${c.id}">Estimate payments</button>`);
  modal.querySelector(".gallery").onclick=e=>e.currentTarget.classList.toggle("zoom");
}
document.addEventListener("click",e=>{
  if(e.target.closest("dialog a"))modal.close();
  const b=e.target.closest("[data-detail],[data-contact],[data-save],[data-loan]");
  if(!b)return;
  const d=b.dataset,c=vehicles.find(v=>v.id===Number(d.detail||d.contact||d.save||d.loan));
  if(d.detail)return details(c);
  if(d.save){
    if(saved.has(c.id))saved.delete(c.id);else saved.add(c.id);
    try{localStorage.auraSaved=JSON.stringify([...saved])}catch{}
    render();
    if(modal.open)shortlist();
    else {
      document.querySelector('[data-save="'+c.id+'"]').focus({preventScroll:true});
      notify(saved.has(c.id)?"Vehicle saved":"Vehicle removed");
    }
    return;
  }
  modal.close();
  if(d.contact){
    $("inquiry").elements.message.value="I’m interested in the "+c.year+" "+c.name+". Please confirm availability and viewing times.";
    location.hash="contact";
    $("inquiry").scrollIntoView({block:"center"});
  }else{
    $("cost").value=c.price;
    $("down").value=c.price*.2;
    calculate();
    location.hash="financing";
    $("financing").scrollIntoView();
  }
});

// Linked numeric and range controls. The ring divides principal and interest.
const controls=[
  ["cost","Vehicle price ($)",1000,5000000,120000,1],
  ["down","Down payment ($)",0,5000000,24000,1],
  ["apr","Annual interest rate (%)",0,30,6.5,.01],
  ["months","Loan term (months)",12,96,60,1]
];
for(const [id,label,min,max,value,step] of controls){
  $("loan").insertAdjacentHTML("beforeend",`<div class="row"><label for="${id}">${label}</label>
  <input type="number" id="${id}" min="${min}" max="${max}" value="${value}" step="${step}"></div>
  <input type="range" id="${id}Range" aria-label="${label}" min="${min}" max="${max}" value="${value}" step="${step}">`);
  $(id+"Range").oninput=e=>{$(id).value=e.target.value;calculate()};
  $(id).oninput=()=>{if($(id).value&&$(id).validity.valid)calculate()};
  $(id).onchange=()=>{$(id).value=Math.min(+$(id).max,Math.max(min,+$(id).value));calculate()};
}
$("loan").onsubmit=e=>e.preventDefault();
function calculate(){
  $("downRange").max=$("down").max=$("cost").value;
  $("down").value=Math.min(+$("down").value,+$("cost").value);
  controls.forEach(([id])=>$(id+"Range").value=$(id).value);
  const amount=$("cost").value-$("down").value, months=+$("months").value;
  const monthly=payment(amount,+$("apr").value,months), total=monthly*months;
  for(const [id,n] of Object.entries({monthly,principal:amount,interest:Math.max(0,total-amount),total}))$(id).textContent=money(n);
  document.querySelector(".ring").style.setProperty("--ratio",(total?amount/total*100:0)+"%");
}
calculate();

// Trade-in illustration. Photo object URLs never leave the browser.
const trade=$("trade"), year=new Date().getFullYear();
trade.elements.year.max=year+1;
let previews=[];
$("photos").onchange=e=>{
  previews.forEach(url=>URL.revokeObjectURL(url));
  previews=[...e.target.files].filter(f=>f.type.startsWith("image/")).slice(0,4).map(f=>URL.createObjectURL(f));
  $("previews").innerHTML=previews.map(src=>`<img src="${src}" alt="Trade-in preview">`).join("");
};
function estimate(){
  const f=Object.fromEntries(new FormData(trade));
  const age=Math.max(0,year-f.year);
  const value=f.msrp*.88**age*Math.max(.3,1-f.miles/360000)*f.condition;
  $("valuation").textContent=trade.checkValidity()?money(value*.9)+" – "+money(value*1.1):"";
}
trade.oninput=estimate;
trade.onsubmit=e=>{e.preventDefault();estimate();$("valuation").scrollIntoView({block:"center"})};

// Editorial and contact
const reviews=[
  ["Julian M.","The advisor sent me a cold-start video and the full service file before I even booked my flight."],
  ["Maya L.","We tried two cars on the same canyon road. That second drive made the choice easy."],
  ["Ethan C.","My trade-in and delivery took one visit. They even paired my phone before I drove away."]
];
let review=0,paused=reduced;
function story(){
  const [name,quote]=reviews[review];
  $("reviews").innerHTML=`<span aria-label="5 out of 5 stars">★★★★★</span><blockquote>“${quote}”</blockquote><div class="row"><img loading="lazy" src="assets/${24+review}.jpg" alt="">${name}</div>`;
  if(!reduced)$("reviews").animate([{opacity:.3},{opacity:1}],{duration:450});
  $("pause").textContent=paused?"Play":"Pause";
}
story();
$("pause").onclick=()=>{paused=!paused;story()};
setInterval(()=>{if(!paused&&!document.hidden&&!$("reviews").matches(":hover")){review=(review+1)%reviews.length;story()}},6500);
$("team").innerHTML=[["Avery Chen","Managing director"],["Daniel Hart","Vehicle specialist"],["Leah Ross","Client advisor"]].map(([name,job],i)=>`<article><img loading="lazy" src="assets/${27+i}.jpg" alt=""><p><b>${name}</b><br>${job}</p></article>`).join("");
$("chat").onclick=()=>show("AURA concierge",`<p>Automated showroom guide</p><details><summary>When can I visit?</summary>Monday to Saturday, 9 AM to 6 PM Pacific time. Sunday by appointment.</details><details><summary>How do I reserve a viewing?</summary>Pick a car and select Contact Seller to prepare a request.</details><a class="btn" href="#inventory">Find a car</a><a class="btn" href="#financing">Plan payments</a><a class="btn" href="#contact">Contact us</a>`);
for(const id of ["inquiry","newsletter"]){
  $(id).onsubmit=e=>{
    e.preventDefault();
    const form=e.currentTarget;
    const body=[...new FormData(form)].map(([k,v])=>k+": "+v.trim()).join("\n");
    const subject=id==="inquiry"?"Vehicle inquiry":"Subscribe to AURA arrivals";
    notify("Demo draft only. No information was sent.");
    location.href="mailto:hello@aura.example?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
  };
}
const publicUrl=location.protocol==="file:"?"https://bansan000.github.io/aura/":location.origin+location.pathname;
$("wa").href+="?text="+encodeURIComponent("AURA showroom "+publicUrl);
$("share").href+="?u="+encodeURIComponent(publicUrl);
