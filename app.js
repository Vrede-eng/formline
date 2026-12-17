'use strict';
const $=id=>document.getElementById(id);
const KEY='formline-v2';
const ALERTS=KEY+'-alerts',LAST_ALERT=KEY+'-last-alert';
const empty=()=>({height:183,goal:'Build strength',days:[1,3,5],time:'18:00',sessions:[],measurements:[]});
const goals=['Build strength','Improve consistency','Build muscle'];
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const validDate=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const validTime=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const allExercises=()=>WORKOUTS.flatMap(exercisesFor);
function valid(data){
 return !!data&&number(data.height,1,300)&&goals.includes(data.goal)&&Array.isArray(data.days)&&data.days.length<=7&&data.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)&&validTime(data.time)&&
 Array.isArray(data.measurements)&&data.measurements.every(m=>m&&validDate(m.date)&&number(m.weight,1,700)&&(m.waist===null||number(m.waist,1,400)))&&
 Array.isArray(data.sessions)&&data.sessions.every(s=>s&&validDate(s.date)&&WORKOUTS.includes(s.type)&&Array.isArray(s.sets)&&s.sets.length>0&&s.sets.every(set=>set&&exercisesFor(s.type).some(ex=>ex[0]===set.id)&&number(set.amount,1,600)&&Number.isInteger(set.amount)));
}
function readJournal(){
 const raw=localStorage.getItem(KEY);
 if(raw===null)return empty();
 const saved=JSON.parse(raw);
 if(!valid(saved))throw Error('Invalid journal');
 return saved;
}
// Earlier builds stored a different journal under 'formline-v1'. Nothing from it is
// carried over, so clear those keys once and start from a clean slate.
for(const legacy of ['formline-v1','formline-v1-alerts','formline-v1-last-alert']){
 try{localStorage.removeItem(legacy)}catch{}
}
let state=empty();
try{state=readJournal()}catch{}
let type=plannedType(state.sessions), toastTimer;
function toast(message){
  const notice=$('toast');
  (document.querySelector('dialog[open]')||document.body).append(notice);
  notice.textContent=message;
  notice.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>notice.hidden=true,3600);
}
function save(update){
 try{
  const next=typeof update==='function'?update(readJournal()):update;
  if(!next)return false;
  localStorage.setItem(KEY,JSON.stringify(next));state=next;return true;
 }catch{toast('Could not save to this browser. Your previous data is unchanged.');return false}
}
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const target = ([,,range,,,kind]) => kind==='hold'?range:range.replace(/^(\S+)/,'$1 reps');
const fmtDate = (date, year=false) => new Date(date+'T12:00:00').toLocaleDateString('en-AU', {
  month:'short', day:'numeric', year:year?'numeric':undefined
});
function showDate(){
  $('today-date').textContent=new Date().toLocaleDateString('en-AU',{weekday:'short',month:'short',day:'numeric'});
}
const lastSets=id=>state.sessions.findLast(s=>s.sets.some(row=>row.id===id))?.sets.filter(row=>row.id===id)??[];

function showCycle(){
 const now=new Date(), today=dateKey(now), first=new Date(now);
 first.setHours(12,0,0,0);first.setDate(first.getDate()-(first.getDay()+6)%6%7);
 first.setDate(first.getDate()-(first.getDay()+6)%7);
 const grid=$('cycle-grid'), signature=JSON.stringify([today,state.days,state.sessions.map(s=>[s.date,s.type])]);
 if(grid.plan===signature)return;
 grid.plan=signature;grid.replaceChildren();
 let next='ABC'.indexOf(plannedType(state.sessions));
 for(let i=0;i<14;i++){
  const d=new Date(first);d.setDate(first.getDate()+i);
  const key=dateKey(d), past=key<today, done=state.sessions.findLast(s=>s.date===key);
  if(i%7===0){
   const title=document.createElement('strong');title.textContent=(i?'Next week':'This week')+' · '+d.toLocaleDateString('en-AU',{day:'numeric',month:'short'});grid.append(title);
  }
  let choice=done?.type;
  if(!choice&&state.days.includes(d.getDay())&&!past)choice='ABC'[next++%3];
  const missed=!choice&&past&&state.days.includes(d.getDay());
  if(!choice)choice='rest';
  const btn=document.createElement('button');
  btn.type='button';btn.dataset.schedule=choice;
  const label=missed?'Missed':choice==='rest'?'Rest':(done?'✓ ':'')+choice;
  btn.textContent=(key===today?'Today':days[d.getDay()]+' '+d.getDate())+'\n'+label;
  btn.disabled=!!missed;
  btn.className=('ABC'.includes(choice)?'lift-day ':'')+(key===today?'current':'');
  grid.append(btn);
 }
}

