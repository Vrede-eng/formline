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
 Array.isArray(data.sessions)&&data.sessions.every(s=>s&&validDate(s.date)&&Object.hasOwn(PLAN,s.type)&&Array.isArray(s.sets)&&s.sets.length>0&&s.sets.every(set=>set&&PLAN[s.type].some(ex=>ex[0]===set.id)&&number(set.amount,1,600)&&Number.isInteger(set.amount)&&number(set.kg,0,600)));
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
let type=plannedType(state.sessions), toastTimer;
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3600)}
// Apply edits to the latest journal so an older tab cannot discard newer logs.
function save(update){
 try{
  const next=typeof update==='function'?update(readJournal()):update;
  if(!next)return false;
  localStorage.setItem(KEY,JSON.stringify(next));state=next;return true;
 }catch{toast('Could not save to this browser. Your previous data is unchanged.');return false}
}
function route(){
 const known=['today','progress','settings'];
 const tab=known.includes(location.hash.slice(1))?location.hash.slice(1):'today';
 for(const id of known)$(id).hidden=id!==tab;
 document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 if(tab==='progress')progress();
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>location.hash=b.dataset.tab);
window.addEventListener('hashchange',route);
$('jump').onclick=()=>{$('workout-title').focus();$('workout-title').scrollIntoView({block:'start'})};
const lastSets=id=>state.sessions.findLast(s=>s.sets.some(row=>row.id===id))?.sets.filter(row=>row.id===id)??[];
function workout(){
 $('total').textContent=state.sessions.length;
 $('next').textContent='Workout '+plannedType(state.sessions);
 $('workout-title').textContent='Workout '+type;
 for(const variant of ['A','B'])$('select-'+variant.toLowerCase()).setAttribute('aria-pressed',String(type===variant));
 $('exercises').innerHTML=PLAN[type].map(([id,name,range,cue,alt,kind])=>{
  const previous=lastSets(id);
  const target=kind==='hold'?range:range.replace(/^(\S+)/,'$1 reps');
  const note=target+' · '+(previous.length?'Last time: '+previous.map(s=>s.amount+(kind==='hold'?' sec':' reps')+(s.kg?' @ '+s.kg+' kg':'')).join(' · '):(kind==='kg'?'Log kg per dumbbell or total machine load consistently':'Body weight'));
  const label=kind==='hold'?'Seconds':'Reps';
  const fields=[0,1].map(i=>{
   const context=name+', set '+(i+1);
   const amount='<label>'+label+'<input aria-label="'+label+' for '+context+'" name="'+id+i+'n" type="number" min="1" max="600" step="1" inputmode="numeric"></label>';
   const load=kind==='kg'?'<label>Kg<input aria-label="Kg for '+context+'" name="'+id+i+'kg" type="number" min="0" max="600" step="any" placeholder="0" inputmode="decimal"></label>':'';
   return '<div class="set"><span>Set '+(i+1)+'</span>'+amount+load+'</div>';
  });
  return '<article class="lift"><div class="lift-top"><h3>'+name+'</h3><button type="button" data-ex="'+id+'" aria-label="Show form for '+name+'">Show form</button></div><p class="hint">'+note+'</p><div class="sets">'+fields.join('')+'</div></article>';
 }).join('');
 $('exercises').querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>openDemo(PLAN[type].find(ex=>ex[0]===b.dataset.ex)));
}
function select(variant){
 if(type!==variant&&[...$('workout').querySelectorAll('input')].some(el=>el.value)&&!confirm('Switch workouts and clear the unsaved entries?'))return;
 if(type!==variant){type=variant;workout()}
}
$('select-a').onclick=()=>select('A');$('select-b').onclick=()=>select('B');
$('workout').onsubmit=event=>{
 event.preventDefault();const data=new FormData(event.target);const sets=[];
 for(const [id] of PLAN[type])for(let i=0;i<2;i++){
  const reps=data.get(id+i+'n');const kg=data.get(id+i+'kg');
  if(!reps&&kg){toast('Enter reps or clear the weight for that set.');return}
  if(reps)sets.push({id,amount:Number(reps),kg:Number(kg)||0});
 }
 if(!sets.length){toast('Log at least one completed set.');return}
 if(save(current=>({...current,sessions:[...current.sessions,{type,date:dateKey(),sets}]}))){type=plannedType(state.sessions);workout();toast('Workout saved. Take time to recover.')}
};
let exercise,frame,paused,elapsed;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function openDemo(item){
 exercise=item;paused=reduced.matches||!item[7];elapsed=0;
 $('demo-name').textContent=item[1];$('cue').textContent=item[3];$('alternative').textContent='Alternative: '+item[4];
 $('animate').hidden=!item[7];$('animate').textContent=paused?'Play animation':'Pause animation';$('demo').showModal();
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
 const {pts,support}=poseAt(exercise,(1-Math.cos(elapsed/510))/2);
 const id=exercise[0];
 const ctx=$('pose').getContext('2d');ctx.clearRect(0,0,540,280);
 const line=(x,y,xx,yy,color,width)=>{ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke()};
 line(75,253,465,253,'#564365',2);
 if(id==='step'){ctx.fillStyle='#594276';ctx.fillRect(292,219,89,34)}
 if(id==='row'){line(124,209,205,209,'#796394',8);for(const x of [136,193])line(x,212,x,249,'#796394',7)}
 if(id==='pulldown'){
  line(290,23,...pts[3],'#9c83b7',3);line(275,23,305,23,'#796394',6);
  line(229,209,293,209,'#796394',8);line(261,213,261,249,'#796394',8);
 }
 for(const limb of support)for(let i=1;i<limb.length;i++)line(...limb[i-1],...limb[i],'#927ab9',8);
 if(id!=='bug'){
  const [x,y]=pts[6],left=['row','plank'].includes(id);
  line(x,y,x+(left?-16:16),id==='plank'?249:y+3,'#c6a7ff',8);
 }
 for(const [i,j] of [[0,1],[1,4],[1,2],[2,3],[4,5],[5,6]])line(...pts[i],...pts[j],i===1&&j===4?'#ffcf78':'#c6a7ff',10);
 for(const [i,[x,y]] of pts.entries()){ctx.fillStyle=i===0?'#ffcf78':'#f0dcff';ctx.beginPath();ctx.arc(x,y,i===0?15:5,0,Math.PI*2);ctx.fill()}
 if(['floor','row','squat','hinge','press','pulldown'].includes(id)){const [x,y]=pts[3];line(x-10,y,x+10,y,'#ffcf78',7)}
 if(!paused)frame=requestAnimationFrame(next=>{elapsed+=Math.max(0,Math.min(next-time,80));drawPose(next)});
}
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
 if(logged){event.target.reset();event.target.elements.date.value=dateKey();progress();toast('Measurement saved.')}
};
$('metric').onchange=progress;
function progress(){
 const key=$('metric').value,unit=key==='weight'?'kg':'cm';
 const data=state.measurements.filter(m=>m[key]!==null).sort((a,b)=>a.date.localeCompare(b.date));
 $('measurements').replaceChildren(...data.slice(-5).reverse().map(m=>{const li=document.createElement('li');li.textContent=m.date+' · '+m[key]+' '+unit;return li}));
 $('history').replaceChildren(...state.sessions.slice().reverse().map(s=>{
  const item=document.createElement('div');item.className='history';const title=document.createElement('strong');title.textContent=s.date+' · Workout '+s.type;item.append(title);
  for(const ex of PLAN[s.type]){const sets=s.sets.filter(x=>x.id===ex[0]);if(!sets.length)continue;const p=document.createElement('div');p.textContent=ex[1]+' · '+sets.map(x=>x.amount+(ex[5]==='hold'?' sec':' reps')+(x.kg?' at '+x.kg+' kg':'')).join(', ');item.append(p)}
  return item;
 }));
 if(!state.sessions.length)$('history').textContent='Your first saved workout will appear here.';
 const canvas=$('trend');const w=Math.max(160,canvas.clientWidth);const h=190;const dpr=window.devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;
 const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.font='12px system-ui';ctx.fillStyle='#c6b7d5';
 if(!data.length){ctx.fillText('Log a measurement to begin.',15,34);$('trend-summary').textContent='';return}
 const low=Math.min(...data.map(x=>x[key]))-0.5,high=Math.max(...data.map(x=>x[key]))+0.5;
 const times=data.map(m=>Date.parse(m.date)),span=times.at(-1)-times[0];
 for(let i=0;i<3;i++){const y=24+i*62;ctx.strokeStyle='#433454';ctx.beginPath();ctx.moveTo(58,y);ctx.lineTo(w-15,y);ctx.stroke();ctx.fillText((high-(high-low)*i/2).toFixed(1),7,y+4)}
 const pts=data.map((m,i)=>[span?58+(w-76)*(times[i]-times[0])/span:(w+40)/2,148-124*(m[key]-low)/(high-low)]);
 ctx.strokeStyle='#ffd479';ctx.lineWidth=2;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
 for(const [x,y] of pts){ctx.fillStyle='#ffd479';ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill()}
 $('trend-summary').textContent='Latest '+data.at(-1)[key]+' '+unit+' · '+ data.length+' log'+(data.length===1?'':'s');
}
window.addEventListener('resize',()=>{if(!$('progress').hidden)progress()});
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
$('reminders').onsubmit=e=>{e.preventDefault();if(save(current=>({...current,...schedule()}))){toast('Schedule saved.');alertWhenDue()}};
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
  if(!alertDue(current,now,localStorage.getItem(LAST_ALERT)))return;
  localStorage.setItem(LAST_ALERT,today+'T'+current.time);
 }catch{return}
 const title='Time for Formline',options={body:'Open your next strength session and log the sets you finish.',tag:'formline-workout-'+today,icon:'icon.svg'};
 try{const registration=await navigator.serviceWorker?.getRegistration();if(registration)await registration.showNotification(title,options);else new Notification(title,options)}catch{toast(options.body)}
}
workout();settings();route();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{});
setInterval(alertWhenDue,30000);window.addEventListener('focus',()=>{alertStatus();alertWhenDue()});alertWhenDue();
