import {HTH_ROOF_TERRACE as R} from './hth-roof-terrace-data.js?v=1651a6eeda44';
import {hthPoint} from './hth-data.js?v=1651a6eeda44';
import {clipHTHPlaza} from './hth-plaza-data.js?v=1651a6eeda44';

export function buildHTHRoofTerrace({THREE,Batch,polygon,wallPanel,batchPipe,batchBeam,addCollider,world,style}){
 const solid=new Batch(),clear=new Batch();solid.base=clear.base=0;
 const P=(u,v,y)=>{const p=hthPoint(u,v);return[p.x,y,p.z];};
 const inside=(p,r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i].z>p.z)!==(r[j].z>p.z)&&p.x<(r[j].x-r[i].x)*(p.z-r[i].z)/(r[j].z-r[i].z)+r[i].x)hit=!hit;return hit;};
 const top=(points,y,color)=>{
  const start=solid.positions.length;polygon(solid,points,y,color);
  for(let i=solid.positions.length-9;i>=start;i-=9){const p=solid.positions,c=(p[i+3]-p[i])*(p[i+8]-p[i+2])-(p[i+5]-p[i+2])*(p[i+6]-p[i]);if(Math.abs(c)<1e-7){solid.positions.splice(i,9);solid.colors.splice(i,9);solid.uvs.splice(i/3*2,6);}}
 };
 const box=(uv,bottom,height,color,capped=true)=>{
  const points=uv.map(p=>hthPoint(...p));if(capped)top(points,height,color);
  for(let i=0;i<points.length;i++)wallPanel(solid,points[i],points[(i+1)%points.length],bottom,height,color);
  return points;
 };
 // Pale rectangular paving follows the photo's running joints. It is
 // clipped to the actual northern roof apron, never through the tower.
 for(const ring of R.north)for(let v=0;v<10;v+=.6)for(let u=-3+(Math.round(v/.6)%2)*.6;u<28;u+=1.2){
  let cell=ring;for(const [n,above,axis] of [[u+.008,true,0],[u+1.192,false,0],[v+.008,true,1],[v+.592,false,1]])cell=clipHTHPlaza(cell,n,above,axis);
  if(cell.length>=3)top(cell.map(p=>hthPoint(...p)),R.floor+.003,['#c9c3af','#d0c9b6','#d6cebb'][Math.abs(Math.round(u*7+v*5))%3]);
 }
 for(const {a,b} of R.guards){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len,count=Math.max(1,Math.ceil(len/1.45));
  // Base shoe and thin top cap: the dark terrace cylinders in the source
  // are separate lights, not thick balustrade uprights.
  batchBeam(solid,[a.x,R.floor+.055,a.z],[b.x,R.floor+.055,b.z],.075,'#9ba8a0');
  batchBeam(solid,[a.x,R.guardTop,a.z],[b.x,R.guardTop,b.z],.018,'#9eada6');
  for(let j=0;j<count;j++){
   const t0=j/count+.009/len,t1=(j+1)/count-.009/len;
   const c={x:a.x+dx*t0,z:a.z+dz*t0},d={x:a.x+dx*t1,z:a.z+dz*t1};
   wallPanel(clear,c,d,R.floor+.09,R.guardTop-.02,'#c2d9d0');
   // Small exposed foot clamps in the clear panels.
   for(const t of [t0+(t1-t0)*.18,t0+(t1-t0)*.82]){
    const x=a.x+dx*t,z=a.z+dz*t;
    const plate=(along,across)=>[x+dx/len*along+nx*across,R.floor+.09,z+dz/len*along+nz*across];
    solid.quad(plate(-.06,-.08),plate(.06,-.08),plate(.06,.08),plate(-.06,.08),'#a8b1a8');
   }
  }
  addCollider({points:[{x:a.x+nx*.025,z:a.z+nz*.025},{x:b.x+nx*.025,z:b.z+nz*.025},{x:b.x-nx*.025,z:b.z-nz*.025},{x:a.x-nx*.025,z:a.z-nz*.025}],base:0,bottom:R.floor,top:R.guardTop+.02});
 }
 // Bounded north planting, with pale concrete curb and gravel mulch.
 const bed=R.bed;box(bed.uv,R.floor,bed.curbTop,'#d6d7ca',false);
 const inset=bed.uv.map(([u,v],i)=>[u+(i===0||i===3?.10:-.10),v+(i<2?.10:-.10)]),soil=inset.map(p=>hthPoint(...p));
 top(soil,bed.soil,'#a49f8b');
 // A real opening in the coping exposes the recessed gravel surface.
 polygon(solid,bed.points,bed.curbTop,'#d6d7ca',[soil]);
 for(let i=0;i<soil.length;i++)wallPanel(solid,soil[(i+1)%soil.length],soil[i],bed.soil,bed.curbTop,'#bbc0af');
 addCollider({points:bed.points,base:0,bottom:R.floor,top:bed.curbTop});
 for(let u=1.25;u<22.5;u+=.36)for(let v=.55;v<1.8;v+=.32){
  const p=hthPoint(u,v);if(!inside(p,soil))continue;
  const y=bed.soil+.009,r=.045+.015*Math.sin(u*19+v*11),c=(Math.round(u*13+v*7)%2)?'#b5b09a':'#827f6b';
  const a=P(u-r,v,y),b=P(u,v-r,y),d=P(u,v+r,y),e=P(u+r,v,y),tip=P(u,v,y+.035);
  solid.triangle(a,tip,b,c);solid.triangle(b,tip,e,c);solid.triangle(e,tip,d,c);solid.triangle(d,tip,a,c);
 }
 for(let u=1.6;u<22.3;u+=.85){
  const v=1.06+.16*Math.sin(u*2),y=bed.soil;
  for(let j=0;j<6;j++){
   const angle=j*2.4+u,dx=Math.cos(angle)*.2,dz=Math.sin(angle)*.2,height=.18+.16*(.5+.5*Math.sin(u+j));
   const q=[P(u-.035,v,y),P(u+dx,v+dz,y+height),P(u+.035,v,y)];solid.triangle(...q,j%2?'#71825b':'#8b9473');solid.triangle(...[...q].reverse(),'#71825b');
  }
 }
 for(const lamp of R.lights){
  batchPipe(solid,P(lamp.u,lamp.v,bed.soil),P(lamp.u,lamp.v,R.floor+.95),.095,'#424b45');
  batchPipe(solid,P(lamp.u,lamp.v,R.floor+.86),P(lamp.u,lamp.v,R.floor+.89),.098,'#b0a58b');
 }
 // Photo-supported picnic tables: timber slats and pale inclined supports.
 // Three placements/dimensions are fitted; this is no surveyed inventory.
 for(const {u,v} of R.tables){
  for(const [offset,width,height] of [[0,.82,.74],[-.78,.36,.43],[.78,.36,.43]]){
   const boards=Math.round(width/.1);
   for(let j=0;j<boards;j++){const centre=v+offset-width/2+(j+.5)*width/boards;
    box([[u-1.4,centre-.043],[u+1.4,centre-.043],[u+1.4,centre+.043],[u-1.4,centre+.043]],R.floor+height-.065,R.floor+height,j%2?'#8c7051':'#9c805e');
   }
  }
  for(const du of [-.98,.98])batchBeam(solid,P(u+du,v-.94,R.floor+.375),P(u+du,v+.94,R.floor+.375),.035,'#cbd0c0');
  for(const du of [-.98,.98])for(const side of [-1,1]){
   const q=[[v+side*.89,R.floor],[v+side*.69,R.floor],[v+side*.26,R.floor+.72],[v+side*.47,R.floor+.72]];
   if(q.reduce((s,p,i)=>{const n=q[(i+1)%q.length];return s+p[0]*n[1]-n[0]*p[1];},0)<0)q.reverse();
   const a=q.map(([vv,y])=>P(u+du-.09,vv,y)),b=q.map(([vv,y])=>P(u+du+.09,vv,y));
   solid.quad(...a,'#d6d9cc');solid.quad(...[...b].reverse(),'#d6d9cc');
   for(let i=0;i<4;i++)solid.quad(a[i],b[i],b[(i+1)%4],a[(i+1)%4],'#c3c8ba');
  }
  addCollider({points:[[u-1.4,v-1],[u+1.4,v-1],[u+1.4,v+1],[u-1.4,v+1]].map(p=>hthPoint(...p)),base:0,bottom:R.floor,top:R.floor+.74});
 }
 const opaque=solid.mesh(style('#ffffff',{vertexColors:true}));opaque.name='HTH L8 terrace details';
 const glazing=clear.mesh(style('#ffffff',{vertexColors:true,transparent:true,opacity:.24,depthWrite:false,side:THREE.DoubleSide,roughness:.18,metalness:.05}));glazing.name='HTH L8 clear balustrade';glazing.castShadow=false;
 world.add(opaque,glazing);
}
