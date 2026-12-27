import {HTH_PARTS} from './hth-parts.js?v=1651a6eeda44';
import {HTH_LETTERING} from './hth-lettering.js?v=1651a6eeda44';
import {hthPoint,HTH_FRAME,hthFacadeStyle} from './hth-data.js?v=1651a6eeda44';
// The completed north sky sign is visible in the architect's frontal photo.
// Placement and 4.8m fitted width follow the reconstructed aperture. This is
// not the old drawing's nominal 6.260m dimension or an exact wordmark font.
const edge=HTH_PARTS.main.flatMap(p=>p.points.map((a,i)=>[a,p.points[(i+1)%p.points.length]])).find(([a,b])=>hthFacadeStyle(a,b,'podium').eastFace);
const [a,b]=edge,length=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
export const HTH_SIGNS=[
 {text:'UNSW',u:17.9,v:9.9,centreRL:122.3,width:4.8,right:{x:-HTH_FRAME.u.x,z:-HTH_FRAME.u.z}},
 // Built northeast podium sign has two right-aligned lines. Old three-line
 // nominal dimensions are not used; fit stays inside its corrected L7 bay.
 {text:'HEALTH\nTRANSLATION HUB',x:a.x+dx*3.55+dz*.06,z:a.z+dz*3.55-dx*.06,centreRL:91.1,width:5.5,right:{x:-dx,z:-dz}}
];
export function buildHTHSigns({THREE,batch}){
 const normals=[];
 for(const sign of HTH_SIGNS){
  const start=batch.positions.length/3;
  const lines=sign.text.split('\n'),advances=lines.map(line=>[...line].reduce((s,c)=>s+HTH_LETTERING[c].advance,0)),advance=Math.max(...advances),scale=sign.width/advance,outlines=[];
  for(const [row,line] of lines.entries()){
   let x=-advance/2+(advance-advances[row]);const y=(lines.length-1)/2*1.35-row*1.35;
   for(const ch of line){
    const glyph=HTH_LETTERING[ch],path=new THREE.ShapePath();
    for(const ring of glyph.rings){path.moveTo(ring[0][0]+x,ring[0][1]+y);for(const p of ring.slice(1))path.lineTo(p[0]+x,p[1]+y);path.currentPath.closePath();}
    outlines.push(...path.toShapes());x+=glyph.advance;
   }
  }
  const p=sign.u===undefined?sign:hthPoint(sign.u,sign.v),point=q=>[p.x+sign.right.x*q.x*scale,sign.centreRL+(q.y-.5)*scale,p.z+sign.right.z*q.x*scale];
  for(const shape of outlines){
   const {shape:outer,holes}=shape.extractPoints(),triangles=THREE.ShapeUtils.triangulateShape(outer,holes);
   // ShapeUtils removes duplicate closing vertices in-place. Flatten only
   // afterwards so counters in A/B/R keep the correct hole indices.
   const all=[...outer,...holes.flat()];
   for(const t of triangles)batch.triangle(...t.map(i=>point(all[i])),'#f6f5e9');
  }
  normals.push({start,end:batch.positions.length/3,x:-sign.right.z,z:sign.right.x});
 }
 return normals;
}
