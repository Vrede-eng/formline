'use strict';
const $=id=>document.getElementById(id);
const KEY='formline-v1';
const ALERTS=KEY+'-alerts',LAST_ALERT=KEY+'-last-alert';
const empty=()=>({height:183,goal:'Build strength',days:[1,3,5],time:'18:00',sessions:[],measurements:[]});
const goals=['Build strength','Improve consistency','Build muscle'];
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const validDate=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const validTime=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function valid(data){
 return !!data&&number(data.height,1,300)&&goals.includes(data.goal)&&Array.isArray(data.days)&&data.days.length<=7&&data.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)&&validTime(data.time)&&
 Array.isArray(data.measurements)&&data.measurements.every(m=>m&&validDate(m.date)&&number(m.weight,1,700)&&(m.waist===null||number(m.waist,1,400)))&&
 Array.isArray(data.sessions)&&data.sessions.every(s=>s&&validDate(s.date)&&Object.hasOwn(PLAN,s.type)&&Array.isArray(s.sets)&&s.sets.length>0&&s.sets.every(set=>set&&exercisesFor(s.type).some(ex=>ex[0]===set.id)&&number(set.amount,1,600)&&Number.isInteger(set.amount)&&number(set.kg,0,600)));
}
function readJournal(){
 const raw=localStorage.getItem(KEY);
 if(raw===null)return empty();
 const saved=JSON.parse(raw);
 if(!valid(saved))throw Error('Invalid journal');
 return saved;
}
let state=empty();
try{state=readJournal()}catch{}
let type=plannedType(state.sessions), toastTimer, activeSession=false;
function toast(message){
  const notice=$('toast');
  (document.querySelector('dialog[open]')||document.body).append(notice);
  notice.textContent=message;
  notice.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>notice.hidden=true,3600);
}
// Apply edits to the latest journal so an older tab cannot discard newer logs.
function save(update){
 try{
  const next=typeof update==='function'?update(readJournal()):update;
  if(!next)return false;
  localStorage.setItem(KEY,JSON.stringify(next));state=next;return true;
 }catch{toast('Could not save to this browser. Your previous data is unchanged.');return false}
}
const exercises = ['A','B','C','D'].flatMap(exercisesFor);
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const target = ([,,range,,,kind]) => kind==='hold'?range:range.replace(/^(\S+)/,'$1 reps');
const fmtDate = (date, year=false) => new Date(date+'T12:00:00').toLocaleDateString('en-AU', {
  month:'short', day:'numeric', year:year?'numeric':undefined
});
function showDate(){
  $('today-date').textContent=new Date().toLocaleDateString('en-AU',{weekday:'short',month:'short',day:'numeric'});
}
function showCycle(){
 const now=new Date(), today=dateKey(now), first=new Date(now);
 first.setHours(12,0,0,0);first.setDate(first.getDate()-(first.getDay()+6)%7);
 const grid=$('cycle-grid'), signature=JSON.stringify([today,state.days,state.sessions.map(s=>[s.date,s.type])]);
 if(grid.plan===signature)return;
 grid.plan=signature;grid.replaceChildren();
 let next='ABCD'.indexOf(plannedType(state.sessions));
 for(let i=0;i<14;i++){
  const d=new Date(first);d.setDate(first.getDate()+i);
  const key=dateKey(d), past=key<today,done=state.sessions.findLast(s=>s.date===key);
  if(i%7===0){
   const title=document.createElement('strong');title.textContent=(i?'Next week':'This week')+' · '+d.toLocaleDateString('en-AU',{day:'numeric',month:'short'});grid.append(title);
  }
  let choice=done?.type;
  if(!choice&&state.days.includes(d.getDay())&&!past)choice='ABCD'[next++%4];
  const missed=!choice&&past&&state.days.includes(d.getDay());
  if(!choice)choice=state.days.includes((d.getDay()+6)%7)&&d.getDay()!==6?'stretch':'rest';
  const btn=document.createElement('button');
  btn.type='button';btn.dataset.schedule=choice;
  const label=missed?'Missed':choice==='stretch'?'Stretch':choice==='rest'?'Rest':(done?'✓ ':'')+choice;
  btn.textContent=(key===today?'Today':days[d.getDay()]+' '+d.getDate())+'\n'+label;
  btn.disabled=!!missed;
  btn.className=('ABCD'.includes(choice)?'lift-day ':'')+(key===today?'current':'');
  grid.append(btn);
 }
}
function updateDaily(){
  showCycle();
  const daily=trainingDay(state);
  $('session-panel').hidden=!activeSession;
  $('start-session').hidden=activeSession;
  $('rest').hidden=!activeSession;
  $('day-label').textContent=activeSession?'In progress':'Today’s plan';
  const normal=activeSession||daily.status==='train'||daily.status==='unscheduled';
  const allExercisesLogged=daily.finished&&new Set(daily.finished.sets.map(set=>set.id)).size>=5;
  $('workout-title').textContent=normal?'Workout '+type:daily.status==='complete'
    ? allExercisesLogged?'Workout complete':'Workout logged'
    : 'Rest day';
  $('day-description').textContent=activeSession||daily.status==='train'
    ? 'Full body · 5 exercises · C and D may use a light backpack'
    : daily.status==='complete'
      ? 'Workout '+daily.finished.type+' logged today'
      : daily.status==='rest'?'Next scheduled session: '+fmtDate(daily.nextDate)
        :'Choose training days in Settings for a daily plan.';
  $('start-session').textContent=daily.status==='rest'?'Train anyway · Workout '+type:daily.status==='complete'?'Log another · Workout '+type:'Start Workout '+type;
  for(const variant of ['A','B','C','D'])$('select-'+variant.toLowerCase()).setAttribute('aria-pressed',String(type===variant));
}
showDate();
window.addEventListener('focus',()=>{showDate();updateDaily()});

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
const lastSets=id=>state.sessions.findLast(s=>s.sets.some(row=>row.id===id))?.sets.filter(row=>row.id===id)??[];

