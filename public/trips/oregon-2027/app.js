/* The site CSP blocks style="" attributes, so markup carries data-st and this applies it through the CSSOM, which the CSP allows. */
{const fx=r=>{if(r.nodeType!==1)return;if(r.dataset&&r.dataset.st!=null){r.style.cssText=r.dataset.st;r.removeAttribute("data-st")}r.querySelectorAll("[data-st]").forEach(e=>{e.style.cssText=e.dataset.st;e.removeAttribute("data-st")})};
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(fx))).observe(document.documentElement,{childList:true,subtree:true})}
{
const DAYS=TRIP.days.map(([n,t])=>({n,t}));
const C=["--d0","--d1","--d2","--d3","--d4"];
const PH={
 "crater-lake":["Crater Lake and Wizard Island from the rim","Trougnouf (Benoit Brummer)","CC BY 4.0",""],
 "garfield":["Garfield Peak Trail near the summit","Bobjgalindo","CC BY-SA 4.0",""],
 "mount-scott":["The Mount Scott Trail, with the lake beyond","Mark Gorzynski","CC BY-SA 4.0",""],
 "watchman":["Watchman Peak fire lookout (June, with late snow)","Guywelch2000","CC BY 4.0",""],
 "plaikni":["Plaikni Falls","Bobjgalindo","CC BY-SA 3.0",""],
 "rogue-gorge":["The top of the Rogue Gorge near Union Creek","Finetooth","CC BY-SA 3.0",""],
 "natural-bridge":["The Rogue River pouring out of the lava tube at Natural Bridge","Finetooth","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Rogue_lava_tube_exit.jpg"],
 "phantom-ship":["Phantom Ship, the rock island seen from Sun Notch","Gregory \"Slobirdr\" Smith","CC BY-SA 2.0","https://commons.wikimedia.org/wiki/File:Phantom_Ship_-_Crater_Lake_National_Park_(15176204199).jpg"],
 "pinnacles":["Pumice spires of the Pinnacles","NPS photo, Mimi Gorman","Public domain","https://www.nps.gov/places/pinnacles.htm"],
 "stout-grove":["Old-growth redwoods in Stout Memorial Grove, the same park as Howland Hill Road","Chmee2","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Stout_Memorial_Grove_in_Jedediah_Smith_Redwoods_State_Park_in_2011_(22).JPG"],
 "battery-point":["Battery Point Lighthouse on its tidal island","Frank Schulenburg","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Battery_Point_Lighthouse_(September_2013).jpg"],
 "enderts-beach":["Bluffs and surf above Enderts Beach","NPS, John Chao","Public domain","https://www.nps.gov/places/endertsbeach.htm"],
 "table-rocks":["Upper Table Rock, seen from the Denman Wildlife Area","ZabMilenko","CC BY 3.0","https://commons.wikimedia.org/wiki/File:Upper_Table_Rock_from_Denman.jpg"],
 "jacksonville":["The 1883 brick courthouse, now a museum, in Jacksonville","Geographer at English Wikipedia","CC BY 2.5","https://commons.wikimedia.org/wiki/File:Jacksonville_Oregon_Museum.jpg"],
 "rim-village":["Crater Lake Lodge at Rim Village, Garfield Peak behind","Scott Catron (Zaui)","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:0707_Crater_Lake_Lodge.JPG"],
 "crescent-city":["Crescent City and its harbor across the bay","Mike (via Flickr)","CC BY 2.0","https://commons.wikimedia.org/wiki/File:Crescent_City,_CA.jpg"],
 "medford-airport":["Medford airport terminal (about 2009)","Joseph Hunkins (via Flickr)","CC BY 2.0","https://commons.wikimedia.org/wiki/File:MFR_Terminal.jpg"],
 "prospect":["The historic Prospect Hotel in Prospect","Finetooth","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Prospect_Hotel_Oregon.jpg"],
 "rogue-river":["The Rogue River downstream near Grants Pass (not the jet boat stretch)","Greg Shine, BLM Oregon and Washington","CC BY 2.0","https://commons.wikimedia.org/wiki/File:The_Wild_%26_Scenic_Rogue_River_(48205898602).jpg"],
 "medford":["Medford and the Rogue Valley from the air","Little Mountain 5","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Medford_Oregon.jpg"]};
const S=TRIP.stops.map((s,i)=>({...s,i}));
const dur=m=>m==null?"":m<60?m+" min":Math.floor(m/60)+" hr"+(m%60?" "+m%60+" min":"");
const nextOf=i=>{const s=S[i];if(s.f=="a")return null;for(let j=i+1;j<S.length;j++){if(S[j].d!=s.d)return null;if(S[j].f!="a")return S[j]}return null};
const altOf=i=>S.find(x=>x.f=="a"&&x.i-2==i);
function legText(to){const g=to.leg;if(!g)return"";let t=g.mi?`Drive ${dur(g.min)} (${g.mi} mi) on ${g.road}`:`${dur(g.min)} ${g.road}`;if(g.extra)t+=`, plus ${dur(g.extra)} ${g.elabel}`;return t+` to ${to.n}`}
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const col=d=>getComputedStyle(document.documentElement).getPropertyValue(C[d]).trim();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);

