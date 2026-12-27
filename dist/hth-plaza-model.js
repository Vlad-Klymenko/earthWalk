import {HTH_LOWER_TERRACES as L} from './hth-lower-terraces.js?v=1651a6eeda44';
import {HTH_PLAZA as A,clipHTHPlaza} from './hth-plaza-data.js?v=1651a6eeda44';
import {hthPoint,hthLocal} from './hth-data.js?v=1651a6eeda44';
import {terrainHeight} from './terrain.js?v=1651a6eeda44';

export function buildHTHPlaza({THREE,Batch,polygon,wallPanel,batchPipe,batchBeam,addCollider,world,style,groundPatches}){
 const stone=new Batch(),detail=new Batch();stone.base=detail.base=0;
 const P=(u,v,y)=>{const p=hthPoint(u,v);return[p.x,y,p.z];};
 const signed=r=>r.reduce((s,a,i)=>{const b=r[(i+1)%r.length];return s+a.x*b.z-b.x*a.z;},0);
 const edges=(points,fn)=>{const r=signed(points)<0?[...points].reverse():points;for(let i=0;i<r.length;i++)fn(r[i],r[(i+1)%r.length]);};
 const inside=(p,r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i].z>p.z)!==(r[j].z>p.z)&&p.x<(r[j].x-r[i].x)*(p.z-r[i].z)/(r[j].z-r[i].z)+r[i].x)hit=!hit;return hit;};
 const top=(points,heightAt,color,batch=stone)=>{
  const start=batch.positions.length;polygon(batch,points,0,color);
  // Clipping can leave collinear boundary vertices. Drop zero-area caps
  // before Float32 conversion can turn their normals into arbitrary faces.
  for(let i=batch.positions.length-9;i>=start;i-=9){
   const p=batch.positions,cross=(p[i+3]-p[i])*(p[i+8]-p[i+2])-(p[i+5]-p[i+2])*(p[i+6]-p[i]);
   if(Math.abs(cross)<1e-7){batch.positions.splice(i,9);batch.colors.splice(i,9);batch.uvs.splice(i/3*2,6);}
  }
  for(let i=start;i<batch.positions.length;i+=3)batch.positions[i+1]=heightAt(batch.positions[i],batch.positions[i+2]);
 };
 const solid=(points,heightAt,color,walk=false,wallOffset=0)=>{
  const low=Math.min(...points.map(p=>terrainHeight(p.x,p.z)))-.16;
  top(points,heightAt,color);
  edges(points,(a,b)=>{const length=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/length*wallOffset,nz=-(b.x-a.x)/length*wallOffset;
   stone.quad([a.x+nx,low,a.z+nz],[a.x+nx,heightAt(a.x,a.z),a.z+nz],[b.x+nx,heightAt(b.x,b.z),b.z+nz],[b.x+nx,low,b.z+nz],color);
  });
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
  solid(bed.points,bed.heightAt,'#955e43',false,.006);
  top(bed.points,(x,z)=>bed.heightAt(x,z)+.005,'#65594a',detail);
  const us=bed.uv.map(p=>p[0]),vs=bed.uv.map(p=>p[1]);
  for(let u=Math.min(...us)+.3;u<Math.max(...us);u+=.9)for(let v=Math.min(...vs)+.3;v<Math.max(...vs);v+=.9){
   if(![[-.3,0],[.3,0],[0,-.3],[0,.3]].every(([du,dv])=>inside(hthPoint(u+du,v+dv),bed.points)))continue;
   const p=hthPoint(u,v),y=bed.heightAt(p.x,p.z);
   for(let j=0;j<3;j++){const angle=j*Math.PI*2/3+u,dx=Math.cos(angle)*.28,dz=Math.sin(angle)*.28;
    const points=[P(u-.04,v,y),P(u+dx,v+dz,y+.35+.12*Math.sin(v)),P(u+.04,v,y)];detail.triangle(...points,'#748757');detail.triangle(...[...points].reverse(),'#667b50');}
  }
 }
 // Lower northern lawn: the former rectangular high-paving edge is trimmed
 // to make space for separate levels. All transition triangles share their
 // exact affine height function with walking and solid collision geometry.
 for(const tri of [...L.upper.triangles,...L.bank])solid(tri.points,tri.heightAt,L.bank.includes(tri)?'#758365':'#d0c9b7',true);
 solid(L.lawn.points,()=>L.lawn.height,'#dbd7c8',true);
 const lc=L.lawn.uv.reduce((a,p)=>[a[0]+p[0]/L.lawn.uv.length,a[1]+p[1]/L.lawn.uv.length],[0,0]);
 top(L.lawn.uv.map(p=>{const d=Math.hypot(p[0]-lc[0],p[1]-lc[1]);return hthPoint(p[0]+(lc[0]-p[0])*.6/d,p[1]+(lc[1]-p[1])*.6/d);}),()=>L.lawn.height+.006,'#819960');
 solid(L.lowerLanding.points,()=>L.lowerLanding.height,'#dfdacb',true);
 for(const s of L.steps){solid(s.points,()=>s.height,'#dfdacb',true);const a=s.points[0],b=s.points[1];batchPipe(detail,[a.x,s.height+.008,a.z],[b.x,s.height+.008,b.z],.012,'#8b9185');}
 // Paired dark handrails follow the eastern stair seen in the photographs.
 for(const u of [59.08,62.92]){
  const a=P(u,5.7,L.lawn.height+.9),b=P(u,8.8,56.24+.9);
  batchPipe(detail,a,b,.026,'#4b5850');
  for(const p of [a,b])batchPipe(detail,[p[0],p[1]-.9,p[2]],p,.024,'#4b5850');
  addCollider({points:[[u-.035,5.7],[u+.035,5.7],[u+.035,8.8],[u-.035,8.8]].map(p=>hthPoint(...p)),base:0,bottom:L.lawn.height,top:57.17});
 }
 // The thin metal skin sits just outside the underlying retaining face.
 solid(L.bed.points,()=>L.bed.height,'#995e42',false,.006);top(L.bed.points,()=>L.bed.height+.005,'#665b47',detail);
 const layerAt=(u,v)=>{
  const p=hthPoint(u,v);if(inside(p,L.bed.points))return L.bed.height;
  const tri=L.bank.find(t=>inside(p,t.points));return tri?tri.heightAt(p.x,p.z):null;
 };
 // Small clumps, narrow leaves and young trees reproduce the photographed
 // planted separation. Species, counts and planting positions are fitted.
 for(let u=39.4;u<63;u+=.72)for(let v=-6;v<8.4;v+=.72){
  const y=layerAt(u,v);if(y===null||![[.23,0],[-.23,0],[0,.23],[0,-.23]].every(([du,dv])=>layerAt(u+du,v+dv)!==null))continue;
  for(let k=0;k<4;k++){
   const angle=k*Math.PI/2+u,dx=Math.cos(angle)*.25,dv=Math.sin(angle)*.25,h=.28+.22*(.5+.5*Math.sin(u*3+v));
   const q=[P(u-.025,v,y),P(u+dx,v+dv,y+h),P(u+.025,v,y)];detail.triangle(...q,'#829562');detail.triangle(...[...q].reverse(),'#718254');
  }
 }
 for(const [index,t] of L.trees.entries()){
  const y=layerAt(t.u,t.v);if(y===null)continue;
  const p=hthPoint(t.u,t.v),tip=P(t.u+.18,t.v,y+t.h);
  batchPipe(detail,P(t.u,t.v,y),tip,.075,'#897960');addCollider({x:p.x,z:p.z,radius:.1,base:0,bottom:y,top:y+t.h});
  for(let k=0;k<7;k++){
   const a=k*2.4+index,h=y+t.h*(.45+k*.065),end=P(t.u+Math.cos(a)*.75,t.v+Math.sin(a)*.75,h+.5);
   batchBeam(detail,P(t.u,t.v,h),end,.024,'#8a7c65');
   // Faceted, open narrow-leaf clusters, not solid canopy balls.
   for(let j=0;j<9;j++){
    const angle=j*2.4+k,dx=Math.cos(angle)*.55,dz=Math.sin(angle)*.55,dy=Math.sin(j*1.7)*.55;
    const q=[[end[0],end[1]+dy,end[2]],[end[0]+dx,end[1]+dy+.3,end[2]+dz],[end[0]+dx*.35-.09,end[1]+dy+.06,end[2]+dz*.35+.04]];
    detail.triangle(...q,k%2?'#70865f':'#879975');detail.triangle(...[...q].reverse(),'#6b805b');
   }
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