function setRow(ex,i,previous){
  const [id,name,,,,kind]=ex;
  const context=name+', set '+(i+1);
  const label=kind==='hold'?'Seconds':'Reps';
  const amount='<input aria-label="'+label+' for '+context+'" name="'+id+i+'n" type="number" min="1" max="600" step="1" inputmode="numeric" placeholder="'+ex[2].split(' ')[0]+'">';
  const load=kind==='kg'?'<input aria-label="Kg for '+context+'" name="'+id+i+'kg" type="number" min="0" max="600" step="any" placeholder="0" inputmode="decimal">':'';
  let last='<span class="empty">—</span>';
  if(previous){
    const value=kind==='kg'?previous.kg+' × '+previous.amount:previous.amount+(kind==='hold'?' sec':' reps');
    last='<button type="button" class="previous" aria-label="Reuse '+value+' for '+context+'">'+value+'</button>';
  }
  return '<div class="set"><b>'+(i+1)+'</b>'+last+load+amount+
    '<button type="button" class="check" aria-pressed="false" aria-label="Count '+context+'">'+icon('tick')+'</button></div>';
}

function workout(){
  stopRest();
  $('next').textContent='After this session · Workout '+plannedType([{type}]);
  updateDaily();
  $('exercises').innerHTML=PLAN[type].map(ex=>{
    const [id,name,,,,kind]=ex;
    const previous=lastSets(id);
    return '<article class="lift '+kind+'"><h3><button type="button" data-ex="'+id+'" aria-label="Show form for '+name+'">'+
      '<canvas aria-hidden="true" width="192" height="192"></canvas><span>'+name+'<small>2 sets · '+target(ex)+'</small><small class="lift-status" hidden></small></span>'+icon('chevron')+
      '</button></h3><div class="set-head" aria-hidden="true"><span>Set</span><span>Previous</span>'+(kind==='kg'?'<span>Kg</span>':'')+
      '<span>'+(kind==='hold'?'Sec':'Reps')+'</span>'+icon('tick')+'</div>'+
      [0,1].map(i=>setRow(ex,i,previous[i])).join('')+'</article>';
  }).join('');
  $('exercises').querySelectorAll('article').forEach((article,index)=>{
    const ex=PLAN[type][index];
    const previous=lastSets(ex[0]);
    article.querySelector('[data-ex]').onclick=()=>openDemo(ex);
    drawMovement(article.querySelector('canvas'),ex,.89,true);
    article.querySelectorAll('.set').forEach((row,i)=>{
      const amount=row.querySelector('[name$="n"]');
      const kg=row.querySelector('[name$="kg"]');
      const check=row.querySelector('.check');
      const reuse=row.querySelector('.previous');
      row.oninput=()=>{
        row.classList.remove('confirmed');
        updateSets();
      };
      if(reuse)reuse.onclick=()=>{
        amount.value=previous[i].amount;
        if(kg)kg.value=previous[i].kg;
        row.oninput();
      };
      check.onclick=()=>{
        if(!amount.value || !amount.reportValidity()){
          amount.focus();
          if(!amount.value)toast('Enter '+(ex[5]==='hold'?'seconds':'reps')+' to count this set.');
          return;
        }
        row.classList.toggle('confirmed');
        updateSets();
      };
    });
  });
  $('rail').innerHTML='<i></i>'.repeat($('exercises').querySelectorAll('.set').length);
  updateSets();
}

