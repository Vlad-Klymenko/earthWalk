import {HTH_PLAZA as A,clipHTHPlaza} from './hth-plaza-data.js?v=7c84a2cce50c';
import {hthPoint,hthLocal} from './hth-data.js?v=7c84a2cce50c';
import {terrainHeight} from './terrain.js?v=7c84a2cce50c';

export function buildHTHPlaza({THREE,Batch,polygon,wallPanel,batchPipe,batchBeam,addCollider,world,style,groundPatches}){
 const stone=new Batch(),detail=new Batch();stone.base=detail.base=0;
 const P=(u,v,y)=>{const p=hthPoint(u,v);return[p.x,y,p.z];};
 const signed=r=>r.reduce((s,a,i)=>{const b=r[(i+1)%r.length];return s+a.x*b.z-b.x*a.z;},0);
 const edges=(points,fn)=>{const r=signed(points)<0?[...points].reverse():points;for(let i=0;i<r.length;i++)fn(r[i],r[(i+1)%r.length]);};
 const inside=(p,r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i].z>p.z)!==(r[j].z>p.z)&&p.x<(r[j].x-r[i].x)*(p.z-r[i].z)/(r[j].z-r[i].z)+r[i].x)hit=!hit;return hit;};
 const top=(points,heightAt,color,batch=stone)=>{
  const start=batch.positions.length;polygon(batch,points,0,color);
  for(let i=start;i<batch.positions.length;i+=3)batch.positions[i+1]=heightAt(batch.positions[i],batch.positions[i+2]);
 };
 const solid=(points,heightAt,color,walk=false)=>{
  const low=Math.min(...points.map(p=>terrainHeight(p.x,p.z)))-.16;
  top(points,heightAt,color);
  edges(points,(a,b)=>stone.quad([a.x,low,a.z],[a.x,heightAt(a.x,a.z),a.z],[b.x,heightAt(b.x,b.z),b.z],[b.x,low,b.z],color));
  addCollider({points,base:0,bottom:low,top:Math.max(...points.map(p=>heightAt(p.x,p.z))),topAt:heightAt,...(walk?{stepHeight:.24}:{})});
  if(walk)groundPatches.push({points,heightAt});
 };
 // Split on the fitted grade break so visible triangles and walking planes
 // agree. Neither the retained DEM nor any mapped footprint is modified.
 for(const part of A.parts)solid(part,A.heightAt,'#cec7b6',true);
 // Subtle original rectangular paving, clipped to the court's real outline.
 // Tiles are flat on each of the same two planes and use no photo textures.
 for(let v=9;v<98;v+=.8)for(let u=24+(Math.round((v-9)/.8)%2)*1.2;u<63;u+=2.4){
  let tile=A.uv;
  for(const [value,above,axis] of [[u+.015,true,0],[u+2.385,false,0],[v+.015,true,1],[v+.785,false,1]])tile=clipHTHPlaza(tile,value,above,axis);
  if(tile.length<3)continue;
  for(const side of [false,true]){const part=clipHTHPlaza(tile,45,side);if(part.length<3)continue;
   const n=Math.abs(Math.round(u*7+v*13))%4;
   top(part.map(p=>hthPoint(...p)),(x,z)=>A.heightAt(x,z)+.004,['#d7d0bd','#d3ccb9','#cec7b5','#dbd3bf'][n]);
  }
 }
 // The lawn occupies a distinct higher level, with a three-tread opening
 // in its western edge. Pale coping remains flush with the lawn walking top.
 solid(A.lawn.points,()=>A.lawn.height,'#d7d3c4',true);
 const centre=A.lawn.uv.reduce((a,p)=>[a[0]+p[0]/A.lawn.uv.length,a[1]+p[1]/A.lawn.uv.length],[0,0]);
 const inner=A.lawn.uv.map(p=>{const d=Math.hypot(p[0]-centre[0],p[1]-centre[1]);return hthPoint(p[0]+(centre[0]-p[0])*.48/d,p[1]+(centre[1]-p[1])*.48/d);});
 top(inner,()=>A.lawn.height+.006,'#7f9859');
 for(const s of A.steps){solid(s.points,()=>s.height,'#ded8c5',true);const a=s.points[0],b=s.points[3];batchPipe(detail,[a.x,s.height+.008,a.z],[b.x,s.height+.008,b.z],.012,'#8e9186');}
 for(const v of [21.05,24.95]){
  const a=P(43.35,v,A.floor+.9),b=P(45.3,v,A.lawn.height+.9);
  batchPipe(detail,a,b,.026,'#47534d');
  for(const p of [a,b]){const local=hthLocal({x:p[0],z:p[2]}),y=local.u<45?A.floor:A.lawn.height;batchPipe(detail,[p[0],y,p[2]],p,.024,'#47534d');}
  const points=[[43.35,v-.035],[45.3,v-.035],[45.3,v+.035],[43.35,v+.035]].map(p=>hthPoint(...p));
  addCollider({points,base:0,bottom:A.floor,top:A.lawn.height+.93});
 }
 // Narrow slotted drain at the foot of the lawn stair.
 for(let v=20.7;v<=25.3;v+=.11)batchBeam(detail,P(43.23,v,A.floor+.009),P(43.53,v,A.floor+.009),.016,'#58625a');
 for(const bed of A.beds){
  solid(bed.points,bed.heightAt,'#955e43');
  top(bed.points,(x,z)=>bed.heightAt(x,z)+.005,'#65594a',detail);
  const us=bed.uv.map(p=>p[0]),vs=bed.uv.map(p=>p[1]);
  for(let u=Math.min(...us)+.3;u<Math.max(...us);u+=.9)for(let v=Math.min(...vs)+.3;v<Math.max(...vs);v+=.9){
   if(![[-.3,0],[.3,0],[0,-.3],[0,.3]].every(([du,dv])=>inside(hthPoint(u+du,v+dv),bed.points)))continue;
   const p=hthPoint(u,v),y=bed.heightAt(p.x,p.z);
   for(let j=0;j<3;j++){const angle=j*Math.PI*2/3+u,dx=Math.cos(angle)*.28,dz=Math.sin(angle)*.28;
    const points=[P(u-.04,v,y),P(u+dx,v+dz,y+.35+.12*Math.sin(v)),P(u+.04,v,y)];detail.triangle(...points,'#748757');detail.triangle(...[...points].reverse(),'#667b50');}
  }
 }
 // Low-poly palms reproduce the photographed tall trunks and drooping
 // crowns. Positions/heights/species are visual fits, not a tree inventory.
 for(const [index,palm] of A.palms.entries()){
  const {u,v,h}=palm,p=hthPoint(u,v),base=palm.lawn?A.lawn.height:A.heightAt(p.x,p.z)+.29,crown=base+h;
  for(let j=0;j<5;j++)batchPipe(detail,P(u,v,base+h*j/5),P(u+.06*Math.sin(index),v,crown-h*(4-j)/5),.26-j*.012,j%2?'#7c7864':'#87816d');
  addCollider({x:p.x,z:p.z,radius:.29,base:0,bottom:base,top:crown});
  const soil=Array.from({length:12},(_,i)=>hthPoint(u+Math.cos(i*Math.PI/6)*.65,v+Math.sin(i*Math.PI/6)*.65));top(soil,()=>base+.008,'#695442',detail);
  for(let j=0;j<20;j++){
   const angle=j*Math.PI/10+index*.4,dx=Math.cos(angle),dz=Math.sin(angle),length=2.5+(j%3)*.32;
   const frond=t=>P(u+dx*length*t,v+dz*length*t,crown+(j%2?1.5:.8)*Math.sin(t*Math.PI)-(j%2?1.2:2)*t*t);
   for(let k=0;k<6;k++){
    const a=frond(k/6),b=frond((k+1)/6);batchBeam(detail,a,b,.018,'#647849');
    if(!k)continue;
    for(const side of [-1,1]){
     const t=k/6,mid=frond(t+.13),tip=frond(t+.16),w=(1-t*.75)*.85;
     tip[0]+=dz*w*side;tip[2]-=dx*w*side;tip[1]-=.35;
     detail.triangle(a,tip,mid,j%2?'#59753f':'#70894d');detail.triangle(mid,tip,a,'#58703e');
    }
   }
  }
 }
 // Timber slats follow the observed angular bench runs. Bodies have a
 // collision envelope; individual board gaps are visual only.
 for(const bench of A.benches){
  const [u,v]=bench.a,[eu,ev]=bench.b,length=Math.hypot(eu-u,ev-v),du=(eu-u)/length,dv=(ev-v)/length,nx=bench.back?dv:-dv,nv=bench.back?-du:du,seatRise=bench.back?.58:.45;
  const point=(t,s,y)=>P(u+du*t+nx*s,v+dv*t+nv*s,y);
  for(let t=.04;t<length;t+=.13){
   const p=hthPoint(u+du*t,v+dv*t),y=A.heightAt(p.x,p.z)+seatRise;
   batchBeam(detail,point(t,-.45,y),point(t,.1,y),.055,'#99724d');
   if(bench.back)batchBeam(detail,point(t,.1,y+.06),point(t,.5,y+.62),.055,'#896344');
  }
  const ring=[[0,-.5],[length,-.5],[length,.55],[0,.55]].map(([t,s])=>hthPoint(u+du*t+nx*s,v+dv*t+nv*s));
  const lo=Math.min(...ring.map(p=>A.heightAt(p.x,p.z)));
  for(const t of [.25,length-.25]){const p=hthPoint(u+du*t,v+dv*t);batchBeam(detail,point(t,-.3,A.heightAt(p.x,p.z)),point(t,-.3,A.heightAt(p.x,p.z)+seatRise-.02),.045,'#48534b');}
  addCollider({points:ring,base:0,bottom:lo,top:Math.max(...ring.map(p=>A.heightAt(p.x,p.z)))+(bench.back?1.25:.52)});
 }
 for(const [u,v] of A.lights){const p=hthPoint(u,v),y=A.heightAt(p.x,p.z);batchPipe(detail,P(u,v,y),P(u,v,y+4.6),.045,'#414d47');batchBeam(detail,P(u-.3,v,y+4.6),P(u+.3,v,y+4.6),.07,'#37433e');addCollider({x:p.x,z:p.z,radius:.065,base:0,bottom:y,top:y+4.7});}
 world.add(stone.mesh(style('#ffffff',{vertexColors:true})),detail.mesh(style('#ffffff',{vertexColors:true})));
}