function updateDaily(){
  showCycle();
  const daily=trainingDay(state);
  $('day-label').textContent='Today’s session';
  $('workout-title').textContent='Workout '+type;
  $('day-description').textContent='Full body · 5 movements · No equipment';
  const doneToday=daily.status==='complete';
  $('start-session').textContent=doneToday?'Log another workout':'Start workout '+type;
  for(const variant of ['A','B','C'])$('select-'+variant.toLowerCase()).setAttribute('aria-pressed',String(type===variant));
  $('next').textContent=doneToday?'Next: Workout '+plannedType(state.sessions):'';
  const totalSets=exercisesFor(type).length*2;
  $('count').textContent=doneToday?daily.finished.sets.length:0;
  $('count').nextElementSibling.textContent=' / '+totalSets+' sets';
  const rail=$('rail');
  if(rail.children.length!==totalSets){rail.replaceChildren();for(let i=0;i<totalSets;i++)rail.append(document.createElement('i'))}
  const filled=doneToday?daily.finished.sets.length:0;
  [...rail.children].forEach((part,i)=>part.classList.toggle('filled',i<filled));
  rail.setAttribute('aria-valuemax',String(totalSets));
  rail.setAttribute('aria-valuenow',String(filled));
}

// Size a canvas to the shape of its figure, so a squat is tall and a plank is
// wide instead of both being crammed into one landscape box.
function shapeCanvas(ex){
  const pts=[];
  for(const phase of [0,.25,.5,.75,1]){
    const s=poseAt(ex,phase);
    pts.push(...s.pts,...s.support.flat());
  }
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
  const aspect=Math.min(1.9,Math.max(.55,w/h));
  const width=1000;
  return {width,height:Math.round(width/aspect)};
}

// Static preview cards on the Today screen
function renderPreview(){
  $('exercises').innerHTML=exercisesFor(type).map(ex=>{
    const [id,name,,,alt,,kind]=ex;
    return '<article class="lift"><button type="button" data-ex="'+id+'" aria-label="Show form for '+name+'">'+
      '<canvas aria-hidden="true" width="192" height="192"></canvas><span>'+name+
      '<small>2 sets · '+target(ex)+'</small></span>'+icon('chevron')+'</button></article>';
  }).join('');
  $('exercises').querySelectorAll('article').forEach((article,index)=>{
    const ex=exercisesFor(type)[index];
    article.querySelector('[data-ex]').onclick=()=>openDemo(ex);
    drawMovement(article.querySelector('canvas'),ex,.89,true);
  });
}

/* ---------- Guided card player ---------- */

let cards=[], cardIndex=0, sessionSets=[], restEnd=0, restInterval=0;
const cardEls=[];

