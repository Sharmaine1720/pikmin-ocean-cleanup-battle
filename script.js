"use strict";
const $ = selector => document.querySelector(selector);
const stage = $("#stage"), nav = $("nav"), dialog = $("dialog");
const teams = ["red","blue"];
const bins = ["plastic","paper","metal","glass"];
const trash = ["plastic_water_bottle","shampoo_bottle","newspaper","cardboard_box",
  "soda_can","tuna_can","glass_juice_bottle","jam_jar"];
const creatures = ["starfish","jellyfish","clownfish"];
const milestones = [2,5,8];
const assets = {};
const paths = {
  backgrounds:["homepage","underwater_background","victory_background"],
  pikmin:teams.map(t=>t+"_pikmin"), sea_creatures:creatures,
  "assets/bins":bins.map(b=>b+"_bin"), "assets/trash":trash
};

// Flood from the perimeter only. Interior whites and dark features stay opaque.
function cutout(image, dark) {
  const canvas = document.createElement("canvas");
  const w = canvas.width = 960, h = canvas.height = Math.round(w*image.height/image.width);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image,0,0,w,h);
  const pixels = ctx.getImageData(0,0,w,h), d = pixels.data;
  const queue = new Int32Array(w*h);
  let tail = 0;
  function visit(p) {
    const i = p*4;
    if (!d[i+3]) return;
    const diff = dark ? Math.max(d[i],d[i+1],d[i+2]) : 255-Math.min(d[i],d[i+1],d[i+2]);
    if (diff < (dark ? 45 : 30)) {
      d[i+3] = 0;
      queue[tail++] = p;
    }
  }
  for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x)}
  for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
  for(let j=0;j<tail;j++){
    const p=queue[j];
    if(p%w) visit(p-1);
    if(p%w<w-1) visit(p+1);
    if(p>=w) visit(p-w);
    if(p<w*(h-1)) visit(p+w);
  }
  // Exclude isolated JPEG specks from the crop.
  const rows=new Uint16Array(h), cols=new Uint16Array(w);
  for(let p=0;p<w*h;p++) if(d[p*4+3]){rows[Math.floor(p/w)]++;cols[p%w]++}
  const solid=n=>n>4;
  const x=cols.findIndex(solid), y=rows.findIndex(solid);
  const crop=document.createElement("canvas");
  crop.width=cols.findLastIndex(solid)-x+1;
  crop.height=rows.findLastIndex(solid)-y+1;
  ctx.putImageData(pixels,0,0);
  crop.getContext("2d").drawImage(canvas,-x,-y);
  return crop.toDataURL("image/webp",.95);
}

async function preload(){
  let loaded=0;
  const failures=[];
  for(const [folder,names] of Object.entries(paths)){
    for(const name of names){
      const path="assets/"+folder+"/"+name+".jpg";
      try{
        const image=new Image();
        image.src=path;
        await image.decode();
        if(folder!=="backgrounds"){
          image.src=cutout(image,folder==="pikmin");
          await image.decode();
        }
        assets[name]=image;
        stage.textContent="Loading ocean… "+(++loaded)+"/20";
      }catch{failures.push(path)}
    }
  }
  if(failures.length){stage.textContent="Could not load: "+failures.join(", ");return}
  stage.style.setProperty("--sea","url("+assets.underwater_background.src+")");
  stage.style.setProperty("--victory","url("+assets.victory_background.src+")");
  home();
}

let audio, enabled=true;
function play(...notes){
  if(!enabled || !window.AudioContext) return;
  audio ??= new AudioContext();
  if(audio.state==="suspended") audio.resume();
  notes.forEach((hz,i)=>{
    const t=audio.currentTime+i*.095;
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.frequency.value=hz;
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.07,t+.015);
    gain.gain.exponentialRampToValueAtTime(.001,t+.23);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);osc.stop(t+.24);
  });
}

const icons={
  test:"M7 13V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-4a2 2 0 0 1 4 0v5-2a2 2 0 0 1 4 0v5q0 7-7 7h-4q-3 0-5-3l-5-6q-1-4 5 0",
  full:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  sound:"M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q6 7 0 14",
  home:"M2 11L12 2l10 9M5 9v12h14V9",
  restart:"M3 4v6h6M3 10a9 9 0 1 1 2 8",
  finish:"M5 22V3q4-3 8 0t8 0v10q-4 3-8 0t-8 0"
};
function label(id,text){
  $("#"+id).innerHTML='<svg viewBox="0 0 25 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'+text;
}
for(const id in icons) label(id,$("#"+id).textContent);
$("#sound").onclick=()=>{
  enabled=!enabled;
  if(!enabled) audio?.suspend();
  label("sound",enabled?"Sound On":"Sound Off");
  play(600,900);
};
$("#full").hidden=!document.fullscreenEnabled;
$("#full").onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{label("full","Use F11")}
};
document.onfullscreenchange=()=>label("full",document.fullscreenElement?"Exit Full Screen":"Full Screen");