// map
const map=L.map("map",{zoomSnap:.25,attributionControl:true,preferCanvas:false,minZoom:6,maxZoom:15});
map.attributionControl.setPrefix(false).addAttribution("Topo: <a href=\"https://www.usgs.gov/programs/national-geospatial-program/national-map\">USGS The National Map</a> · Roads: © <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors via OSRM · Boundaries: U.S. Census Bureau");
map.createPane("base").style.zIndex=150;
const PK={6:"a",7:"a",8:"a",9:"a",10:"a",11:"b",12:"c"},PL={};
const pack=k=>PL[k]||(PL[k]=new Promise(r=>{const s=document.createElement("script");s.src="topo-"+k+".js";s.onload=s.onerror=()=>r();document.head.appendChild(s)}));
const Topo=L.TileLayer.extend({createTile(c,done){const img=document.createElement("img");img.alt="";const k=c.z+"/"+c.x+"/"+c.y;
 pack(PK[c.z]).then(()=>{const t=window.TOPO&&TOPO[k];if(t){img.onload=()=>done(null,img);img.onerror=()=>done(new Error("tile"),img);img.src="data:image/jpeg;base64,"+t}else{img.style.visibility="hidden";done(null,img)}});return img}});
const topo=new Topo("",{minZoom:6,maxNativeZoom:12,maxZoom:15,bounds:[[41.4,-124.7],[43.3,-121.6]]}).addTo(map);pack("a");
const allB=L.latLngBounds(S.map(s=>s.ll)).pad(.12);
map.fitBounds(allB);
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const land=L.geoJSON(BASEMAP.states,{pane:"base",style:()=>({color:css("--state"),weight:0,fillColor:css("--land"),fillOpacity:1}),interactive:false}).addTo(map);
const cty=L.geoJSON(BASEMAP.counties,{pane:"base",style:()=>({color:css("--county"),weight:1,fill:false}),interactive:false}).addTo(map);
const brd=L.geoJSON(BASEMAP.border,{style:()=>({color:css("--state"),weight:2,dashArray:"6 5"}),interactive:false}).addTo(map);
const lake=L.circle([42.9446,-122.109],{pane:"base",radius:4300,color:css("--lake"),weight:1,fillColor:css("--lake"),fillOpacity:.85,interactive:false}).addTo(map);
const lbl=(ll,t,c)=>L.marker(ll,{interactive:false,icon:L.divIcon({className:"",html:`<div class="lbl ${c||""}">${t}</div>`,iconSize:null})}).addTo(map);
lbl([42.12,-122.55],"OREGON");lbl([41.86,-122.55],"CALIFORNIA");