function buildCards(){
  const plan=exercisesFor(type);
  cards=[];
  plan.forEach((ex,exIndex)=>{
    for(let s=0;s<2;s++){
      cards.push({kind:'set',ex,exIndex,setIndex:s,key:ex[0],total:plan.length});
    }
  });
  STRETCHES.forEach(st=>cards.push({kind:'stretch',ex:st}));
  cards.push({kind:'done'});
}
function cardMarkup(card,index){
  if(card.kind==='done'){
    return '<div class="card done-card"><div class="card-body">'+
      '<p class="eyebrow">Session complete</p><h3>Nice work</h3>'+
      '<p class="card-cue">Save this session to keep the next workout in the cycle lined up.</p>'+
      '<button class="primary finish" id="save-session" type="button">'+icon('tick')+'Finish workout</button>'+
      '</div></div>';
  }
  if(card.kind==='stretch'){
    const [id,name,holdDue,cue,alt]=card.ex;
    const box=shapeCanvas(card.ex);
    return '<div class="card stretch-card"><div class="card-media" style="aspect-ratio:'+box.width+'/'+box.height+'">'+
      '<canvas aria-hidden="true" width="'+box.width+'" height="'+box.height+'"></canvas>'+
      '<div class="card-timer" hidden><strong>30</strong><span>sec</span></div>'+
      '</div><div class="card-body"><p class="eyebrow">Stretch · '+holdDue+'</p><h3>'+name+'</h3>'+
      '<p class="card-cue">'+cue+'</p>'+
      '<div class="card-actions"><button type="button" class="stretch-start">'+icon('play')+'Start 30s hold</button>'+
      '<button type="button" class="link" data-stretch-ex="'+id+'">Form guide</button></div></div></div>';
  }
  const [id,name,,cue,,kind]=card.ex;
  const prev=lastSets(id)[card.setIndex];
  const prevText=prev?prev.amount+(kind==='hold'?' sec':' reps'):'First time';
  const field=kind==='hold'?'seconds':'reps';
  const box=shapeCanvas(card.ex);
  return '<div class="card set-card"><div class="card-media" style="aspect-ratio:'+box.width+'/'+box.height+'">'+
    '<canvas aria-hidden="true" width="'+box.width+'" height="'+box.height+'"></canvas></div>'+
    '<div class="card-body"><p class="eyebrow">'+(card.exIndex+1)+' of '+card.total+' · Set '+(card.setIndex+1)+' of 2</p>'+
    '<h3 id="card-title-'+index+'">'+name+'</h3>'+
    '<p class="card-cue">'+cue+'</p>'+
    '<label class="card-field">'+field.charAt(0).toUpperCase()+field.slice(1)+
    '<input type="number" min="1" max="600" step="1" inputmode="numeric" name="amount" placeholder="'+card.ex[2].split(' ')[0]+'" value="'+(prev?prev.amount:'')+'"></label>'+
    '<div class="card-meta"><span>Last time: '+prevText+'</span><span>Target: '+target(card.ex)+'</span></div>'+
    '<button type="button" class="primary card-tick">'+icon('tick')+'Set complete</button>'+
    '</div></div>';
}
function openPlayer(){
  buildCards();cardIndex=0;sessionSets=[];
  cardEls.length=0;
  const track=$('player-cards');
  track.replaceChildren();
  cards.forEach((card,i)=>{
    const section=document.createElement('section');
    section.className='card-wrap';
    section.innerHTML=cardMarkup(card,i);
    track.append(section);
    cardEls.push(section);
    section.querySelectorAll('canvas').forEach(cv=>drawMovement(cv,card.ex,.5,false));
    if(card.kind==='set'){
      section.querySelector('.card-tick').onclick=()=>completeSet(section,card);
    }
    if(card.kind==='stretch'){
      const t=section.querySelector('.stretch-start');
      t.onclick=()=>startStretch(section);
      section.querySelector('[data-stretch-ex]').onclick=()=>openDemo(card.ex);
    }
    if(card.kind==='done'){
      section.querySelector('#save-session').onclick=finishSession;
    }
  });
  $('player').hidden=false;
  document.body.classList.add('playing');
  goCard(0,false);
}
function closePlayer(){
  $('player').hidden=true;
  document.body.classList.remove('playing');
  stopRestTimer();
  clearStretch();
}
function goCard(index,animate=true){
  stopRestTimer();
  clearStretch();
  cardIndex=Math.max(0,Math.min(cards.length-1,index));
  const track=$('player-cards');
  track.style.transition=animate?'transform .28s cubic-bezier(.32,.72,0,1)':'none';
  track.style.transform='translateX('+(-cardIndex*100)+'%)';
  const total=cards.length;
  $('player-step').textContent=(cardIndex+1)+' / '+total;
  $('card-prev').disabled=cardIndex===0;
  const next=$('card-next');
  next.hidden=cards[cardIndex].kind==='done';
  next.innerHTML=cardIndex===total-2?'Finish<svg><use href="#chevron"/></svg>':'Next<svg><use href="#chevron"/></svg>';
  const dots=$('player-dots');
  if(dots.children.length!==total){
    dots.replaceChildren();
    for(let i=0;i<total;i++)dots.append(document.createElement('i'));
  }
  [...dots.children].forEach((d,i)=>d.classList.toggle('on',i===cardIndex));
  const current=cardEls[cardIndex];
  const field=current?.querySelector('input[name=amount]');
  if(field&&window.innerWidth>860)setTimeout(()=>field.focus(),120);
}
function completeSet(section,card){
  const input=section.querySelector('input[name=amount]');
  const amount=input.value.trim();
  if(!amount||Number(amount)<1){input.focus();toast('Enter your '+(card.ex[5]==='hold'?'seconds':'reps')+' first.');return}
  sessionSets.push({id:card.key,amount:Number(amount)});
  section.querySelector('.card').classList.add('was-logged');
  $('count').textContent=sessionSets.length;
  const rail=$('rail');
  [...rail.children].forEach((part,i)=>part.classList.toggle('filled',i<sessionSets.length));
  const atEnd=cardIndex>=cards.length-2;
  goCard(cardIndex+1);
  if(!atEnd)startRestTimer(60);
}
function finishSession(){
  if(!sessionSets.length){toast('Log at least one set first.');closePlayer();return}
  if(save(current=>({...current,sessions:[...current.sessions,{type,date:dateKey(),sets:sessionSets}]}))){
    const n=sessionSets.length;
    toast('Workout '+type+' saved · '+n+(n===1?' set':' sets'));
    type=plannedType(state.sessions);
    renderPreview();updateDaily();
  }
  closePlayer();
}