let screenMode, players=[], frame, zero, countdown;
const pointers=new Map();
function reset(mode){
  cancelAnimationFrame(frame);
  if(dialog.open) dialog.close();
  pointers.clear();
  players=[];
  screenMode=mode;
  stage.replaceChildren();
  stage.className=mode;
  nav.hidden=false;
  $("#test").hidden=mode!=="home";
  $("#home").hidden=mode==="home"||mode==="results";
  $("#restart").hidden=$("#finish").hidden=mode!=="game";
}
function element(parent,cls,tag="div",text=""){
  const e=document.createElement(tag);
  e.className=cls;e.textContent=text;parent.append(e);
  return e;
}
function sprite(parent,name,cls=""){
  const img=assets[name].cloneNode();
  img.alt="";img.className=cls;
  parent.append(img);
  return img;
}
function position(e,x,y){
  e.style.left=x+"%";e.style.top=y+"%";
}
function home(){
  reset("home");
  const poster=element(stage,"poster");
  poster.style.backgroundImage="url("+assets.homepage.src+")";
  const start=element(poster,"","button");
  start.id="start";start.setAttribute("aria-label","Start");
  start.onclick=startRound;
}
function confirmAction(action,text){
  if(screenMode!=="game") return action();
  dialog.querySelector("p").textContent=text;
  dialog.returnValue="";
  dialog.onclose=()=>{if(dialog.returnValue==="yes" && screenMode==="game") action()};
  dialog.showModal();
}
$("#home").onclick=()=>confirmAction(home,"Leave this round?");
$("#restart").onclick=()=>confirmAction(startRound,"Restart this round?");
$("#finish").onclick=()=>confirmAction(results,"Finish and show results?");
$("#test").onclick=()=>{
  reset("test");
  players=teams.map(team=>({team,area:element(stage,team+" pad","section"),taps:0}));
  element(stage,"info").innerHTML="Touch both sides at the same time.<div></div><small>Multi-touch depends on your board, operating system, drivers and browser.</small>";
  updateTest();
};
function updateTest(){
  const active=players.map(p=>{
    const ids=[...pointers].filter(([,v])=>v.player===p);
    const touches=ids.filter(([,v])=>v.type==="touch");
    p.area.classList.toggle("active",!!ids.length);
    p.area.innerHTML=p.team.toUpperCase()+" • "+(ids.length?"ACTIVE":"Ready")+"<br>Touches: "+touches.length+
      "<br>Pointer IDs: "+(ids.map(([id])=>id).join(", ")||"—")+"<br>Total taps: "+p.taps;
    return touches.length;
  });
  $(".info div").textContent=active.every(Boolean)?"MULTI-TOUCH DETECTED!":"Waiting for a second touch...";
}
stage.oncontextmenu=e=>e.preventDefault();
stage.onpointerdown=e=>{
  const player=players.find(p=>p.area===e.target.closest("section"));
  if(!player || pointers.has(e.pointerId) || e.button!==0) return;
  e.preventDefault();
  pointers.set(e.pointerId,{player,type:e.pointerType});
  if(screenMode==="test"){player.taps++;updateTest();return}
  const target=e.target.closest("button");
  if(target && performance.now()>=zero) act(player,target);
};
function release(e){
  if(pointers.delete(e.pointerId) && screenMode==="test") updateTest();
}
window.addEventListener("pointerup",release);
window.addEventListener("pointercancel",release);
window.addEventListener("blur",()=>{pointers.clear();if(screenMode==="test")updateTest()});