// pins: number within day
const num={};S.forEach(s=>{num[s.d]=(num[s.d]||0)+1;s.k=num[s.d]});
const pins=S.map(s=>L.marker(s.ll,{zIndexOffset:s.i,keyboard:false,icon:L.divIcon({className:"",iconSize:[26,26],iconAnchor:[13,13],html:`<div class="pin ${s.f=="a"?"alt":""}" data-st="background:${col(s.d)}">${s.k}</div>`})}).addTo(map).on("click",()=>go(s.i,true)).bindTooltip(esc(s.n),{direction:"top",offset:[0,-12]}));

// path segments: each stop (not alternative) connects from previous on-path stop
const prevOn=i=>{for(let j=i-1;j>=0;j--)if(S[j].f!="a")return j;return -1};
const RT=S.map(s=>{const r=ROUTES[s.i];if(!r)return null;const P=r.path;const cum=[0];for(let k=1;k<P.length;k++)cum.push(cum[k-1]+Math.hypot(P[k][0]-P[k-1][0],(P[k][1]-P[k-1][1])*0.74));return{P,cum,walk:r.walk,src:r.src}});
const part=(r,e)=>{if(e>=1)return r.P;const L0=r.cum[r.cum.length-1]*e;let k=1;while(k<r.cum.length-1&&r.cum[k]<L0)k++;const a=r.P[k-1],b=r.P[k],f=(L0-r.cum[k-1])/((r.cum[k]-r.cum[k-1])||1);return r.P.slice(0,k).concat([[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]])};
const segs=S.map(s=>{const r=RT[s.i];if(!r)return null;const alt=s.f=="a",w=r.walk;return{r,c:L.polyline([],{color:"#fff",weight:alt||w?5:8,opacity:.85,interactive:false}),l:L.polyline([],{color:col(s.d),weight:alt||w?3:4.5,opacity:1,dashArray:alt?"5 7":w?"2 6":null,lineCap:"round",interactive:false})}});
const segSet=(g,pts)=>{g.c.setLatLngs(pts);g.l.setLatLngs(pts)};const segOn=g=>{if(!map.hasLayer(g.l)){g.c.addTo(map);g.l.addTo(map)}};const segOff=g=>{if(map.hasLayer(g.l)){map.removeLayer(g.c);map.removeLayer(g.l)}};
const fly=(b,cb)=>{if(reduce){map.fitBounds(b);cb();return}let ok=false;const fin=()=>{if(!ok){ok=true;cb()}};map.once("moveend",fin);setTimeout(fin,1900);map.flyToBounds(b,{duration:1.3})};

