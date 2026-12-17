'use strict';
// Landmarks in side view: head, shoulder, elbow, hand, hip, knee, ankle.
const standing=[[255,61],[255,89],[262,124],[269,159],[255,157],[262,201],[255,246]];
const floor=[[162,237],[192,245],[236,246],[280,246],[280,245],[304,190],[328,246]];

// Six sessions across a two-week cycle: A B C, then A B C again.
// Every movement is bodyweight only. A chair, a floor and a wall are enough.
const PLAN={
 A:[
  ['push-up','Push-up','6–12','Hands a little wider than your shoulders. Keep your body in one straight line from head to heels as you lower and press back up.','Knee push-ups, or hands on a chair seat.','reps',[[192,170],[215,181],[215,215],[215,248],[282,205],[325,223],[368,241]],[[156,222],[181,229],[208,216],[215,248],[250,231],[295,237],[340,243]]],
  ['air-squat','Bodyweight squat','8–12','Feet shoulder width. Sit your hips back and down, let your knees follow your toes, then stand tall without bouncing.','Sit to a chair and stand up, or squat to a shallower depth.','reps',[[255,61],[255,89],[266,121],[284,94],[255,157],[262,201],[255,246]],[[252,128],[270,157],[286,168],[300,190],[250,203],[270,220],[255,246]]],
  ['prone-w','Prone W raise','8–12','Lie face down with your forehead resting on a folded towel. Bend your elbows into a W and lift your hands and elbows a little. Keep your neck long.','Lift a smaller distance and pause briefly at the top.','reps',[[180,226],[208,233],[244,238],[225,247],[275,240],[320,243],[365,245]],[[180,222],[208,233],[244,221],[224,197],[275,240],[320,243],[365,245]]],
  ['bw-bridge','Glute bridge','10–15','Lie on your back, knees bent, feet flat. Press through your heels and lift your hips until your shoulders, hips and knees form a line. Lower slowly.','Lift a shorter distance, or place your feet closer to your body.','reps',[floor[0],floor[1],[192,201],[192,157],[280,245],[304,190],[328,246]],[floor[0],floor[1],[192,201],[192,157],[248,210],[304,190],[328,246]]],
  ['plank','Forearm plank','15–40 sec','Elbows under your shoulders. Press your forearms down and squeeze your glutes so your ribs and hips stay steady. Breathe the whole time.','Rest your knees on the floor to shorten the lever.','hold',[[196,206],[228,214],[228,247],[196,247],[300,240],[338,247],[372,247]]]
 ],
 B:[
  ['rev-lunge','Reverse lunge','6–10 each side','Step one foot back, bend both knees, then drive through your front foot to stand. Alternate sides. Keep your front heel down.','Use a shorter step with a shallower dip, and lightly touch a wall for balance.','reps',[[260,61],[260,89],[261,124],[262,159],[260,157],[263,202],[268,246]],[[237,113],[236,141],[249,171],[257,202],[231,207],[266,207],[268,246]]],
  ['pike','Pike push-up','5–10','From hands and feet, lift your hips into an inverted V. Bend your elbows to bring the top of your head toward the floor between your hands, then press away.','Do knee push-ups instead if your shoulders feel overloaded.','reps',[[186,142],[210,155],[194,201],[178,247],[256,98],[286,174],[317,246]],[[160,213],[185,201],[214,215],[178,247],[250,113],[282,178],[317,246]]],
  ['single-bridge','Single-leg glute bridge','6–10 each side','Press through one foot and lift your hips, keeping your hips level rather than rolling to one side. Lower slowly and swap sides.','Use a two-foot glute bridge.','reps',[floor[0],floor[1],[192,201],[192,157],[280,245],[304,190],[328,246]],[[162,237],[192,245],[236,246],[280,246],[280,245],[252,206],[306,218]]],
  ['snow-angel','Prone snow angel','6–10','Lie face down with your neck relaxed. Hover your arms just off the floor and sweep them from your sides up toward overhead in a comfortable arc.','Use a smaller arc, or repeat the prone W raise.','reps',[[177,221],[205,231],[240,229],[277,229],[272,240],[319,245],[364,246]],[[177,221],[205,231],[171,215],[135,211],[272,240],[319,245],[364,246]]],
  ['bird-dog','Bird dog','8–12 each side','On hands and knees, reach one arm forward and the opposite leg back without twisting your hips. Return slowly and swap.','Move only the arm, or only the leg, at a time.','reps',[[180,196],[206,206],[178,236],[158,244],[286,240],[330,241],[365,243]],[[140,182],[170,196],[150,228],[128,246],[288,240],[332,240],[366,242]]]
 ],
 C:[
  ['chair-squat','Chair squat','8–12','Stand in front of a chair. Sit back until you lightly touch the seat, then stand through your whole foot without swinging.','Use a higher surface, or let your hands rest on your thighs.','reps',[[255,61],[255,89],[266,121],[284,94],[255,157],[262,201],[255,246]],[[258,113],[247,139],[245,173],[272,154],[221,202],[269,201],[255,246]]],
  ['wall-push','Wall push-up','10–15','Place your hands on a wall at chest height. Keep your body straight as you bend your elbows and press back.','Stand closer to the wall, or reduce the range.','reps',[[192,170],[215,181],[215,215],[215,248],[282,205],[325,223],[368,241]],[[168,208],[190,212],[206,222],[215,248],[262,226],[304,234],[346,240]]],
  ['good-morning','Bodyweight hip hinge','10–15','Soften your knees. Push your hips back while keeping your back long, until you feel your hamstrings stretch. Squeeze your glutes to stand tall.','Reduce the range and move slowly.','reps',standing,[[305,129],[279,141],[275,177],[271,213],[218,169],[249,202],[255,246]]],
  ['reverse-sweep','Prone reverse sweep','8–12','Lie face down. Sweep your arms gently from overhead down toward your hips, lifting them only an inch or two. Keep your neck relaxed.','Use a smaller range, or hold the top position for a second.','reps',[[177,221],[205,231],[240,229],[277,229],[272,240],[319,245],[364,246]],[[177,225],[205,233],[233,241],[268,247],[272,240],[319,245],[364,246]]],
  ['side-plank','Side plank from knees','15–30 sec each side','Support yourself on one forearm with your knees bent. Lift your hips so your body forms a straight line, and breathe. Swap sides after.','Hold for less time, or keep your hips resting down.','hold',[[191,204],[219,211],[219,247],[183,247],[286,222],[330,230],[374,237]]]
 ]
};

