'use strict';
// Side-view landmarks: head, shoulder, elbow, hand, hip, knee, ankle.
const standing=[[255,61],[255,89],[262,124],[269,159],[255,157],[262,201],[255,246]];
const floor=[[162,237],[192,245],[236,246],[280,246],[280,245],[304,190],[328,246]];
const LEGACY_PLAN={
 A:[
 ['squat','Goblet squat','8–12','Keep your whole foot grounded. Let your knees follow your toes as you sit down between your hips.','Try a sit-to-stand from a stable chair.','kg',[[255,61],[255,89],[266,121],[284,94],[255,157],[262,201],[255,246]],[[258,113],[247,139],[245,173],[272,154],[221,202],[269,201],[255,246]]],
 ['floor','Dumbbell floor press','8–12','Lie on the floor with knees bent. Lower until your upper arms gently touch down. Press with wrists over elbows.','Try an incline push-up against a sturdy bench.','kg',[floor[0],floor[1],[236,245],[236,201],...floor.slice(4)],[floor[0],floor[1],[192,201],[192,157],...floor.slice(4)]],
 ['row','Supported dumbbell row','8–12 each side','Support yourself on a stable bench. Pull your elbow toward your hip and keep your trunk still.','Try a seated cable row.','kg',[[199,134],[225,142],[225,178],[225,214],[291,163],[279,206],[305,246]],[[199,134],[225,142],[261,138],[271,173],[291,163],[279,206],[305,246]]],
 ['hinge','Dumbbell Romanian deadlift','8–12','Soften your knees and push your hips back. Keep the weights close. Stop when you feel a hamstring stretch with control.','Practise the hinge without weights.','kg',standing,[[305,129],[279,141],[275,177],[271,213],[218,169],[249,202],[255,246]]],
 ['plank','Forearm plank','15–30 sec','Press your forearms down with elbows beneath shoulders. Breathe while keeping your ribs and hips steady.','Rest your knees on the floor for a shorter lever.','hold',[[191,204],[219,211],[219,247],[183,247],[286,222],[330,230],[374,237]]]
 ],
 B:[
 ['step','Low step-up','8–12 each side','Place the whole lead foot on a stable low step. Stand through that foot and lower under control.','Use a supported split squat or leg press.','kg',[[276,69],[271,97],[275,133],[279,169],[259,164],[304,169],[316,212]],[[311,27],[311,55],[315,91],[319,127],[311,123],[319,167],[316,212]]],
 ['pulldown','Lat pulldown','8–12','Lean back slightly and pull the handle to your upper chest. Let your arms rise with control.','Use a resistance band only with a rated, secure overhead anchor.','kg',[[249,104],[255,132],[275,102],[290,70],[268,200],[313,200],[318,246]],[[249,104],[255,132],[269,165],[282,132],[268,200],[313,200],[318,246]]],
 ['press','Dumbbell overhead press','8–12','Keep your ribs down. Press the weights up smoothly and lower to a comfortable shoulder position.','Try a seated shoulder press or use a pain-free chest press.','kg',[standing[0],standing[1],[284,110],[288,75],...standing.slice(4)],[standing[0],standing[1],[268,56],[278,21],...standing.slice(4)]],
 ['bridge','Glute bridge','8–12','Drive through your feet and lift your hips without arching your lower back. Lower slowly.','Start with body weight.','kg',floor,[...floor.slice(0,4),[272,209],[328,185],floor[6]]],
 ['bug','Dead bug','8–12 each side','Keep your lower back gently against the floor. Lower the opposite arm and leg only as far as you can control.','Start with heel taps and keep your arms still.','reps',[floor[0],floor[1],[192,201],[192,157],floor[4],[280,185],[340,185]],[floor[0],floor[1],[149,236],[106,228],floor[4],[339,233],[398,222]]]
 ]
};
const PLAN={
 A:[
  ['air-squat','Bodyweight squat','8–12','Keep your whole foot grounded and let your knees follow your toes. Stand tall without bouncing.','Start with a shallow squat you can control.','reps',...LEGACY_PLAN.A[0].slice(6)],
  ['push-up','Push-up','6–12','Place hands a little wider than your shoulders. Keep your body in a straight line as you lower and press back up.','Start with knee push-ups or wall push-ups.','reps',[[192,170],[215,181],[215,215],[215,248],[282,205],[325,223],[368,241]],[[156,222],[181,229],[208,216],[215,248],[250,231],[295,237],[340,243]]],
  ['prone-w','Prone W raise','8–12','Lie face down. Bend your elbows into a W and lift your hands and elbows slightly. Keep your neck long.','Use a smaller lift and pause briefly at the top.','reps',[[180,226],[208,233],[244,238],[225,247],[275,240],[320,243],[365,245]],[[180,222],[208,233],[244,221],[224,197],[275,240],[320,243],[365,245]]],
  ['bw-bridge','Glute bridge','10–15','Drive through your feet and lift your hips until your shoulders, hips and knees form a line. Lower slowly.','Lift a shorter distance.','reps',...LEGACY_PLAN.B[3].slice(6)],
  LEGACY_PLAN.A[4]
 ],
 B:[
  ['rev-lunge','Reverse lunge','6–10 each side','Step one foot back, bend both knees, then drive through your front foot to stand. Alternate sides.','Use a shorter step and a shallower dip, or lightly touch a wall for balance.','reps',[[260,61],[260,89],[261,124],[262,159],[260,157],[263,202],[268,246]],[[237,113],[236,141],[249,171],[257,202],[231,207],[266,207],[268,246]]],
  ['pike','Pike push-up','5–10','From hands and feet, lift your hips into an inverted V. Bend your elbows to bring your head toward the floor between your hands, then press away.','Use knee push-ups if pike push-ups feel too hard.','reps',[[186,142],[210,155],[194,201],[178,247],[256,98],[286,174],[317,246]],[[160,213],[185,201],[214,215],[178,247],[250,113],[282,178],[317,246]]],
  ['snow-angel','Prone snow angel','6–10','Lie face down with your neck relaxed. Hover your arms and sweep from your sides toward overhead, staying in a comfortable range.','Use a smaller arc or repeat the prone W raise.','reps',[[177,221],[205,231],[240,229],[277,229],[272,240],[319,245],[364,246]],[[177,221],[205,231],[171,215],[135,211],[272,240],[319,245],[364,246]]],
  ['good-morning','Bodyweight hip hinge','10–15','Soften your knees and move your hips back while keeping your back steady. Squeeze your glutes to stand tall.','Reduce the range and move slowly.','reps',...LEGACY_PLAN.A[3].slice(6)],
  LEGACY_PLAN.B[4]
 ]
};
const exercisesFor=type=>[...new Map([...LEGACY_PLAN[type],...PLAN[type]].map(ex=>[ex[0],ex])).values()];
// Bend a pair of equal-length segments without shortening the limbs mid-rep.
function joint([x,y],[endX,endY],length,side){
 const dx=endX-x,dy=endY-y;
 const bend=side*Math.sqrt(Math.max(0,length**2/(dx*dx+dy*dy)-0.25));
 return [x+dx/2-dy*bend,y+dy/2+dx*bend];
}
function poseAt(exercise,t){
 const id=exercise[0],a=exercise[6],b=exercise[7]||a;
 const pts=a.map(([x,y],i)=>[x+(b[i][0]-x)*t,y+(b[i][1]-y)*t]);
 const extend=([x,y],length,angle)=>[x+length*Math.cos(angle),y+length*Math.sin(angle)];
 const support=[];
 if(['press','pulldown','row'].includes(id))pts[2]=joint(pts[1],pts[3],36,id==='row'?-1:1);
 if(['squat','hinge','step','air-squat','good-morning','rev-lunge'].includes(id))pts[5]=joint(pts[4],pts[6],45,-1);
 if(id==='floor'){
  pts[2]=extend(pts[1],44,-Math.PI*t/2);
  pts[3]=[pts[2][0],pts[2][1]-44];
 }
 if(id==='bridge'||id==='bw-bridge')pts[5]=joint(pts[4],pts[6],60,-1);
 if(id==='rev-lunge'){
  const back=[257-85*t,246-7*t];
  support.push([pts[4],joint(pts[4],back,45,1),back]);
 }
 if(id==='row')support.push([pts[1],[185,201]]);
 if(id==='step'){
  const trailing=[249+57*t,246-34*t-18*Math.sin(Math.PI*t)];
  support.push([pts[4],joint(pts[4],trailing,45,-1),trailing,[trailing[0]+16,trailing[1]+3]]);
 }
 if(id==='bug'){
  support.push(a.slice(1,4),a.slice(4));
  const angle=1.38*t;
  pts[2]=extend(pts[1],44,-Math.PI/2-angle);
  pts[3]=extend(pts[2],44,-Math.PI/2-angle);
  pts[5]=extend(pts[4],60,-Math.PI/2+angle);
  pts[6]=extend(pts[5],60,-.19*t);
 }
 return {pts,support};
}
function plannedType(sessions){return sessions.at(-1)?.type==='A'?'B':'A'}
function dateKey(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function trainingDay({days,sessions},now=new Date()){
 const today=dateKey(now);
 const finished=sessions.findLast(session=>session.date===today);
 const nextType=plannedType(sessions);
 let nextDate=null;
 for(let offset=finished?1:0;offset<=7;offset++){
  const date=new Date(now);
  date.setDate(date.getDate()+offset);
  if(days.includes(date.getDay())){nextDate=dateKey(date);break}
 }
 return {status:finished?'complete':nextDate===today?'train':nextDate?'rest':'unscheduled',finished,nextType,nextDate};
}
function alertDue({days,time},now,lastAlert){
 const [hour,minute]=time.split(':').map(Number);
 const elapsed=(now.getHours()-hour)*60+now.getMinutes()-minute;
 return days.includes(now.getDay())&&elapsed>=0&&elapsed<=15&&lastAlert!==dateKey(now)+'T'+time;
}
function calendarText(days, time, now=new Date()){
 const [hour,minute]=time.split(':').map(Number);
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Formline//Strength Journal//EN','CALSCALE:GREGORIAN'];
 for(const day of [...new Set(days)].sort()){
  const start=new Date(now); start.setHours(hour,minute,0,0);
  start.setDate(start.getDate()+(day-start.getDay()+7)%7);
  if(start<=now)start.setDate(start.getDate()+7);
  const wall=dateKey(start).replaceAll('-','')+'T'+time.replace(':','')+'00';
  lines.push('BEGIN:VEVENT','UID:formline-'+day+'-'+time.replace(':','')+'@formline.local','DTSTAMP:'+stamp,'DTSTART:'+wall,'DURATION:PT45M','RRULE:FREQ=WEEKLY','SUMMARY:Formline workout','DESCRIPTION:Open Formline and log your next A or B workout.','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Time for your Formline workout','END:VALARM','END:VEVENT');
 }
 return [...lines,'END:VCALENDAR',''].join('\r\n');
}
if(typeof module==='object')module.exports={PLAN,LEGACY_PLAN,exercisesFor,poseAt,plannedType,dateKey,trainingDay,calendarText,alertDue};
