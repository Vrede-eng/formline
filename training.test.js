const test=require('node:test');
const assert=require('node:assert/strict');
const {PLAN,STRETCHES,WORKOUTS,exercisesFor,stretchesFor,poseAt,plannedType,dateKey,trainingDay,calendarText,alertDue}=require('./training');

test('three bodyweight sessions with unique stable ids, ranges and poses',()=>{
 const all=Object.values(PLAN).flat();
 assert.equal(WORKOUTS.length,3);
 assert.equal(all.length,15);
 assert.equal(new Set(all.map(e=>e[0])).size,15);
 for(const entry of all){
   const [,name,range,cue,alternative,kind,...poses]=entry;
   assert.ok([name,range,cue,alternative].every(Boolean),entry[0]);
   assert.ok(['reps','hold'].includes(kind),entry[0]+' must be bodyweight');
   assert.equal(poses.length,kind==='hold'?1:2,entry[0]);
   for(const pose of poses){
     assert.equal(pose.length,7);
     for(const point of pose){
       assert.equal(point.length,2);
       assert.ok(point.every(Number.isFinite),entry[0]);
     }
   }
 }
});

test('no exercise needs equipment',()=>{
 const banned=/dumbbell|goblet|barbell|kettlebell|cable|pulldown|lat pull|backpack|weighted|medicine ball|band/i;
 for(const entry of Object.values(PLAN).flat()){
   const text=[entry[1],entry[3],entry[4]].join(' ');
   assert.ok(!banned.test(text),entry[0]+' mentions equipment: '+text);
 }
});

test('stretches cover the main joint groups with a hold and a fallback',()=>{
 const all=stretchesFor();
 assert.ok(all.length>=6,'need a full stretch routine');
 assert.equal(new Set(all.map(e=>e[0])).size,all.length);
 for(const entry of all){
   const [,name,holdDue,cue,alternative,...poses]=entry;
   assert.ok([name,holdDue,cue,alternative].every(Boolean),entry[0]);
   assert.match(holdDue,/sec/);
   assert.equal(poses.length,2,entry[0]+' needs a start and end pose');
   for(const pose of poses){
     assert.equal(pose.length,7);
     for(const point of pose)assert.ok(point.every(Number.isFinite),entry[0]);
   }
 }
 const ids=all.map(e=>e[0]).join(' ');
 for(const group of ['calf','hip','ham','chest','back','glute'])assert.match(ids,new RegExp(group),group);
});

test('next session cycles A, B, C from actual history',()=>{
 assert.equal(plannedType([]),'A');
 assert.equal(plannedType([{type:'A'}]),'B');
 assert.equal(plannedType([{type:'B'}]),'C');
 assert.equal(plannedType([{type:'C'}]),'A');
 assert.equal(plannedType([{type:'A'},{type:'B'},{type:'C'}]),'A');
});

test('illustrations stay in frame, keep feet planted and never stretch a limb',()=>{
 const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
 const reference={};
 for(const exercise of Object.values(PLAN).flat()){
  const id=exercise[0];
  const grounded=!['plank','side-plank','bw-bridge','single-bridge','prone-w','snow-angel','reverse-sweep','bird-dog','st-glute','push-up','pike','wall-push','close-push'].includes(id);
  for(let i=0;i<=40;i++){
   const {pts,support}=poseAt(exercise,i/40);
   assert.ok(pts[0][1]>=5&&pts[0][1]<=245,id+' head out of frame');
   for(const [x,y] of [...pts,...support.flat()])assert.ok(x>=5&&x<=535&&y>=5&&y<=249,id+' point out of frame');
   if(grounded)assert.deepEqual(pts[6],exercise[6][6],id+' foot lifted');
   // Elbows and knees are solved by equal-length two-bone IK, so any limb that
   // uses them keeps one constant length for the whole animation. A drifting
   // length would mean the drawn limb stretches or collapses mid-rep.
   const iKnee=['air-squat','good-morning','rev-lunge','chair-squat','split-squat','bw-bridge','single-bridge'].includes(id);
   const iElbow=['push-up','pike','wall-push','close-push'].includes(id);
   for(const start of [iElbow?1:-1,iKnee?5:-1].filter(k=>k>0)){
    const got=distance(pts[start],pts[start+1]);
    if(i===0)reference[id+start]=got;
    else assert.ok(Math.abs(got-reference[id+start])<0.5,id+' joint segment '+start+' changed length');
    assert.ok(got>2,id+' segment '+start+' collapsed');
   }
   for(const start of [2,4]){
    assert.ok(distance(pts[start],pts[start+1])>2,id+' segment '+start+' collapsed');
   }
  }
 }
});

test('every stretch renders finite positions throughout',()=>{
 for(const exercise of stretchesFor()){
  for(let i=0;i<=40;i++){
   const {pts,support}=poseAt(exercise,i/40);
   for(const point of [...pts,...support.flat()])assert.ok(point.every(Number.isFinite),exercise[0]);
   for(const [x,y] of pts)assert.ok(x>=5&&x<=535&&y>=5&&y<=249,exercise[0]+' out of frame');
  }
 }
});

test('local workout days, rest days and completed sessions drive the recommendation',()=>{
 const monday=new Date(2026,11,14,12), tuesday=new Date(2026,11,15,12), wednesday=new Date(2026,11,16,12);
 const setup={days:[1,3,5],sessions:[]};
 assert.equal(trainingDay(setup,monday).status,'train');
 assert.equal(trainingDay(setup,tuesday).status,'rest');
 assert.equal(trainingDay(setup,tuesday).nextDate,'2026-12-16');
 assert.equal(trainingDay(setup,wednesday).nextType,'A');
 const trained={...setup,sessions:[{type:'A',date:'2026-12-14'}]};
 assert.equal(trainingDay(trained,monday).status,'complete');
 assert.equal(trainingDay(trained,wednesday).nextType,'B');
 assert.equal(trainingDay({...setup,days:[]},monday).status,'unscheduled');
});

test('alerts use saved local days, a 15-minute window and one alert per slot',()=>{
 const slot={days:[1],time:'18:00'};
 const monday=(h,m)=>new Date(2026,11,14,h,m);
 assert.equal(alertDue(slot,monday(17,59)),false);
 assert.equal(alertDue(slot,monday(18,0)),true);
 assert.equal(alertDue(slot,monday(18,15)),true);
 assert.equal(alertDue(slot,monday(18,16)),false);
 assert.equal(alertDue(slot,monday(18,2),'2026-12-14T18:00'),false);
 assert.equal(alertDue(slot,monday(18,2),'2026-12-14T17:00'),true);
 assert.equal(alertDue(slot,new Date(2026,11,15,18,0)),false);
 assert.equal(alertDue({...slot,days:[]},monday(18,0)),false);
});

test('local date and calendar use next future local event',()=>{
 const now=new Date(2026,11,14,19,0);
 assert.equal(dateKey(now),'2026-12-14');
 const text=calendarText([1,3,3],'18:00',now);
 assert.equal((text.match(/BEGIN:VEVENT/g)||[]).length,2);
 assert.ok(text.includes('DTSTART:20261221T180000\r\n'));
 assert.ok(text.includes('DTSTART:20261216T180000\r\n'));
 assert.ok(text.includes('RRULE:FREQ=WEEKLY\r\n'));
 assert.ok(text.includes('TRIGGER:PT0M\r\n'));
});