function updateSets(){
  let count=0;
  $('exercises').querySelectorAll('.set').forEach(row=>{
    const amount=row.querySelector('[name$="n"]');
    const done=!!amount.value&&!row.querySelector(':invalid')&&row.classList.contains('confirmed');
    row.classList.toggle('done',done);
    row.querySelector('.check').setAttribute('aria-pressed',String(done));
    if(done)count++;
  });
  $('count').textContent=count;
  $('rail').setAttribute('aria-valuenow',count);
  [...$('rail').children].forEach((part,i)=>part.classList.toggle('filled',i<count));
  $('exercises').querySelectorAll('article').forEach(article=>{
    const label=article.querySelector('.lift-status');
    const count=article.querySelectorAll('.done').length;
    label.hidden=!count;
    label.textContent=count===2?'✓ Exercise complete':count+' of 2 sets checked';
  });
}
function select(variant){
  if(type===variant)return;
  if([...$('workout').querySelectorAll('input')].some(el=>el.value)&&!confirm('Switch workouts and clear the unsaved entries?'))return;
  type=variant;
  workout();
}
$('select-a').onclick=()=>select('A');
$('select-b').onclick=()=>select('B');
$('select-c').onclick=()=>select('C');$('select-d').onclick=()=>select('D');
$('cycle-grid').onclick=event=>{const button=event.target.closest('[data-schedule]');if(!button)return;
 const choice=button.dataset.schedule;
 if(['A','B','C','D'].includes(choice)){select(choice);if(type!==choice)return;activeSession=true;updateDaily();$('session-panel').scrollIntoView({block:'start'});}
 else {$('recovery-view').hidden=false;$('recovery-title').textContent=choice==='stretch'?'Recovery and stretches':'Rest day';$('recovery-view').scrollIntoView({block:'start'});}
};
$('start-session').onclick=()=>{
  activeSession=true;
  updateDaily();
  $('session-panel').scrollIntoView({block:'start'});
};
$('workout').onsubmit=event=>{
  event.preventDefault();
  const data=new FormData(event.target), sets=[];
  for(const [id] of PLAN[type])for(let i=0;i<2;i++){
    const amount=event.target.elements[id+i+'n'];
    if(!amount.closest('.set').classList.contains('done'))continue;
    const kg=data.get(id+i+'kg');
    if(!amount.value&&kg){amount.focus();toast('Enter reps or clear the weight for that set.');return}
    if(amount.value)sets.push({id,amount:Number(amount.value),kg:Number(kg)||0});
  }
  if(!sets.length){toast('Tap the check next to at least one completed set first.');return}
  if([...event.target.querySelectorAll('.set:not(.done) [name$="n"]')].some(input=>input.value)
    &&!confirm('Save the checked sets? Unchecked entries will be left out.'))return;
  if(save(current=>({...current,sessions:[...current.sessions,{type,date:dateKey(),sets}]}))){
    toast('Workout '+type+' saved · '+sets.length+(sets.length===1?' set':' sets'));
    type=plannedType(state.sessions);
    activeSession=false;
    workout();
    window.scrollTo(0,0);
  }
};