function bubbles(parent,n){
  for(let j=0;j<n;j++){
    const b=element(parent,"","i");
    b.style.left=Math.random()*99+"%";
    b.style.width=.2+Math.random()*1.15+"vw";
    b.style.animationDuration=3+Math.random()*7+"s";
    b.style.animationDelay=-Math.random()*10+"s";
  }
}
function flash(parent,x,y){
  const star=element(parent,"flare","div","✦ ⋆ ✦");
  position(star,x,y);
  const a=star.animate([{transform:"scale(.35)"},{transform:"translateY(-6vh)",opacity:0}],{duration:800});
  a.onfinish=()=>star.remove();
}
function target(area,cls,name,x,y){
  const el=element(area,cls,"button");
  el.setAttribute("aria-label",name.replaceAll("_"," "));
  position(el,x,y);sprite(el,name);
  return {el,x,y,name};
}
function createPlayer(team,order){
  const area=element(stage,team,"section");
  bubbles(area,16);
  const header=element(area,"","header");
  const score=element(header,"","strong",team.toUpperCase()+" TEAM: 0/8");
  const icons=element(header,"","span");
  const animals=creatures.map((name,i)=>{
    const img=sprite(area,name,"animal");
    position(img,[14,9,84][i],[70,18,17][i]);
    return {img,icon:sprite(icons,name)};
  });
  const items=order.map((name,i)=>{
    const x=13+24*(i%4),y=(i<4?33:54)+(i%2?2:-2);
    return {...target(area,"trash",name,x,y),category:bins[Math.floor(trash.indexOf(name)/2)]};
  });
  const boxes=bins.map((name,i)=>target(area,"bin",name+"_bin",12.5+25*i,88));
  const crew=element(area,"crew");
  for(let i=0;i<3;i++) sprite(crew,team+"_pikmin");
  position(crew,50,70);
  return {team,area,score,animals,items,boxes,crew,x:50,y:70,state:"IDLE",count:0,rescued:0,
    time:null,message:element(area,"message","div","Tap the trash!"),notice:element(area,"notice")};
}
let clock, cue;
function startRound(){
  reset("game");
  const order=trash.slice();
  for(let i=7;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  players=teams.map(team=>createPlayer(team,order));
  clock=element(stage,"clock","div","00:00");
  cue=element(stage,"count");
  play(440,660);
  countdown=performance.now();
  zero=Infinity;
  frame=requestAnimationFrame(tick);
}
function format(ms,precise=false){
  const pad=n=>String(Math.floor(n)).padStart(2,"0");
  return pad(ms/60000)+":"+pad(ms/1000%60)+(precise?"."+pad(ms/10%100):"");
}
function phase(p,state,ms,now=performance.now()){
  p.state=state;p.since=now;p.duration=ms;
}
function swim(p,x,y,state){
  const dx=x-p.x,dy=y-p.y;
  p.route={x,y,dx,dy};
  p.crew.style.setProperty("--face",(dx<0?-1:1)*(p.team==="red"?1:-1));
  p.crew.style.setProperty("--tilt",Math.sign(dy)*18+"deg");
  phase(p,state,400+Math.min(500,Math.hypot(dx,dy)*6));
  p.trail=0;
}
function act(p,button){
  if(p.state==="IDLE"){
    const item=p.items.find(t=>t.el===button);
    if(!item || item.el.hidden) return;
    p.item=item;
    item.el.classList.add("selected");
    p.message.textContent="Pick it up!";
    play(740);
    swim(p,item.x,item.y+8,"SWIMMING_TO_TRASH");
  }else if(p.state==="HOLDING_TRASH"){
    const box=p.boxes.find(b=>b.el===button);
    if(!box) return;
    p.box=box;
    if(box.name!==p.item.category+"_bin"){
      phase(p,"WRONG_BIN_FEEDBACK",350);
      box.el.classList.add("bad");
      p.crew.animate([{transform:"rotate(-9deg)"},{transform:"rotate(9deg)"},{transform:"none"}],{duration:170,iterations:2});
      p.message.textContent="Try again!";
      play(310,230);
    }else{
      box.el.classList.add("good");
      p.message.textContent="Correct!";
      play(660,830,990);
      swim(p,box.x,71,"SWIMMING_TO_BIN");
    }
  }
}
function deposit(p,now){
  p.cargo.remove();p.cargo=null;
  p.box.el.classList.remove("good");
  flash(p.area,p.box.x,81);
  p.items.splice(p.items.indexOf(p.item),1);
  p.item=null;
  play(520,1040);
  p.count++;
  p.score.textContent=p.team.toUpperCase()+" TEAM: "+p.count+"/8";
  const i=milestones.indexOf(p.count);
  if(i>=0){
    p.rescued++;
    const {img,icon}=p.animals[i];
    img.classList.add("saved");icon.classList.add("saved");
    flash(p.area,parseFloat(img.style.left),parseFloat(img.style.top));
    p.notice.textContent=creatures[i][0].toUpperCase()+creatures[i].slice(1)+" rescued!";
    p.until=now+1200;
    play(523,659,784,1046);
  }
  if(p.count===8){
    p.state="FINISHED";p.time=now-zero;
    p.crew.classList.add("won");
    p.message.textContent=players.every(other=>other===p||other.time===null)?"Winner!":"Mission complete!";
    play(392,523,659,784,1046,1318);
  }else{
    p.state="IDLE";p.message.textContent="Tap the trash!";
  }
}
function advance(p,now){
  if(now>=p.until){p.notice.textContent="";p.until=undefined}
  const t=Math.min(1,Math.max(0,(now-p.since)/p.duration));
  switch(p.state){
    case "SWIMMING_TO_TRASH":
    case "SWIMMING_TO_BIN":{
      const {x,y,dx,dy}=p.route;
      const rest=1-t*t*(3-2*t);
      p.x=x-dx*rest;
      p.y=y-dy*rest-2*Math.sin(t*Math.PI);
      position(p.crew,p.x,p.y);
      if(p.cargo) position(p.cargo,p.x,p.y-10);
      if(now>p.trail){
        const b=element(p.area,"","i");
        position(b,p.x-Math.sign(dx)*7,p.y);
        b.style.cssText+=";bottom:auto;width:.8vw;animation:none";
        const a=b.animate([{}, {transform:"translateY(-9vh)",opacity:0}],600);
        a.onfinish=()=>b.remove();
        p.trail=now+100;
      }
      if(t<1) break;
      p.crew.style.setProperty("--tilt","0deg");
      if(!p.cargo){
        p.item.el.hidden=true;
        p.cargo=element(p.area,"cargo");
        sprite(p.cargo,p.item.name);
        position(p.cargo,x,y-8);
        play(880,1180);
        phase(p,"PICKING_UP_TRASH",230,now);
      }else phase(p,"DEPOSITING_TRASH",300,now);
      break;
    }
    case "PICKING_UP_TRASH":
    case "WRONG_BIN_FEEDBACK":
      if(p.state==="PICKING_UP_TRASH") position(p.cargo,p.x,p.y-8-2*t);
      if(t===1){
        p.box?.el.classList.remove("bad");
        p.state="HOLDING_TRASH";
        p.message.textContent="Choose the correct bin!";
      }
      break;
    case "DEPOSITING_TRASH":
      position(p.cargo,p.x,p.y-10+21*t*t);
      p.cargo.style.scale=1-t;
      if(t===1) deposit(p,now);
  }
}
function tick(now){
  if(zero===Infinity){
    const n=Math.min(3,3-Math.floor((now-countdown)/1000));
    const value=n>0?String(n):"GO!";
    if(cue.textContent!==value){
      cue.textContent=value;
      if(n>0) play(440);
      else {zero=now;play(660,990,1320)}
    }
  }
  if(now>=zero){
    if(now-zero>550 && cue.isConnected) cue.remove();
    const time=format(now-zero);
    if(clock.textContent!==time) clock.textContent=time;
    players.forEach(p=>advance(p,now));
    if(players.every(p=>p.time!==null)){results();return}
  }
  frame=requestAnimationFrame(tick);
}
function outcome([red,blue]){
  if(red.time!==null && blue.time!==null){
    if(Math.abs(red.time-blue.time)<=50) return "IT'S A TIE!";
    return red.time<blue.time?"RED PIKMIN WINS!":"BLUE PIKMIN WINS!";
  }
  if(red.count===blue.count) return "IT'S A TIE!";
  return red.count>blue.count?"RED PIKMIN WINS!":"BLUE PIKMIN WINS!";
}
function results(){
  const scores=players;
  reset("results");
  bubbles(stage,40);
  element(stage,"","h1",outcome(scores));
  const row=element(stage,"");
  for(const p of scores){
    const card=element(row,p.team,"article");
    element(card,"","strong",p.team.toUpperCase()+" TEAM");
    card.append("Trash recycled: "+p.count+"/8",document.createElement("br"),
      "Sea creatures rescued: "+p.rescued+"/3",document.createElement("br"),
      p.time===null?"Mission unfinished":"Time: "+format(p.time,true));
  }
  const buttons=element(stage,"");
  element(buttons,"","button","PLAY AGAIN").onclick=startRound;
  element(buttons,"","button","HOME").onclick=home;
  ["red_pikmin",...creatures,"blue_pikmin"].forEach((name,i)=>{
    const img=sprite(stage,name);
    position(img,[31,6,91,94,69][i],[88,48,39,55,88][i]);
    flash(stage,parseFloat(img.style.left)+3,parseFloat(img.style.top));
  });
  play(523,659,784,1046,784,1046);
}
preload();