// Six stretches, roughly 20 to 30 seconds each side. Done after a session.
const STRETCHES=[
 ['st-calf','Calf stretch','30 sec each side','Both hands on a wall. Step one foot back, keep that heel pressed down and the back knee straight, then lean forward.','Less lean, or a shorter step back.',[[262,74],[264,102],[288,116],[310,116],[258,166],[253,208],[247,246]],[[272,80],[272,104],[294,118],[316,118],[252,168],[248,208],[243,246]]],
 ['st-hip','Hip flexor stretch','30 sec each side','Half-kneel with one knee down. Tuck your hips under and gently shift your weight forward until you feel the front of the back hip lengthen.','Reduce how far you shift forward.',[[250,78],[252,106],[262,138],[270,168],[252,178],[288,196],[258,246]],[[256,84],[256,110],[266,140],[274,168],[254,180],[290,198],[258,246]]],
 ['st-ham','Hamstring stretch','30 sec each side','Put one heel forward with a soft knee. Hinge at your hips with a long back until you feel the back of the thigh, then stand.','Bend the front knee more, or reduce the hinge.',[[258,72],[258,100],[272,126],[282,150],[256,162],[262,206],[255,248]],[[288,96],[282,120],[292,144],[300,164],[252,158],[258,204],[251,246]]],
 ['st-chest','Chest and doorway stretch','30 sec each side','Place one forearm against a doorway with your elbow at shoulder height. Gently turn your chest away from that arm.','Lower your elbow, or turn away less.',[[262,74],[264,102],[286,104],[308,102],[258,164],[260,206],[254,246]],[[278,80],[282,106],[302,108],[322,106],[266,166],[266,206],[258,248]]],
 ['st-back','Upper back stretch','30 sec','Reach both hands forward at shoulder height and gently round your upper back, letting your chin tuck.','Reduce the rounding.',[[248,84],[252,112],[276,128],[300,132],[256,168],[260,208],[254,246]],[[260,96],[268,118],[290,130],[312,134],[262,170],[264,208],[256,246]]],
 ['st-glute','Glute stretch','30 sec each side','Lie on your back, cross one ankle over the opposite knee and draw both legs toward your chest until you feel the stretch in the back of the hip.','Hold the back of the thigh instead of the shin.',[floor[0],floor[1],[214,228],[196,205],floor[4],[296,196],[300,240]],[floor[0],floor[1],[214,228],[196,205],floor[4],[282,186],[286,228]]]
];

const exercisesFor=type=>PLAN[type]||[];
const stretchesFor=()=>STRETCHES;
const WORKOUTS=['A','B','C'];

