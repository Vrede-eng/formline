'use strict';

// Reuse the program's joint geometry for both the stills and the moving form guide.
function drawMovement(canvas,exercise,t,thumbnail=false){
  const id=exercise[0];
  const {pts,support}=poseAt(exercise,t);
  const [head,shoulder,elbow,hand,hip,knee,foot]=pts;
  const ctx=canvas.getContext('2d');
  const ink='#182d51',mid='#345075',blue='#245ce8',light='#628fff',skin='#dd956e';
  const shift=([x,y],dx,dy)=>[x+dx,y+dy];
  const lerp=([x,y],[u,v],p)=>[x+(u-x)*p,y+(v-y)*p];
  function circle(p,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);ctx.fill();
  }
  function limb(a,b,r,s,color){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const offset=(p,d)=>shift(p,d*Math.sin(angle),-d*Math.cos(angle));
    ctx.fillStyle=color;ctx.beginPath();
    ctx.moveTo(...offset(a,r));ctx.lineTo(...offset(b,s));
    ctx.lineTo(...offset(b,-s));ctx.lineTo(...offset(a,-r));ctx.fill();
    circle(a,r,color);circle(b,s,color);
  }
  const bar=(a,b,r,color)=>limb(a,b,r,r,color);
  function shoe(p,sign){
    const toe=shift(p,17*sign,id==='plank'?10:3);
    limb(p,toe,6,4,ink);
    bar(shift(p,0,6),shift(toe,0,4),1.4,blue);
  }
  function leg(a,b,c,far=false){
    const color=far?mid:ink;
    limb(a,b,13,7.5,color);
    limb(b,c,7.5,4.5,color);
    limb(lerp(b,c,.25),c,8.3,4.5,color);
    bar(lerp(a,b,.16),lerp(a,b,.65),2,far?'#45628b':'#415679');
  }
  ctx.save();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(thumbnail){
    const points=pts.concat(support.flat());
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const cx=(Math.max(...xs)+Math.min(...xs))/2;
    const top=Math.min(...ys)-16,bottom=Math.max(...ys)+9;
    const scale=canvas.width/(Math.max(Math.max(...xs)-Math.min(...xs)+28,bottom-top)+35);
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.scale(scale,scale);
    ctx.translate(-cx,-(top+bottom)/2);
  }else{
    ctx.scale(canvas.width/540,canvas.height/280);
  }
  bar([73,255],[467,255],1.4,'#cbd6e9');
  if(id==='step'){ctx.fillStyle='#8ca2c7';ctx.fillRect(292,219,89,34)}
  if((id==='row'||id==='pack-row')){
    bar([124,209],[205,209],5,mid);
    for(const x of [136,193])bar([x,212],[x,251],3.5,'#7b93b8');
  }
  if(id==='pulldown'){
    bar([290,23],hand,1.5,'#859ab9');bar([275,23],[305,23],3,mid);
    bar([229,210],[293,210],5,mid);bar([261,213],[261,249],4,'#7b93b8');
  }
  if(id==='step'||id==='rev-lunge') {
    leg(...support[0].slice(0,3),true);
    shoe(support[0][2],1);
  }else if((id==='row'||id==='pack-row'))bar(...support[0],5.5,'#b17659');
  else if(id==='bug'){
    leg(...support[1],true);
    bar(support[0][0],support[0][2],5.5,'#b17659');
  }else{
    const dx=['floor','bridge','plank'].includes(id)?-8:7;
    leg(hip,shift(knee,dx,0),shift(foot,dx,0),true);
    shoe(shift(foot,dx,0),['row','plank'].includes(id)?-1:1);
  }
  leg(hip,knee,foot);
  if(id!=='bug')shoe(foot,['row','plank'].includes(id)?-1:1);
  else bar(foot,shift(foot,0,-13),4,ink);
  bar(head,shoulder,7,skin);
  limb(lerp(shoulder,hip,.85),hip,13,14,ink);
  limb(shoulder,lerp(shoulder,hip,.70),16,12,blue);
  limb(lerp(shoulder,hip,.63),lerp(shoulder,hip,.78),12,14,blue);
  bar(lerp(shoulder,hip,.40),lerp(shoulder,hip,.74),2,light);
  ctx.save();
  ctx.translate(...head);
  ctx.rotate(Math.atan2(shoulder[1]-head[1],shoulder[0]-head[0])-Math.PI/2);
  if(['row','plank'].includes(id))ctx.scale(-1,1);
  circle([0,0],13,skin);
  limb([9,-1],[11,6],5,3,skin);
  limb([-5,-7],[6,-10],10,6,ink);
  limb([-9,-7],[-10,5],7,5,ink);
  circle([-3,1],3,'#f2b08c');
  ctx.restore();
  limb(shoulder,elbow,7.5,5,skin);
  limb(shoulder,lerp(shoulder,elbow,.32),9,8,light);
  limb(elbow,hand,5.5,3.7,skin);
  if(['floor','row','squat','hinge','press','pulldown','step'].includes(id)){
    bar(shift(hand,-10,0),shift(hand,10,0),3.5,mid);
    if(id!=='pulldown')for(const dx of [-9,9])bar(shift(hand,dx,-6),shift(hand,dx,6),3.5,ink);
  }
  circle(hand,5,skin);
  ctx.restore();
}
