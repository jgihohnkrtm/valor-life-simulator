'use strict';
let particles=[],skidMarks=[],shake=0,skidClock=0;
function emitImpact(o,strength,dx,dz){
  shake=Math.min(.22,strength*.012);
  let n=Math.min(28,Math.ceil(strength*2)),side=Math.sign(o.speed)||1,q=local(o,0,-2.1*side);
  for(let i=0;i<n;i++){
    let a=Math.random()*Math.PI*2,velocity=1.1+Math.random()*3.2,life=.25+Math.random()*.45;
    particles.push({x:q[0],y:.55+Math.random()*.15,z:q[1],vx:Math.cos(a)*velocity,vy:1+Math.random()*2.2,vz:Math.sin(a)*velocity,life,max:life,size:.035+Math.random()*.035,kind:'spark'});
  }
  playEffect('impact');
}
function emitSmoke(o,dt){
  if(o.condition>45||Math.random()>dt*8)return;
  let q=local(o,0,-1.7),life=1.3+Math.random();
  particles.push({x:q[0],y:.98,z:q[1],vx:.3,vy:.45,vz:.12,life,max:life,size:.13,kind:'smoke'});
}
function advanceEffects(dt){
  shake=Math.max(0,shake-dt*.65);
  for(let p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.kind==='spark')p.vy-=9.5*dt;else p.size+=dt*.13;if(p.y<.24)p.life=0;}
  particles=particles.filter(p=>p.life>0).slice(-160);
  for(let k of skidMarks)k.life-=dt;
  skidMarks=skidMarks.filter(k=>k.life>0).slice(-240);
}
function traceSkid(o,dt){
  skidClock+=dt;if(Math.abs(o.speed)<3||!o.brake||skidClock<.065)return;skidClock=0;
  for(let side of [-1,1]){let p=local(o,side*.91,1.43);skidMarks.push({x:p[0],z:p[1],yaw:o.yaw,len:Math.max(.18,Math.abs(o.speed)*.08),life:40});}
}
function drawEffects(p){
  for(let k of skidMarks)if(dist(k,p)<38)box(k.x,.245,k.z,.19,.006,k.len,matColor('#30363b',1),k.yaw);
  for(let k of particles){if(dist(k,p)>50)continue;
    if(k.kind==='spark')box(k.x,k.y,k.z,k.size,k.size*2.5,k.size,matColor('#ffd88a',8),k.life*8);
    else sphere(k.x,k.y,k.z,k.size,k.size*.75,k.size,matColor(k.life/k.max>.5?'#777c7e':'#9fa5a5',2),5);
  }
}
function playEffect(kind){
  if(!soundEnabled||!audioCtx)return;
  try{let o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type=kind==='horn'?'triangle':'sine';o.frequency.setValueAtTime(kind==='horn'?390:95,t);o.frequency.exponentialRampToValueAtTime(kind==='horn'?355:36,t+.18);g.gain.setValueAtTime(kind==='horn'?.065:.11,t);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.24);}catch(e){}
}