// Bend a pair of equal-length segments without shortening the limbs mid-rep.
function joint([x,y],[endX,endY],length,side){
 const dx=endX-x,dy=endY-y;
 const bend=side*Math.sqrt(Math.max(0,length**2/(dx*dx+dy*dy)-0.25));
 return [x+dx/2-dy*bend,y+dy/2+dx*bend];
}
function poseAt(exercise,t){
 const id=exercise[0];
 // Exercises carry a kind field that stretches do not, so the two pose arrays sit
 // at different indices. Find them by shape instead of by position: the old
 // hard-coded index left every stretch frozen on a single pose.
 const poses=exercise.filter(v=>Array.isArray(v)&&v.length===7&&v.every(p=>Array.isArray(p)&&p.length===2));
 const a=poses[0],b=poses[1]||poses[0];
 const pts=a.map(([x,y],i)=>[x+(b[i][0]-x)*t,y+(b[i][1]-y)*t]);
 const extend=([x,y],length,angle)=>[x+length*Math.cos(angle),y+length*Math.sin(angle)];
 const support=[];
 // Two-bone IK only has a solution while the target sits within twice the bone
 // length, so each limb is sized to its own straightest pose. A fixed length would
 // silently straighten the joint out and stretch the drawn limb.
 const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const reach=(root,tip)=>Math.max(span(a[root],a[tip]),span(b[root],b[tip]))/2+1;
 // Interpolating a joint in a straight line shortens its two bones, so the arm
 // or leg visibly shrinks as the figure animates. Solving the joint at a fixed
 // bone length instead keeps the limb the same size the whole way through.
 const solve=(root,tip,guide,bone)=>{
  const one=joint(pts[root],pts[tip],bone,1),other=joint(pts[root],pts[tip],bone,-1);
  const pick=span(one,guide)<=span(other,guide)?one:other;
  // A solved joint can swing just past the floor line on a figure already lying
  // down. Keeping the drawn joint there is better than clipping the limb.
  const inFrame=([x,y])=>x>=6&&x<=534&&y>=6&&y<=248;
  return inFrame(pick)?pick:inFrame(guide)?guide:pick;
 };
 const boneOf=(root,tip)=>Math.max(span(a[root],a[tip]),span(b[root],b[tip]))/2;
 // Elbows and knees are solved for every movement; the guide is the interpolated
 // joint, so the limb keeps bending the way it was drawn.
 if(!['prone-w','snow-angel','reverse-sweep'].includes(id)){
  pts[2]=solve(1,3,pts[2],boneOf(1,3));
 }
 if(!['bird-dog','prone-w','snow-angel','reverse-sweep','st-glute'].includes(id)){
  pts[5]=solve(4,6,pts[5],boneOf(4,6));
 }
 if(['air-squat','good-morning','rev-lunge','chair-squat','split-squat'].includes(id))pts[5]=joint(pts[4],pts[6],reach(4,6),-1);
 if(['bw-bridge','single-bridge'].includes(id))pts[5]=joint(pts[4],pts[6],reach(4,6),-1);
 if(id==='rev-lunge'){
  const back=[257-85*t,246-7*t];
  support.push([pts[4],joint(pts[4],back,45,1),back]);
 }
 if(id==='single-bridge'){
  // The lifted leg is drawn as the far limb: straight out from the hip, just off the floor.
  const lift=Math.max(0,pts[4][1]);
  support.push([pts[4],[Math.min(500,pts[4][0]+46),Math.max(8,lift-14)],[Math.min(520,pts[4][0]+92),Math.max(8,lift-6)]]);
 }
 if(id==='bird-dog'){
  support.push([[286,240],[320,244],[356,246]]);
 }
 return {pts,support};
}
function plannedType(sessions){
 const last=sessions.at(-1)?.type;
 return WORKOUTS[(WORKOUTS.indexOf(last)+1)%WORKOUTS.length];
}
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
  lines.push('BEGIN:VEVENT','UID:formline-'+day+'-'+time.replace(':','')+'@formline.local','DTSTAMP:'+stamp,'DTSTART:'+wall,'DURATION:PT30M','RRULE:FREQ=WEEKLY','SUMMARY:Formline workout','DESCRIPTION:Open Formline and work through your next A, B or C session.','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Time for your Formline workout','END:VALARM','END:VEVENT');
 }
 return [...lines,'END:VCALENDAR',''].join('\r\n');
}
if(typeof module==='object')module.exports={PLAN,STRETCHES,WORKOUTS,exercisesFor,stretchesFor,poseAt,plannedType,dateKey,trainingDay,calendarText,alertDue};