// UI
$("days").innerHTML=`<button data-d="-1" aria-pressed="false"><i data-st="background:var(--ink)"></i>Whole trip</button>`+DAYS.map((d,k)=>`<button data-d="${k}" aria-pressed="false"><i data-st="background:var(${C[k]})"></i>${d.n}</button>`).join("");
$("dots").innerHTML=S.map(s=>`<b data-st="background:var(${C[s.d]})" data-i="${s.i}" title="${esc(s.n)}"></b>`).join("");
const drv=d=>S.filter(s=>s.d==d&&s.f!="a"&&s.leg&&s.leg.mi).reduce((a,s)=>a+s.leg.min,0);
const hik=d=>S.filter(s=>s.d==d&&s.f!="a"&&s.trail&&s.trail.min).reduce((a,s)=>a+s.trail.min,0);
const T0=300,T1=1380,PX=.9;
const hm=x=>{let h=Math.floor(x/60),m=x%60,ap=h<12?"AM":"PM";h=h%12||12;return h+(m?":"+String(m).padStart(2,"0"):"")+" "+ap};
const ev=[];
S.forEach(s=>{const lane=s.f=="a"||(s.d==4&&s.i==25)?2:(s.d==4&&s.i==24?1:0);
 let st;if(s.dm!=null)st=s.dm;else if(s.i>0){const pv=s.f=="a"?S[s.i-2]:(S[s.i-1].f=="a"?S[s.i-2]:S[s.i-1]);st=pv.lm??pv.am}
 let fr=s.free;if(s.i>0&&s.dm==null){const pv=S[s.i-1];if(pv.lm==null&&pv.d==s.d&&fr>=40){st+=25;fr-=25}}
 if(st!=null&&s.leg){let t=st;const g=s.leg,ex=g.extra||0;
  if(fr>=15){ev.push({d:s.d,a:t,b:t+fr,k:"free",t:s.gap?s.gap[0].toUpperCase()+s.gap.slice(1):"Free time",sub:dur(fr),fri:s.d==1,lane})}t+=fr;
  const dtx=g.mi?`Drive ${dur(g.min)} · ${g.mi} mi`:`${dur(g.min)} ${g.road}`,sub=g.mi?g.road:"";
  if(ex&&g.min>60){const h=Math.round(g.min/2);ev.push({d:s.d,a:t,b:t+h,k:"drive",t:dtx,sub,lane});t+=h;ev.push({d:s.d,a:t,b:t+ex,k:"meal",t:g.elabel[0].toUpperCase()+g.elabel.slice(1),sub:dur(ex),lane});t+=ex;ev.push({d:s.d,a:t,b:t+g.min-h,k:"drive",t:"Drive on",sub:"to "+s.n,lane});t+=g.min-h}
  else{if(ex){ev.push({d:s.d,a:t,b:t+ex,k:"meal",t:g.elabel[0].toUpperCase()+g.elabel.slice(1),sub:dur(ex),lane});t+=ex}ev.push({d:s.d,a:t,b:t+g.min,k:"drive",t:dtx,sub,lane})}}
 let b=s.lm;if(b==null)b=s.i==S.length-1?s.am+60:s.am+25;
 const lbl=s.lm==null?(s.i==S.length-1?"Return car; flight 6:34 PM":"Check in, overnight"):dur(s.stay);
 ev.push({d:s.d,a:s.am,b,k:"stop",i:s.i,t:s.n,sub:`${hm(s.am)}${s.lm?" to "+hm(s.lm):""} · ${lbl}`,loc:s.loc,hike:s.trail?`${s.trail.diff}, ${s.trail.mi} mi, ${s.trail.min?dur(s.trail.min):"drive"}`:"",lane});
 if(s.f=="a"){ev.push({d:s.d,a:s.lm,b:s.lm+16,k:"drive",t:"Drive 16 min · 10 mi",sub:"to the airport",lane:2})}});
const hours=[];for(let h=T0;h<=T1;h+=60)hours.push(`<span data-st="top:${(h-T0)*PX}px">${hm(h)}</span>`);
$("cal").innerHTML=`<div class="calhead"><div data-st="border:0"></div>${DAYS.map((d,k)=>`<div><b><i data-st="background:var(${C[k]})"></i>${d.n}</b><small>${d.t}. Drive ${dur(drv(k))}, hike ${dur(hik(k))}</small></div>`).join("")}</div><div class="calbody" data-st="height:${(T1-T0)*PX+10}px;--h:${60*PX}px"><div class="hours">${hours.join("")}</div>${DAYS.map((d,k)=>`<div class="col">${ev.filter(e=>e.d==k).map(e=>{const h=Math.max(13,(e.b-e.a)*PX-2);const thin=h<34;return `<div class="ev ${e.k} ${e.lane?"l"+e.lane:""} ${thin?"thin":""}" ${e.i!=null?`data-i="${e.i}"`:""} ${e.fri?'data-fri="1"':""} data-st="top:${(e.a-T0)*PX+1}px;height:${h}px;${e.k=="stop"?`background:color-mix(in srgb,var(${C[k]}) 22%,var(--panel));border-left-color:var(${C[k]})`:""}" title="${esc(e.t)}"><b>${esc(e.t)}</b> <span>${esc(e.sub||"")}</span>${!thin&&e.loc?`<span>${esc(e.loc)}</span>`:""}${!thin&&e.hike&&h>60?`<span>${esc(e.hike)}</span>`:""}</div>`}).join("")}</div>`).join("")}</div>`;
$("cal").onclick=e=>{const x=e.target.closest(".ev");if(!x)return;if(x.dataset.i!=null){go(+x.dataset.i,true);$("map").scrollIntoView({behavior:reduce?"auto":"smooth"})}else if(x.dataset.fri)$("questions").scrollIntoView({behavior:reduce?"auto":"smooth"})};
$("credits").innerHTML=Object.entries(PH).map(([k,v])=>`<li>${esc(v[0])}: ${esc(v[1])}, ${esc(v[2])}${v[3]?`, <a href="${esc(v[3])}">source</a>`:", via Wikimedia Commons"}</li>`).join("");