/* ---------- Rest timer ---------- */
function startRestTimer(seconds){
  restEnd=Date.now()+seconds*1000;
  $('rest-hint').textContent='Breathe. Relax your shoulders.';
  showRestClock();
  $('rest-timer').hidden=false;
  clearInterval(restInterval);
  restInterval=setInterval(showRestClock,200);
}
function showRestClock(){
  const left=Math.ceil((restEnd-Date.now())/1000);
  if(left<=0){stopRestTimer();return}
  $('rest-clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
}
function stopRestTimer(){
  clearInterval(restInterval);restInterval=0;
  const el=$('rest-timer');
  if(el)el.hidden=true;
  const bar=$('rest-bar');
  if(bar){bar.hidden=true;$('rest').querySelector('span').textContent='Rest 1:00'}
}
$('rest-add').onclick=()=>{restEnd+=15000;showRestClock()};
$('rest-skip').onclick=()=>stopRestTimer();

/* ---------- Stretch hold timer ---------- */
let stretchInterval=0, stretchEnd=0;
function startStretch(section){
  const box=section.querySelector('.card-timer');
  const out=box.querySelector('strong');
  stretchEnd=Date.now()+30000;
  box.hidden=false;
  clearInterval(stretchInterval);
  const tick=()=>{
    const left=Math.ceil((stretchEnd-Date.now())/1000);
    if(left<=0){clearInterval(stretchInterval);box.hidden=true;toast('Hold complete. Swap sides and repeat.');return}
    out.textContent=left;
  };
  tick();
  stretchInterval=setInterval(tick,200);
}
function clearStretch(){
  clearInterval(stretchInterval);stretchInterval=0;
  document.querySelectorAll('.card-timer').forEach(box=>box.hidden=true);
}

/* ---------- Player controls ---------- */
$('open-player').onclick=openPlayer;
$('start-session').onclick=openPlayer;
$('player-close').onclick=closePlayer;
$('card-next').onclick=()=>goCard(cardIndex+1);
$('card-prev').onclick=()=>goCard(cardIndex-1);
$('player-rest').onclick=()=>{if($('rest-timer').hidden)startRestTimer(60);else stopRestTimer()};
document.addEventListener('keydown',event=>{
  if($('player').hidden)return;
  if(event.key==='ArrowRight'){goCard(cardIndex+1)}
  if(event.key==='ArrowLeft'){goCard(cardIndex-1)}
  if(event.key==='Escape'){closePlayer()}
});
// Swipe
let touchX=0,touchY=0,tracking=false;
$('player-track').addEventListener('touchstart',event=>{
  if(event.touches.length!==1)return;
  touchX=event.touches[0].clientX;touchY=event.touches[0].clientY;tracking=true;
},{passive:true});
$('player-track').addEventListener('touchend',event=>{
  if(!tracking)return;tracking=false;
  const dx=event.changedTouches[0].clientX-touchX;
  const dy=event.changedTouches[0].clientY-touchY;
  if(Math.abs(dx)<45||Math.abs(dx)<Math.abs(dy))return;
  goCard(dx<0?cardIndex+1:cardIndex-1);
},{passive:true});

function select(variant){
  if(type===variant)return;
  type=variant;
  renderPreview();updateDaily();
}
$('select-a').onclick=()=>select('A');
$('select-b').onclick=()=>select('B');
$('select-c').onclick=()=>select('C');
$('cycle-grid').onclick=event=>{
  const button=event.target.closest('[data-schedule]');
  if(!button||button.disabled)return;
  const choice=button.dataset.schedule;
  if(['A','B','C'].includes(choice)){select(choice);$('session-panel').scrollIntoView({block:'start'})}
  else toast('Rest day. An easy walk is enough.');
};

/* ---------- Route ---------- */
function route(){
  const known=['today','progress','settings'];
  const tab=known.includes(location.hash.slice(1))?location.hash.slice(1):'today';
  for(const id of known)$(id).hidden=id!==tab;
  document.querySelectorAll('[data-tab]').forEach(b=>{
    if(b.dataset.tab===tab)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  if(tab==='progress')progress();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
$('show-plan').onclick=()=>$('plan').showModal();

/* ---------- Demo dialog ---------- */
let exercise,frame,paused,elapsed;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function openDemo(item){
  exercise=item;paused=reduced.matches||!item[7];elapsed=0;
  $('demo-name').textContent=item[1];
  $('demo-target').textContent=item[2]||'';
  $('cue').textContent=item[3];
  $('alternative').textContent=item[4];
  $('animate').hidden=!item[7];
  $('animate').textContent=paused?'Play animation':'Pause animation';
  $('demo').showModal();
  drawPose();
}
$('animate').onclick=()=>{
  paused=!paused;
  $('animate').textContent=paused?'Play animation':'Pause animation';
  if(paused)cancelAnimationFrame(frame);
  else drawPose();
};
$('demo').addEventListener('close',()=>cancelAnimationFrame(frame));
function drawPose(time=performance.now()){
  if(!$('demo').open)return;
  drawMovement($('pose'),exercise,(1-Math.cos(elapsed/510))/2);
  if(!paused)frame=requestAnimationFrame(next=>{elapsed+=Math.max(0,Math.min(next-time,80));drawPose(next)});
}

/* ---------- Progress ---------- */
$('add-measure').onclick=()=>{
  $('measure').elements.date.value=dateKey();
  $('measurement').showModal();
};
$('measure').elements.date.value=dateKey();
$('measure').onsubmit=event=>{
 event.preventDefault();const data=new FormData(event.target);const date=data.get('date');if(!validDate(date)||date>dateKey()){toast('Enter today or a past date.');return}
 const logged=save(current=>{
  const previous=current.measurements.find(m=>m.date===date);
  if(previous&&!confirm('Update your measurements for '+date+'? Blank waist keeps the previous value.'))return;
  const measurements=current.measurements.filter(m=>m.date!==date);
  measurements.push({date,weight:Number(data.get('weight')),waist:data.get('waist')?Number(data.get('waist')):(previous?.waist??null)});
  return {...current,measurements};
 });
 if(logged){$('measurement').close();$('metric').value='weight';event.target.reset();event.target.elements.date.value=dateKey();progress();toast('Measurement saved.')}
};
$('metric').onchange=progress;
for(const [id,name] of allExercises())$('strength').append(new Option(name,id));
function progress(){
  const sessions=state.sessions;
  const totalSets=sessions.reduce((n,s)=>n+s.sets.length,0);
  $('totals').innerHTML='<div><b>'+sessions.length+'</b>Workouts</div><div><b>'+totalSets+'</b>Sets logged</div><div><b>'+state.measurements.length+'</b>Body logs</div>';
  $('history').replaceChildren(...sessions.slice().reverse().map(s=>{
    const item=document.createElement('details');
    const summary=document.createElement('summary');
    summary.innerHTML='<b>Workout '+s.type+'</b><span>'+fmtDate(s.date,true)+' · '+s.sets.length+(s.sets.length===1?' set':' sets')+'</span>'+icon('chevron');
    item.append(summary);
    for(const ex of exercisesFor(s.type)){
      const sets=s.sets.filter(x=>x.id===ex[0]);
      if(!sets.length)continue;
      const p=document.createElement('p');
      p.innerHTML='<strong>'+ex[1]+'</strong>';
      p.append(sets.map(x=>x.amount+(ex[5]==='hold'?' sec':' reps')).join(', '));
      item.append(p);
    }
    return item;
  }));
  if(!sessions.length)$('history').innerHTML='<p>Your first saved workout will appear here.</p>';
  drawTrend();
}
function drawTrend(){
  const key=$('metric').value;
  const lift=allExercises().find(ex=>ex[0]===key);
  let data,unit,caption;
  if(lift){
    const groups=state.sessions.map(s=>({date:s.date,sets:s.sets.filter(x=>x.id===key)})).filter(g=>g.sets.length);
    unit=lift[5]==='hold'?'sec':'reps';
    caption=unit==='sec'?'Longest hold':'Most reps';
    data=groups.map(g=>({date:g.date,value:Math.max(...g.sets.map(x=>x.amount))}));
  }else{
    unit=key==='weight'?'kg':'cm';
    caption=key==='weight'?'Weight':'Waist';
    data=state.measurements.filter(m=>m[key]!==null).map(m=>({date:m.date,value:m[key]}));
  }
  data.sort((a,b)=>a.date.localeCompare(b.date));
  const canvas=$('trend');
  canvas.hidden=!data.length;
  $('measurements').replaceChildren(...data.slice(-5).reverse().map(m=>{
    const li=document.createElement('li');
    li.innerHTML='<span>'+fmtDate(m.date,true)+'</span><b>'+m.value+' '+unit+'</b>';
    return li;
  }));
  if(!data.length){
    $('trend-summary').textContent=lift?'Log this exercise to see your best set per workout.':'Add a '+caption.toLowerCase()+' measurement to see your trend.';
    return;
  }
  const latest=data.at(-1).value;
  const delta=Number((latest-data[0].value).toFixed(2));
  $('trend-summary').innerHTML='<strong>'+latest+' '+unit+'</strong>'+caption+
    (data.length>1?' · '+(delta>0?'+':'')+delta+' '+unit+' since '+fmtDate(data[0].date,true):' · First entry');
  canvas.setAttribute('aria-label',caption+' in '+unit+' from '+fmtDate(data[0].date,true)+' to '+fmtDate(data.at(-1).date,true)+'. Latest '+latest+' '+unit);
  const w=canvas.clientWidth,h=190,dpr=window.devicePixelRatio||1;
  canvas.width=w*dpr;canvas.height=h*dpr;
  const ctx=canvas.getContext('2d');
  ctx.scale(dpr,dpr);
  ctx.font='11px Inter, system-ui';
  ctx.fillStyle='#61708a';
  const values=data.map(m=>m.value);
  const low=Math.max(0,Math.min(...values)-.5),high=Math.max(...values)+.5;
  const times=data.map(m=>Date.parse(m.date)),span=times.at(-1)-times[0];
  const left=43,right=w-10;
  for(let i=0;i<3;i++){
    const y=15+i*67;
    ctx.strokeStyle='#e4e9f1';
    ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
    ctx.fillText((high-(high-low)*i/2).toFixed(1),0,y+4);
  }
  const pts=data.map((m,i)=>{
    const pos=span?(times[i]-times[0])/span:data.length>1?i/(data.length-1):.5;
    return [left+(right-left)*pos,149-134*(m.value-low)/(high-low)];
  });
  ctx.textAlign=span?'left':'center';
  ctx.fillText(fmtDate(data[0].date),span?left:(left+right)/2,175);
  if(span){
    ctx.textAlign='right';
    ctx.fillText(fmtDate(data.at(-1).date),right,175);
  }
  ctx.strokeStyle='#2356e8';ctx.lineWidth=2.5;ctx.lineJoin='round';
  ctx.beginPath();
  pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke();
  const gradient=ctx.createLinearGradient(0,0,0,150);
  gradient.addColorStop(0,'#2356e82b');gradient.addColorStop(1,'#2356e800');
  if(pts.length>1){
    ctx.lineTo(right,149);ctx.lineTo(left,149);ctx.fillStyle=gradient;ctx.fill();
  }
  for(const [x,y] of pts){
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
}
window.addEventListener('resize',()=>{if(!$('progress').hidden)drawTrend()});

/* ---------- Settings ---------- */
function settings(){
 $('profile').elements.height.value=state.height;$('profile').elements.goal.value=state.goal;
 $('reminders').elements.time.value=state.time;
 $('days').innerHTML=days.map((day,i)=>'<label><input type="checkbox" name="day" value="'+i+'" '+(state.days.includes(i)?'checked':'')+'>'+day+'</label>').join('');
 alertStatus();
}
function alertsEnabled(){
 try{return 'Notification'in window&&Notification.permission==='granted'&&localStorage.getItem(ALERTS)==='on'}catch{return false}
}
function alertStatus(){
 const on=alertsEnabled();
 $('enable').textContent=on?'Disable app alerts':'Enable app alerts';
 $('notification-status').textContent=on?'App alerts are on.':('Notification'in window&&Notification.permission==='denied'?'App alerts are blocked in your browser.':'App alerts are off.');
}
$('profile').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target);if(save(current=>({...current,height:Number(data.get('height')),goal:data.get('goal')})))toast('Profile saved.')};
function schedule(){
 const data=new FormData($('reminders'));
 return {days:data.getAll('day').map(Number),time:data.get('time')};
}
$('reminders').onsubmit=e=>{e.preventDefault();if(save(current=>({...current,...schedule()}))){updateDaily();toast('Schedule saved.');alertWhenDue()}};
function download(data,type,name){
 const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
$('calendar').onclick=()=>{
 if(!$('reminders').reportValidity())return;
 const {days,time}=schedule();
 if(!days.length){toast('Choose at least one training day.');return}
 download(calendarText(days,time),'text/calendar;charset=utf-8','formline-workouts.ics');
};
$('backup').onclick=()=>{
 try{download(JSON.stringify(readJournal(),null,2),'application/json','formline-backup.json')}
 catch{toast('Could not read the saved journal.')}
};
$('restore').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>5000000)throw Error();const incoming=JSON.parse(await file.text());if(!valid(incoming))throw Error();if(confirm('Replace this browser’s journal with this backup?')&&save(incoming)){type=plannedType(state.sessions);renderPreview();settings();route();toast('Backup restored.')}}catch{toast('This file is not a valid Formline backup.')}};
$('enable').onclick=async()=>{
 try{
  if(alertsEnabled()){localStorage.removeItem(ALERTS);toast('App alerts disabled.');return}
  if(!('Notification'in window)||!isSecureContext)throw Error();
  if(await Notification.requestPermission()!=='granted'){toast('Permission was not granted. Calendar reminders are available.');return}
  localStorage.setItem(ALERTS,'on');toast('App alerts enabled for your saved schedule.');alertWhenDue();
 }catch{toast('App alerts are unavailable on this device. Use the calendar export.')}
 finally{alertStatus()}
};
async function alertWhenDue(){
 if(!alertsEnabled())return;
 const now=new Date(),today=dateKey(now);
 try{
  const current=readJournal();
  if(trainingDay(current,now).status==='complete'||!alertDue(current,now,localStorage.getItem(LAST_ALERT)))return;
  localStorage.setItem(LAST_ALERT,today+'T'+current.time);
 }catch{return}
 const title='Time for Formline',options={body:'Open your next strength session and log the sets you finish.',tag:'formline-workout-'+today,icon:'icon.svg'};
 try{const registration=await navigator.serviceWorker?.getRegistration();if(registration)await registration.showNotification(title,options);else new Notification(title,options)}catch{toast(options.body)}
}

renderPreview();settings();route();updateDaily();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js?v=8',{updateViaCache:'none'}).catch(()=>{});
setInterval(()=>{showDate();updateDaily();alertWhenDue()},30000);window.addEventListener('focus',()=>{alertStatus();alertWhenDue()});alertWhenDue();
