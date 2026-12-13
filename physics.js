'use strict';
const solids=[],signalHeads=[];
let trafficSeconds=0;
function registerSolid(x,z,r,type){solids.push({x,z,r,type});}
function signalPhase(x,z,axis,t=trafficSeconds){
  let p=((t+(x+z)/24)%34+34)%34;
  let ends=[12,15,17,29,32,34], phase=ends.findIndex(e=>p<e);
  let colors=axis==='z'?['green','amber','red','red','red','red']:['red','red','red','green','amber','red'];
  let c=colors[phase],end=ends[phase];while(phase+1<6&&colors[phase+1]===c)end=ends[++phase];
  return {color:c,remaining:end-p+(phase===5&&colors[0]===c?(axis==='x'?17:0):0)};
}
function vehicleShape(o,x=o.x,z=o.z,yaw=o.yaw){return {x,z,yaw,hw:o.name==='SUV'?1.14:1.09,hd:2.30};}
function axes(q){return [[Math.cos(q.yaw),-Math.sin(q.yaw)],[Math.sin(q.yaw),Math.cos(q.yaw)]];}
function rectOverlap(a,b){
  if(Math.abs(a.x-b.x)>a.hw+a.hd+b.hw+b.hd||Math.abs(a.z-b.z)>a.hw+a.hd+b.hw+b.hd)return false;
  let aa=axes(a),bb=axes(b),dx=b.x-a.x,dz=b.z-a.z;
  for(let u of [...aa,...bb]){let projection=(q,ax)=>q.hw*Math.abs(ax[0][0]*u[0]+ax[0][1]*u[1])+q.hd*Math.abs(ax[1][0]*u[0]+ax[1][1]*u[1]);if(Math.abs(dx*u[0]+dz*u[1])>=projection(a,aa)+projection(b,bb))return false;}
  return true;
}
function circleRect(x,z,r,q){let dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw);return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-q.hw),Math.max(0,Math.abs(dx*s+dz*c)-q.hd))<r;}
function allVehicles(){return trafficOn?[...garageVehicles,...traffic]:garageVehicles;}
function vehicleHit(o,x=o.x,z=o.z,yaw=o.yaw,staticOnly=false){
  let q=vehicleShape(o,x,z,yaw),c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
  if(Math.abs(x)+c*q.hw+s*q.hd>limit||Math.abs(z)+s*q.hw+c*q.hd>limit)return {type:'Chegara'};
  for(let b of buildings)if(rectOverlap(q,{x:b.x,z:b.z,yaw:0,hw:b.w/2,hd:b.d/2}))return {type:'Bino'};
  for(let p of solids)if(Math.abs(p.x-x)<4&&Math.abs(p.z-z)<4&&circleRect(p.x,p.z,p.r,q))return p;
  if(!staticOnly)for(let v of allVehicles())if(v!==o&&Math.abs(v.x-x)<5&&Math.abs(v.z-z)<5&&rectOverlap(q,vehicleShape(v)))return {type:'Avtomobil',vehicle:v};
  return null;
}
function moveVehicle(o,dx,dz,yaw=o.yaw){
  let ox=o.x,oz=o.z,oy=o.yaw,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18),Math.ceil(Math.abs(yaw-oy)/.055)),hit=null;
  for(let i=1;i<=n;i++){let t=i/n,x=ox+dx*t,z=oz+dz*t,a=oy+(yaw-oy)*t;hit=vehicleHit(o,x,z,a);if(!hit&&pedestrians.some(p=>Math.abs(p.x-x)<5&&Math.abs(p.z-z)<5&&circleRect(p.x,p.z,.67,vehicleShape(o,x,z,a))))hit={type:'Piyoda'};if(hit)break;o.x=x;o.z=z;o.yaw=a;}
  return {distance:Math.hypot(o.x-ox,o.z-oz),hit};
}
function newVehicle(x,z,yaw,hex,name){return {x,z,yaw,color:color(hex),name,speed:0,condition:100,spin:0,steer:0,lights:false,turn:0,brake:false,impactTime:-10};}
function makeTraffic(){
  let items=[],colors=['#9bb8c7','#d5d9d4','#779a79','#c7aa69','#536981','#914d45'],names=['SUV','SEDAN','SPORT','TAXI'];
  for(let i=0;i<16;i++){let axis=i%2?'x':'z',dir=i%4<2?-1:1,road=roads[(Math.floor(i/4)+i%2)%5],pos=[-77,-26,25,76][Math.floor(i/4)],lane=road+(axis==='z'?-dir:dir)*3;
    let o=newVehicle(axis==='z'?lane:pos,axis==='z'?pos:lane,axis==='z'?(dir===-1?0:Math.PI):(dir===1?-Math.PI/2:Math.PI/2),colors[i%colors.length],names[i%4]);
    Object.assign(o,{axis,dir,road,cruise:7+((i*7)%4),speed:0});if(!vehicleHit(o,o.x,o.z,o.yaw,true)&&!garageVehicles.some(v=>rectOverlap(vehicleShape(o),vehicleShape(v)))&&!items.some(v=>rectOverlap(vehicleShape(o),vehicleShape(v))))items.push(o);
  }return items;
}
function nearestSignal(o){
  let axis=o.axis|| (Math.abs(Math.cos(o.yaw))>=Math.abs(Math.sin(o.yaw))?'z':'x'),dir=o.dir|| (axis==='z'?(Math.cos(o.yaw)>0?-1:1):(Math.sin(o.yaw)>0?-1:1)),side=axis==='z'?o.x:o.z;
  let road=o.road??roads.reduce((a,b)=>Math.abs(b-side)<Math.abs(a-side)?b:a);
  let ahead=roads.map(r=>({r,d:(r-o[axis])*dir})).filter(a=>a.d>=9.9).sort((a,b)=>a.d-b.d)[0];
  if(!ahead||Math.abs(side-road)>6.5)return null;
  return {...signalPhase(axis==='z'?road:ahead.r,axis==='z'?ahead.r:road,axis),distance:ahead.d,axis,dir};
}
function desiredNpcSpeed(o){
  let v=o.cruise,sg=nearestSignal(o),brake=gap=>Math.sqrt(2*4.8*Math.max(0,gap));
  if(sg&&sg.color!=='green')v=Math.min(v,brake(sg.distance-11.0));
  const ahead=(p,clearance,lateral)=>{let d=(p[o.axis]-o[o.axis])*o.dir,other=o.axis==='x'?'z':'x';if(d>0&&Math.abs(p[other]-o[other])<lateral)v=Math.min(v,brake(d-clearance));};
  for(let p of allVehicles())if(p!==o)ahead(p,5.6,2.33);
  if(!driving)ahead(player,4,1.85);for(let p of pedestrians)ahead(p,4,1.85);
  return v;
}
function stepTraffic(dt){
  for(let o of traffic){let desired=desiredNpcSpeed(o),old=o.speed;o.speed+=Math.max(-8*dt,Math.min(3*dt,desired-o.speed));o.speed=Math.max(0,o.speed);o.brake=o.speed<old-.01||desired<.05;
    let d=o.speed*dt*o.dir,n=o[o.axis]+d;
    if(Math.abs(n)>115.5){let x=o.axis==='x'?-o.dir*115:o.x,z=o.axis==='z'?-o.dir*115:o.z;if(!vehicleHit(o,x,z,o.yaw)){o.x=x;o.z=z;}else{o.speed=0;}continue;}
    if(!driving&&circleRect(player.x,player.z,.55,vehicleShape(o,o.axis==='x'?n:o.x,o.axis==='z'?n:o.z))){o.speed=0;o.brake=true;continue;}
    let result=moveVehicle(o,o.axis==='x'?d:0,o.axis==='z'?d:0);o.spin+=result.distance/.375;if(result.hit){o.speed=0;o.brake=true;}
  }
}
function drawSignalHeads(p){
  for(let h of signalHeads){if(Math.hypot(p.x-h.x,p.z-h.z)>(software?72:145))continue;let phase=signalPhase(h.jx,h.jz,h.axis).color;
    for(let [i,c,hex] of [[0,'red','#ff453b'],[1,'amber','#ffbc38'],[2,'green','#40ef89']]){
      let q=local(h,0,.235);box(q[0],4.98-i*.32,q[1],.34,.27,.065,phase===c?matColor(hex,8):color(c==='red'?'#562421':c==='amber'?'#57421c':'#153e30'),h.yaw);
    }
  }
}