let cur=-1,playing=!reduce,timer=0,anim=0,lastDay=-2;
const ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2;
function drawUpTo(i){segs.forEach((g,k)=>{if(!g)return;if(k<=i){segSet(g,g.r.P);segOn(g)}else segOff(g)})}
function grow(i,done){const g=segs[i];if(!g||reduce){drawUpTo(i);done();return}
 drawUpTo(i-1);segSet(g,[g.r.P[0]]);segOn(g);const mi=S[i].leg&&S[i].leg.mi||0,t0=performance.now(),dur=1200+Math.min(1400,mi*8);
 cancelAnimationFrame(anim);const step=now=>{let t=Math.min(1,(now-t0)/dur),e=ease(t);segSet(g,part(g.r,e));if(t<1)anim=requestAnimationFrame(step);else done()};anim=requestAnimationFrame(step)}
function dayBounds(d){return L.latLngBounds(S.filter(s=>s.d==d||(s.i==S.findIndex(x=>x.d==d)-1)).map(s=>s.ll)).pad(.15)}
function facts(s){const ph=PH[s.p],nx=nextOf(s.i),al=altOf(s.i);
 const when=s.leave?`${s.arr} to ${s.leave}`:`Arrive ${s.arr}`;
 const stay=s.stay?dur(s.stay):"Overnight or end of day";
 const tr=s.trail?`<span class="diff ${esc(s.trail.diff)}">${esc(s.trail.diff)}</span> · ${s.trail.mi} mi · ${s.trail.ft.toLocaleString()} ft climb · ${s.trail.min?"about "+dur(s.trail.min):"no time listed"} · ${esc(s.trail.type)}. <a href="${esc(s.trail.url)}">Open on AllTrails</a>`:"No hike here";
 let next=nx?legText(nx):s.f=="a"?"Drive 16 min (10 mi) to the airport, arriving about 3:45 PM":(S[s.i+1]&&S[s.i+1].depart?`Next morning: leave ${S[s.i+1].depart}`:"End of the trip");
 if(nx&&nx.free)next+=`. Then ${dur(nx.free)} ${nx.gap?esc(nx.gap):"to spare"} before ${nx.arr}`;
 if(al)next+=`. Or ${dur(al.leg.min)} (${al.leg.mi} mi) to ${esc(al.n)} instead`;
 return `<dl class="facts"><dt>When</dt><dd>${when}</dd><dt>Time here</dt><dd>${stay}</dd><dt>Hike</dt><dd>${tr}</dd><dt>Next</dt><dd>${next}</dd></dl>`}
