const test=require('node:test');
const assert=require('node:assert/strict');
const {PLAN,LEGACY_PLAN,exercisesFor,poseAt,plannedType,dateKey,trainingDay,calendarText,alertDue}=require('./training');
test('balanced routines have stable unique exercise IDs, ranges and poses',()=>{
 const all=Object.values(PLAN).flat();
 assert.equal(all.length,20);assert.equal(new Set(all.map(e=>e[0])).size,20);
 for(const entry of all){
   const [,name,range,cue,alternative,kind,...poses]=entry;
   assert.ok([name,range,cue,alternative].every(Boolean));
   assert.ok(['reps','hold','kg'].includes(kind));
   assert.equal(poses.length,kind==='hold'?1:2);
   for(const pose of poses){assert.equal(pose.length,7);for(const point of pose){assert.equal(point.length,2);assert.ok(point.every(Number.isFinite))}}
 }
});
test('next session alternates from actual history',()=>{
 assert.equal(plannedType([]),'A');assert.equal(plannedType([{type:'A'}]),'B');assert.equal(plannedType([{type:'B'}]),'C');assert.equal(plannedType([{type:'C'}]),'D');assert.equal(plannedType([{type:'D'}]),'A');
});
test('illustrations keep heads in frame, feet planted and moving limbs at full length',()=>{
 const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
 for(const exercise of Object.values(LEGACY_PLAN).flat()){
  const id=exercise[0];
  for(let i=0;i<=40;i++){
   const {pts,support}=poseAt(exercise,i/40);
   assert.ok(pts[0][1]>=15&&pts[0][1]<=238,id);
   for(const [x,y] of [...pts,...support.flat()])assert.ok(x>=5&&x<=535&&y>=5&&y<=249,id);
   if(id!=='bug')assert.deepEqual(pts[6],exercise[6][6],id);
   if(id==='floor')assert.equal(pts[2][0],pts[3][0]);
   if(['step','row','bug'].includes(id))assert.ok(support.length>0,id);
   for(const start of [1,2,4,5]){
    const baseline=distance(exercise[6][start],exercise[6][start+1]);
    assert.ok(Math.abs(distance(pts[start],pts[start+1])-baseline)<4,id+' segment '+start);
   }
  }
 }
});
test('bodyweight illustrations render finite positions throughout the movement',()=>{
 for(const exercise of Object.values(PLAN).flat()){
  for(let i=0;i<=40;i++){
   const {pts,support}=poseAt(exercise,i/40);
   for(const point of [...pts,...support.flat()])assert.ok(point.every(Number.isFinite),exercise[0]);
  }
 }
 assert.ok(exercisesFor('A').some(ex=>ex[0]==='squat' && ex[5]==='kg'));
 assert.ok(exercisesFor('A').some(ex=>ex[0]==='air-squat' && ex[5]==='reps'));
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
test('alerts use saved local days, a 15-minute window and one alert per scheduled time',()=>{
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