// Base the countdown on wall time so the display recovers after screen lock.
let restEnd=0,restInterval;
function stopRest(){
  restEnd=0;
  clearInterval(restInterval);
  $('rest-bar').hidden=true;
  $('rest').querySelector('span').textContent='Rest 1:30';
  $('rest').setAttribute('aria-label','Start 90 second rest timer');
}
function tickRest(){
  const left=Math.ceil((restEnd-Date.now())/1000);
  if(left<=0){stopRest();toast('Rest complete.');return}
  const time=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  $('remaining').textContent='Rest '+time;
  $('rest').querySelector('span').textContent='Skip '+time;
}
$('rest').onclick=()=>{
  if(restEnd){stopRest();return}
  restEnd=Date.now()+90000;
  $('rest-bar').hidden=false;
  $('rest').setAttribute('aria-label','Skip rest');
  tickRest();
  restInterval=setInterval(tickRest,300);
};
$('extend').onclick=()=>{restEnd+=15000;tickRest()};
$('stop-rest').onclick=stopRest;

let exercise,frame,paused,elapsed;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function openDemo(item){
  exercise=item;paused=reduced.matches||!item[7];elapsed=0;
  $('demo-name').textContent=item[1];
  $('demo-target').textContent='2 sets · '+target(item);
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
$('view-trend').onclick=()=>{
  $('metric').value=exercise[0];
  $('demo').close();
  location.hash='progress';
};
$('demo').addEventListener('close',()=>cancelAnimationFrame(frame));
function drawPose(time=performance.now()){
  if(!$('demo').open)return;
  drawMovement($('pose'),exercise,(1-Math.cos(elapsed/510))/2);
  if(!paused)frame=requestAnimationFrame(next=>{elapsed+=Math.max(0,Math.min(next-time,80));drawPose(next)});
}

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

for(const [id,name] of exercises)$('strength').append(new Option(name,id));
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
      p.append(sets.map(x=>x.amount+(ex[5]==='hold'?' sec':' reps')+(x.kg?' at '+x.kg+' kg':'')).join(', '));
      item.append(p);
    }
    return item;
  }));
  if(!sessions.length)$('history').innerHTML='<p>Your first saved workout will appear here.</p>';
  drawTrend();
}
function drawTrend(){
  const key=$('metric').value;
  const lift=exercises.find(ex=>ex[0]===key);
  let data,unit,caption;
  if(lift){
    const groups=state.sessions.map(s=>({date:s.date,sets:s.sets.filter(x=>x.id===key)})).filter(g=>g.sets.length);
    const weighted=groups.some(g=>g.sets.some(x=>x.kg>0));
    unit=weighted?'kg':lift[5]==='hold'?'sec':'reps';
    caption=weighted?'Heaviest load':unit==='sec'?'Longest hold':'Most reps';
    data=groups.map(g=>({date:g.date,value:Math.max(...g.sets.map(x=>weighted?x.kg:x.amount))}));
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
$('restore').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>5000000)throw Error();const incoming=JSON.parse(await file.text());if(!valid(incoming))throw Error();if(confirm('Replace this browser’s journal with this backup?')&&save(incoming)){type=plannedType(state.sessions);workout();settings();route();toast('Backup restored.')}}catch{toast('This file is not a valid Formline backup.')}};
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
workout();settings();route();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js?v=7',{updateViaCache:'none'}).catch(()=>{});
setInterval(()=>{showDate();updateDaily();alertWhenDue()},30000);window.addEventListener('focus',()=>{alertStatus();alertWhenDue()});alertWhenDue();
