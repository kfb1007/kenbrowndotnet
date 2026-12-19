// Optional narration: one audio track whose clock drives the map. The button stays hidden
// until narration/narration.json exists. Off by default; turned on by the viewer.
(()=>{
const A=window.TRIPAPP,btn=document.getElementById("narr");if(!A||!btn)return;
let meta=null,au=null,on=false,driving=false,raf=0,lastIdx=-1;
const idxAt=t=>{let k=0;for(let i=0;i<meta.starts.length;i++)if(meta.starts[i]<=t+0.05)k=i;return k};
const seekTo=t=>{if(au.readyState>0)au.currentTime=t;else au.addEventListener('loadedmetadata',()=>{au.currentTime=t},{once:true})};
const N={
 get on(){return on},
 playing:()=>!!au&&!au.paused&&!au.ended,
 pause(){if(au)au.pause();stopLoop();A.sync()},
 toggle(){if(!au)return;if(N.playing())N.pause();else{if(au.ended||au.currentTime>=meta.duration-0.2)au.currentTime=0;au.play().catch(()=>{});startLoop();A.sync()}},
 onGo(i){if(!on||driving||!au||!meta)return;if(idxAt(au.currentTime)!==i)seekTo(meta.starts[i]);lastIdx=i}
};
function tick(){raf=0;if(!on||!au)return;const k=idxAt(au.currentTime);
 if(k!==lastIdx&&N.playing()){lastIdx=k;driving=true;try{A.step(k)}finally{driving=false}}
 if(N.playing())raf=requestAnimationFrame(tick)}
function startLoop(){if(!raf)raf=requestAnimationFrame(tick)}
function stopLoop(){cancelAnimationFrame(raf);raf=0}
function enable(){on=true;btn.textContent="Narration: on";btn.setAttribute("aria-pressed","true");
 if(!au){au=new Audio(meta.file);au.preload="auto";au.addEventListener("ended",()=>{stopLoop();A.sync()});au.addEventListener("pause",()=>A.sync());au.addEventListener("play",()=>A.sync())}
 const c=Math.max(0,A.cur());lastIdx=c;seekTo(meta.starts[c]||0);
 au.play().then(startLoop).catch(()=>{});A.sync()}
function disable(){on=false;btn.textContent="Narration: off";btn.setAttribute("aria-pressed","false");N.pause();A.sync()}
btn.onclick=()=>on?disable():enable();
window.TRIPNARR=N;
fetch("narration/narration.json",{credentials:"same-origin"}).then(r=>r.ok?r.json():null).then(j=>{
 if(!j||!Array.isArray(j.starts)||j.starts.length!==A.S.length||!j.file)return;
 meta=j;btn.hidden=false}).catch(()=>{});
})();