function show(i){const s=S[i],ph=PH[s.p],d=DAYS[s.d];
 $("photo").innerHTML=ph?`<img src="photos/${s.p}.jpg" alt="${esc(ph[0])}">`:`<div class="none" data-st="background:var(${C[s.d]})">${esc(s.n)}<br>No open-license photo found</div>`;
 $("card").innerHTML=`<span class="day" data-st="background:var(${C[s.d]})">Day ${s.d+1} · ${d.n}</span>${s.f=="o"?'<span class="tag">optional</span>':s.f=="a"?'<span class="tag">instead of the jet boat</span>':""}<h2>${esc(s.n)}</h2><p class="note">${esc(s.what)}</p>${facts(s)}${ph?`<div class="credit">${esc(ph[0])}. Photo: ${esc(ph[1])}, ${esc(ph[2])}.</div>`:""}`;
 $("count").textContent=`Stop ${i+1} of ${S.length}`;
 pins.forEach((p,k)=>{const el=p.getElement()?.firstChild;if(el){el.classList.toggle("seen",k<=i);el.classList.toggle("cur",k==i)}});
 pins[i].setZIndexOffset(1000+i);
 document.querySelectorAll("#dots b").forEach((b,k)=>{b.classList.toggle("on",k<=i);b.classList.toggle("cur",k==i)});
 document.querySelectorAll("#days button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.d==String(s.d)));
 document.querySelectorAll("#cal .ev.stop").forEach(x=>x.classList.toggle("cur",+x.dataset.i==i))}
function go(i,user){clearTimeout(timer);cancelAnimationFrame(anim);if(i<0||i>=S.length)return;
 const s=S[i],step=user?false:(i==cur+1);cur=i;
 const NR=window.TRIPNARR;if(NR)NR.onGo(i);
 const after=()=>{show(i);if(playing&&!(NR&&NR.on))timer=setTimeout(()=>{if(cur<S.length-1)go(cur+1);else{playing=false;sync()}},reduce?4500:3800)};
 const moveCam=cb=>{const b=dayBounds(s.d);if(s.d!=lastDay){lastDay=s.d;fly(b,cb)}else if(!map.getBounds().pad(-.05).contains(s.ll))fly(b,cb);else cb()};
 moveCam(()=>{if(step)grow(i,after);else{drawUpTo(i);after()}})}
function sync(){const NR=window.TRIPNARR,pl=NR&&NR.on?NR.playing():playing;$("play").textContent=pl?"Pause":(cur>=S.length-1&&!(NR&&NR.on)?"Replay":"Play")}
$("play").onclick=()=>{if(window.TRIPNARR&&TRIPNARR.on){TRIPNARR.toggle();return}if(playing){playing=false;clearTimeout(timer)}else{playing=true;if(cur>=S.length-1){lastDay=-2;drawUpTo(-1);go(0,true)}else go(cur+1)}sync()};
$("next").onclick=()=>{playing=false;sync();go(Math.min(cur+1,S.length-1))};
$("prev").onclick=()=>{playing=false;sync();go(Math.max(cur-1,0),true)};
$("days").onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=+b.dataset.d;
 if(d<0){if(window.TRIPNARR)TRIPNARR.pause();playing=false;sync();clearTimeout(timer);lastDay=-2;map.flyToBounds(allB,{duration:reduce?0:1.2});drawUpTo(S.length-1);document.querySelectorAll("#days button").forEach(x=>x.setAttribute("aria-pressed",x===b));pins.forEach(p=>p.getElement()?.firstChild.classList.add("seen"));return}
 go(S.findIndex(s=>s.d==d),true)};
$("dots").onclick=e=>{const b=e.target.closest("b");if(b)go(+b.dataset.i,true)};

addEventListener("keydown",e=>{if(e.target.closest("button,input,textarea,select,summary,[contenteditable]"))return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key=="ArrowRight")$("next").click();else if(e.key=="ArrowLeft")$("prev").click();else if(e.key==" "){e.preventDefault();$("play").click()}});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{land.setStyle({fillColor:css("--land")});cty.setStyle({color:css("--county")})});
new MutationObserver(()=>{land.setStyle({fillColor:css("--land")});cty.setStyle({color:css("--county")});brd.setStyle({color:css("--state")});lake.setStyle({color:css("--lake"),fillColor:css("--lake")})}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
sync();
window.TRIPAPP={S,DAYS,C,go:i=>go(i,true),step:i=>go(i),cur:()=>cur,sync,esc,dur,hm};
setTimeout(()=>{lastDay=-2;go(0,true)},reduce?0:900);
}
