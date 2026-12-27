import {HTH_PARTS} from './hth-parts.js?v=00f351f3a006';
import {HTH_LEVELS,HTH_PLAN,HTH_COLUMNS,HTH_BRIDGE} from './hth-data.js?v=00f351f3a006';
import {terrainHeight} from './terrain.js?v=00f351f3a006';

// Dependency injection lets the real renderer be exercised without a DOM or
// WebGL session. All Y coordinates here are absolute planned AHD levels.
export function buildHealthTranslationHub({THREE,Batch,polygon,wallPanel,batchPipe,batchBeam,addCollider,world,style}){
 const pale=new Batch(),glass=new Batch(),metal=new Batch(),roof=new Batch();
 for(const batch of [pale,glass,metal,roof])batch.base=0;
 const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.z-b.x*a.z;},0);
 const ordered=p=>signed(p)<0?[...p].reverse():p;
 const edges=(p,fn)=>{const r=ordered(p);for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],length=Math.hypot(b.x-a.x,b.z-a.z);if(length>.05)fn(a,b,length);}};
 const cap=(parts,y,color,down=false)=>{for(const p of parts)polygon(roof,p.points,y,color,p.holes,down);};
 const collider=(p,bottom,top)=>addCollider({points:p.points,holes:p.holes,base:0,bottom,top});
 const hood=(a,b,len,start,width,low,high)=>{
  const h=high-low,dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  const P=(x,y,d)=>[a.x+dx*(start+x)+dz*d,low+y,a.z+dz*(start+x)-dx*d];
  const outer=[[0,0],[width,0],[width,h],[0,h]];
  const inner=[[Math.min(.85,width*.3),.15],[width-.15,.15],[width-.15,h-.25],[.58,h-.25],[.35,h-.31],[.22,h-.46],[.2,h-.68]];
  const depth=y=>.14+.85*y/h,all=[...outer,...inner];
  const triangles=THREE.ShapeUtils.triangulateShape(outer.map(p=>new THREE.Vector2(...p)),[inner.map(p=>new THREE.Vector2(...p))]);
  for(const t of triangles){const q=t.map(i=>P(...all[i],depth(all[i][1])));pale.triangle(q[2],q[1],q[0],'#e5e5d9');}
  // Inner reveals and outer closures give the hood actual depth and shadow.
  for(const [ring,isHole] of [[outer,false],[inner,true]])for(let i=0;i<ring.length;i++){
   const p=ring[i],q=ring[(i+1)%ring.length],v=[P(...p,depth(p[1])),P(...q,depth(q[1])),P(...q,-.1),P(...p,-.1)];
   pale.quad(...(isHole?v.reverse():v),isHole?'#ccd0c6':'#dddcd0');
  }
 };
 const facade=(parts,levels)=>{
  for(const p of parts)edges(p.points,(a,b,len)=>{
   wallPanel(glass,a,b,levels[0],levels.at(-1),'#567174',-.13);
   const count=Math.max(1,Math.round(len/3.25)),width=len/count;
   for(let row=0;row<levels.length-1;row++){
    const lo=levels[row],hi=levels[row+1];
    for(let j=0;j<count;j++){
     if(width<1.1){wallPanel(pale,a,b,lo,hi,'#deded2',.1);continue;}
     hood(a,b,len,j*width,width,lo,hi);
     const t=(j+.57)/count;
     wallPanel(metal,a,b,lo+.12,hi-.25,'#97a9a7',-.105,t-.018/len,t+.018/len);
    }
   }
  });
 };
 // Recessed, closed ground lobby. The opaque plinth meets the existing DEM;
 // no undocumented flat plane overwrites the sloping public footways.
 for(const p of HTH_PARTS.ground){
  edges(p.points,(a,b,len)=>{
   const low=Math.min(terrainHeight(a.x,a.z),terrainHeight(b.x,b.z))-.2;
   wallPanel(pale,a,b,low,HTH_PLAN.groundRL,'#a5a697');
   wallPanel(glass,a,b,HTH_PLAN.groundRL,65.2,'#435e60');
   wallPanel(metal,a,b,60.7,60.85,'#8e9b96',.02);
   for(let x=0;x<len;x+=1.65)wallPanel(metal,a,b,HTH_PLAN.groundRL,65.2,'#aebbb4',.04,x/len,Math.min(1,(x+.07)/len));
  });
  collider(p,Math.min(...p.points.map(p=>terrainHeight(p.x,p.z)))-.2,65.2);
 }
 facade(HTH_PARTS.main,HTH_LEVELS.slice(2,9));
 facade(HTH_PARTS.wing,HTH_LEVELS.slice(2,7));
 facade(HTH_PARTS.lowerTower,HTH_LEVELS.slice(6,9));
 facade(HTH_PARTS.tower,[...HTH_LEVELS.slice(8,15),HTH_PLAN.topRL]);
 for(const p of HTH_PARTS.main){collider(p,64.8,92.9);edges(p.points,(a,b)=>{
  wallPanel(pale,a,b,64.8,65.2,'#dcded1',.05);
  wallPanel(glass,a,b,92.9,93.8,'#9aacaa');
  wallPanel(metal,a,b,93.76,93.82,'#c3cec5',.02);
 });}
 for(const p of HTH_PARTS.wing){collider(p,64.8,83.2);edges(p.points,(a,b)=>{
  wallPanel(pale,a,b,64.8,65.2,'#dcded1',.05);
  wallPanel(glass,a,b,83.2,84.2,'#9aacaa');
  wallPanel(metal,a,b,84.16,84.22,'#c3cec5',.02);
 });}
 for(const p of HTH_PARTS.lowerTower)collider(p,83.2,92.9);
 for(const p of HTH_PARTS.tower)collider(p,92.9,125.07);
 cap(HTH_PARTS.main,64.8,'#babfb3',true);cap(HTH_PARTS.wing,64.8,'#babfb3',true);
 cap(HTH_PARTS.terrace,92.9,'#b5b7a6');cap(HTH_PARTS.wingRoof,83.2,'#aeb4a7');
 cap(HTH_PARTS.tower,HTH_PLAN.roofFFL,'#aab2a7');
 for(const p of HTH_PARTS.tower)edges(p.points,(a,b,len)=>{
  wallPanel(pale,b,a,HTH_PLAN.roofFFL,HTH_PLAN.topRL,'#c2c8bb',.22);
  const nx=(b.z-a.z)/len,nz=-(b.x-a.x)/len,y=HTH_PLAN.topRL;
  pale.quad([a.x,y,a.z],[a.x-nx*.22,y,a.z-nz*.22],[b.x-nx*.22,y,b.z-nz*.22],[b.x,y,b.z],'#d6d9ce');
 });
 for(const p of HTH_COLUMNS){const low=Math.min(...Array.from({length:16},(_,i)=>terrainHeight(p.x+Math.cos(i*Math.PI/8)*.43,p.z+Math.sin(i*Math.PI/8)*.43)))-.12;batchPipe(pale,[p.x,low,p.z],[p.x,64.8,p.z],.42,'#d3d6c9');addCollider({x:p.x,z:p.z,radius:.43,base:0,bottom:low,top:64.8});}
 // Enclosed campus bridge. Exterior-only map: no invented interior route.
 const br=HTH_BRIDGE,dx=br.b.x-br.a.x,dz=br.b.z-br.a.z,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
 const B=(t,y,s)=>[br.a.x+dx*t+nx*s,y,br.a.z+dz*t+nz*s],floor=t=>br.westFloor+(br.eastFloor-br.westFloor)*t,w=br.width/2;
 pale.quad(B(0,floor(0),-w),B(1,floor(1),-w),B(1,floor(1),w),B(0,floor(0),w),'#bcc7c0');
 pale.quad(B(0,floor(0)-.498,w),B(1,floor(1)-.498,w),B(1,floor(1)-.498,-w),B(0,floor(0)-.498,-w),'#aebbb4');
 pale.quad(B(0,br.roof,-w),B(1,br.roof,-w),B(1,br.roof,w),B(0,br.roof,w),'#c4cec5');
 for(const side of [-1,1]){
  const s=side*w;
  const face=[B(0,floor(0),s),B(0,br.roof,s),B(1,br.roof,s),B(1,floor(1),s)];glass.quad(...(side===1?face:face.reverse()),'#66817f');
  const fascia=[B(0,floor(0)-.498,s),B(0,floor(0),s),B(1,floor(1),s),B(1,floor(1)-.498,s)];pale.quad(...(side===1?fascia:fascia.reverse()),'#bbc5bc');
  batchBeam(metal,B(0,floor(0)+.15,s),B(1,floor(1)+.15,s),.1,'#adbcb6');batchBeam(metal,B(0,br.roof-.1,s),B(1,br.roof-.1,s),.1,'#adbcb6');
  for(let i=0;i<10;i++){const a=i/10,b=(i+1)/10;batchBeam(metal,B(a,i%2?br.roof-.2:floor(a)+.22,s),B(b,i%2?floor(b)+.22:br.roof-.2,s),.075,'#bac8c1');}
 }
 const bridgePoints=[B(0,0,-w),B(1,0,-w),B(1,0,w),B(0,0,w)].map(p=>({x:p[0],z:p[2]}));
 addCollider({points:bridgePoints,base:0,bottom:br.soffit,top:br.roof});
 world.add(pale.mesh(style('#ffffff',{vertexColors:true})),glass.mesh(style('#ffffff',{vertexColors:true,metalness:.35,roughness:.25})),metal.mesh(style('#ffffff',{vertexColors:true,metalness:.55,roughness:.4})),roof.mesh(style('#ffffff',{vertexColors:true})));
}
