import {HTH_ENTRY,HTH_ENTRY_STEPS} from './hth-entry-data.js?v=2bef74558025';
import {HTH_PARTS} from './hth-parts.js?v=2bef74558025';
import {HTH_LEVELS,HTH_PLAN,HTH_COLUMNS,HTH_BRIDGE,hthFacadeStyle,hthPoint} from './hth-data.js?v=2bef74558025';
import {terrainHeight} from './terrain.js?v=2bef74558025';

// Dependency injection lets the real renderer be exercised without a DOM or
// WebGL session. All Y coordinates here are absolute planned AHD levels.
export function buildHealthTranslationHub({THREE,Batch,polygon,wallPanel,batchPipe,batchBeam,addCollider,world,style,groundPatches=[]}){
 const pale=new Batch(),glass=new Batch(),metal=new Batch(),roof=new Batch(),doorGlass=new Batch();
 for(const batch of [pale,glass,metal,roof,doorGlass])batch.base=0;
 const signed=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.z-b.x*a.z;},0);
 const ordered=p=>signed(p)<0?[...p].reverse():p;
 const edges=(p,fn)=>{const r=ordered(p);for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],length=Math.hypot(b.x-a.x,b.z-a.z);if(length>.05)fn(a,b,length);}};
 const cap=(parts,y,color,down=false)=>{for(const p of parts)polygon(roof,p.points,y,color,p.holes,down);};
 const collider=(p,bottom,top)=>addCollider({points:p.points,holes:p.holes,base:0,bottom,top});
 const hood=(a,b,len,start,width,low,high)=>{
  const h=high-low,dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  const P=(x,y,d)=>[a.x+dx*(start+x)+dz*d,low+y,a.z+dz*(start+x)-dx*d];
  const outer=[[0,0],[width,0],[width,h],[0,h]];
  const inner=[[Math.min(1.55,width*.28),.15],[width-.15,.15],[width-.15,h-.25],[.58,h-.25],[.35,h-.31],[.22,h-.46],[.2,h-.68]];
  const depth=y=>.14+.85*y/h,all=[...outer,...inner];
  const triangles=THREE.ShapeUtils.triangulateShape(outer.map(p=>new THREE.Vector2(...p)),[inner.map(p=>new THREE.Vector2(...p))]);
  for(const t of triangles){const q=t.map(i=>P(...all[i],depth(all[i][1])));pale.triangle(q[2],q[1],q[0],'#e5e5d9');}
  // Inner reveals and outer closures give the hood actual depth and shadow.
  for(const [ring,isHole] of [[outer,false],[inner,true]])for(let i=0;i<ring.length;i++){
   const p=ring[i],q=ring[(i+1)%ring.length],v=[P(...p,depth(p[1])),P(...q,depth(q[1])),P(...q,-.1),P(...p,-.1)];
   pale.quad(...(isHole?v.reverse():v),isHole?'#ccd0c6':'#dddcd0');
  }
 };
 const facade=(parts,levels,role)=>{
  for(const p of parts)edges(p.points,(a,b,len)=>{
   const treatment=hthFacadeStyle(a,b,role),count=treatment.count,width=len/count;
   if(treatment.atrium){
    // The mapped notch is already recessed. Keep its three glass faces on
    // their shared vertices, avoiding cracks from independently inset edges.
    wallPanel(glass,a,b,levels[0],HTH_ENTRY.atriumTop,'#567174');
    wallPanel(glass,a,b,HTH_ENTRY.atriumTop,levels.at(-1),'#567174',-.13);
   }else wallPanel(glass,a,b,levels[0],levels.at(-1),'#567174',-.13);
   for(let row=0;row<levels.length-1;row++){
    const lo=levels[row],hi=levels[row+1];
    if(treatment.atrium&&hi<=HTH_ENTRY.atriumTop){
     // The mapped recess encloses the four-level glazed atrium. No hood
     // modules or opaque floor strips cross its tall curtain wall.
     for(let x=0;x<len;x+=1.6)wallPanel(metal,a,b,lo,hi,'#b5c5c1',.025,x/len,Math.min(1,(x+.045)/len));
     wallPanel(metal,a,b,hi-.035,hi,'#a6b9b5',.025);
     continue;
    }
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
 facade(HTH_PARTS.main,HTH_LEVELS.slice(2,9),'podium');
 facade(HTH_PARTS.wing,HTH_LEVELS.slice(2,7),'southern-podium');
 facade(HTH_PARTS.lowerTower,HTH_LEVELS.slice(6,9),'lower-tower');
 facade(HTH_PARTS.tower,[...HTH_LEVELS.slice(8,15),HTH_PLAN.topRL],'tower');
 for(const p of HTH_PARTS.main){collider(p,64.8,92.9);edges(p.points,(a,b)=>{
  if(!hthFacadeStyle(a,b,'podium').atrium)wallPanel(pale,a,b,64.8,65.2,'#dcded1',.05);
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
 cap(HTH_PARTS.main,64.8,'#cfc9b7',true);cap(HTH_PARTS.wing,64.8,'#cfc9b7',true);
 cap(HTH_PARTS.terrace,92.9,'#b5b7a6');cap(HTH_PARTS.wingRoof,83.2,'#aeb4a7');
 cap(HTH_PARTS.tower,HTH_PLAN.roofFFL,'#aab2a7');
 for(const p of HTH_PARTS.tower)edges(p.points,(a,b,len)=>{
  wallPanel(pale,b,a,HTH_PLAN.roofFFL,HTH_PLAN.topRL,'#c2c8bb',.22);
  const nx=(b.z-a.z)/len,nz=-(b.x-a.x)/len,y=HTH_PLAN.topRL;
  pale.quad([a.x,y,a.z],[a.x-nx*.22,y,a.z-nz*.22],[b.x-nx*.22,y,b.z-nz*.22],[b.x,y,b.z],'#d6d9ce');
 });
 for(const p of HTH_COLUMNS){const low=Math.min(...Array.from({length:16},(_,i)=>terrainHeight(p.x+Math.cos(i*Math.PI/8)*.43,p.z+Math.sin(i*Math.PI/8)*.43)))-.12;batchPipe(pale,[p.x,low,p.z],[p.x,64.8,p.z],.42,'#d3d6c9');addCollider({x:p.x,z:p.z,radius:.43,base:0,bottom:low,top:64.8});}
 // Northern threshold: a bounded level terrace with tapered L-shaped steps.
 // Steps partly meet the retained slope; walking takes the higher surface.
 const entry=HTH_ENTRY,Y=entry.floor,P=(u,v,y)=>{const p=hthPoint(u,v);return[p.x,y,p.z];};
 const slab=(points,height,color)=>{
  const low=Math.min(...points.map(p=>terrainHeight(p.x,p.z)))-.16;
  polygon(roof,points,height,color);
  edges(points,(a,b)=>wallPanel(pale,a,b,low,height,'#a6a692'));
  addCollider({points,base:0,bottom:low,top:height,stepHeight:.24});
  groundPatches.push({points,heightAt:()=>height});
 };
 slab(entry.terrace,Y,'#d2cbb6');
 for(const step of HTH_ENTRY_STEPS)slab(step.points,step.height,'#d1c8b0');
 // Thin nosings and a handrail on the broad northern run. Rail positions
 // and dimensions are fitted, and leave the main walking line clear.
 for(let i=0;i<8;i++){
  const a=HTH_ENTRY_STEPS[i].points[0],b=HTH_ENTRY_STEPS[i].points[1],y=HTH_ENTRY_STEPS[i].height+.007;
  batchPipe(metal,[a.x,y,a.z],[b.x,y,b.z],.012,'#777f75');
 }
 const rail=[];
 for(let i=0;i<=8;i++){
  const v=-.58+i*.4,height=Math.min(Y,54.88+(i+1)*.17),p=hthPoint(11,v),base=Math.max(height,terrainHeight(p.x,p.z));
  rail.push([p.x,base+.9,p.z]);
  if(i%2===0){batchPipe(metal,[p.x,base,p.z],rail.at(-1),.025,'#606c65');addCollider({x:p.x,z:p.z,radius:.04,base:0,bottom:base,top:base+.9});}
 }
 for(let i=1;i<rail.length;i++){
  const a=rail[i-1],b=rail[i],length=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=(b[2]-a[2])/length*.03,nz=-(b[0]-a[0])/length*.03;
  batchPipe(metal,a,b,.025,'#65716a');
  addCollider({points:[{x:a[0]+nx,z:a[2]+nz},{x:b[0]+nx,z:b[2]+nz},{x:b[0]-nx,z:b[2]-nz},{x:a[0]-nx,z:a[2]-nz}],base:0,bottom:Math.min(a[1],b[1])-.03,top:Math.max(a[1],b[1])+.03});
 }
 // Short planted terrace edge. No eastern plaza palms are transplanted here.
 const bedTop=Y+.13,bedLow=Math.min(...entry.planter.map(p=>terrainHeight(p.x,p.z)))-.16;
 polygon(roof,entry.planter,bedTop,'#68785a');edges(entry.planter,(a,b)=>wallPanel(pale,a,b,bedLow,bedTop,'#716f61'));
 addCollider({points:entry.planter,base:0,bottom:bedLow,top:bedTop});
 for(let i=0;i<12;i++){
  const u=18.65+(i%4)*.83,v=.72+Math.floor(i/4)*.62;
  for(let j=0;j<4;j++){const angle=j*Math.PI/2+i*.7,dx=Math.cos(angle)*.23,dz=Math.sin(angle)*.23;
   pale.triangle(P(u-.035,v,bedTop),P(u+dx,v+dz,bedTop+.35+(i%3)*.08),P(u+.035,v,bedTop),'#7b8d60');
   pale.triangle(P(u+.035,v,bedTop),P(u+dx,v+dz,bedTop+.35+(i%3)*.08),P(u-.035,v,bedTop),'#72845a');
  }
 }
 // Fitted glazed revolving drum with three internal leaves, beside a closed
 // hinged door. The occupied lobby remains closed in this exterior map.
 const door=entry.door,top=Y+door.height,centre=hthPoint(door.u,door.v),circle=[];
 for(let i=0;i<32;i++)circle.push(hthPoint(door.u+Math.cos(i*Math.PI/16)*door.radius,door.v+Math.sin(i*Math.PI/16)*door.radius));
 edges(circle,(a,b)=>{
  wallPanel(doorGlass,a,b,Y+.05,top,'#a6c4bd');wallPanel(metal,a,b,top-.09,top+.09,'#b6c2ba',.02);wallPanel(metal,a,b,Y,Y+.06,'#839a91',.01);
 });
 polygon(roof,circle,top+.09,'#b9c5bd');
 for(let i=0;i<3;i++){
  const angle=i*Math.PI*2/3+.25,p=hthPoint(door.u+Math.cos(angle)*door.radius*.96,door.v+Math.sin(angle)*door.radius*.96);
  wallPanel(doorGlass,centre,p,Y+.08,top-.12,'#8bb0a6');
  batchPipe(metal,[p.x,Y+.08,p.z],[p.x,top-.1,p.z],.025,'#b1c0b9');
 }
 batchPipe(metal,[centre.x,Y,centre.z],[centre.x,top,centre.z],.04,'#bac8c0');
 addCollider({x:centre.x,z:centre.z,radius:door.radius,base:0,bottom:Y,top:top+.09});
 const hd=entry.hingedDoor,a=hthPoint(hd.u-hd.width/2,hd.v-.045),b=hthPoint(hd.u+hd.width/2,hd.v-.045);
 wallPanel(doorGlass,a,b,Y,Y+hd.height,'#a9c4bb');
 for(const p of [a,b])batchPipe(metal,[p.x,Y,p.z],[p.x,Y+hd.height,p.z],.035,'#c3cec5');
 batchPipe(metal,[a.x,Y+hd.height,a.z],[b.x,Y+hd.height,b.z],.04,'#c3cec5');
 batchPipe(metal,P(hd.u+.43,hd.v-.12,Y+.95),P(hd.u+.43,hd.v-.12,Y+1.55),.022,'#c2cfc7');
 // Warm composite soffit panel joints, visible above the northern terrace.
 for(let u=2;u<=20;u+=3)batchPipe(metal,P(u,.7,64.792),P(u,10.5,64.792),.009,'#a2a291');
 for(let v=2;v<=10;v+=2)batchPipe(metal,P(2,v,64.792),P(20,v,64.792),.009,'#a2a291');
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
 world.add(pale.mesh(style('#ffffff',{vertexColors:true})),glass.mesh(style('#ffffff',{vertexColors:true,metalness:.35,roughness:.25})),metal.mesh(style('#ffffff',{vertexColors:true,metalness:.55,roughness:.4})),roof.mesh(style('#ffffff',{vertexColors:true})),doorGlass.mesh(style('#ffffff',{vertexColors:true,transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide,roughness:.2,metalness:.15})));
}
