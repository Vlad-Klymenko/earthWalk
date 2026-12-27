import {HTH_LETTERING} from './hth-lettering.js?v=ab876df370f8';
import {hthPoint,HTH_FRAME} from './hth-data.js?v=ab876df370f8';
// The completed north sky sign is visible in the architect's frontal photo.
// Placement and 4.8m fitted width follow the reconstructed aperture. This is
// not the old drawing's nominal 6.260m dimension or an exact wordmark font.
export const HTH_SIGNS=[{text:'UNSW',u:17.9,v:10-.10,centreRL:122.3,width:4.8}];
export function buildHTHSigns({THREE,batch}){
 for(const sign of HTH_SIGNS){
  const outlines=[],advance=[...sign.text].reduce((s,c)=>s+HTH_LETTERING[c].advance,0),scale=sign.width/advance;
  let x=-advance/2;
  for(const ch of sign.text){
   const glyph=HTH_LETTERING[ch],path=new THREE.ShapePath();
   for(const ring of glyph.rings){path.moveTo(ring[0][0]+x,ring[0][1]);for(const p of ring.slice(1))path.lineTo(p[0]+x,p[1]);path.currentPath.closePath();}
   outlines.push(...path.toShapes());x+=glyph.advance;
  }
  // Looking south, screen-right is local -u. This winding puts the text's
  // visible front toward High Street, rather than mirroring the letters.
  const p=hthPoint(sign.u,sign.v),point=q=>[p.x-HTH_FRAME.u.x*q.x*scale,sign.centreRL+(q.y-.5)*scale,p.z-HTH_FRAME.u.z*q.x*scale];
  for(const shape of outlines){
   const {shape:outer,holes}=shape.extractPoints(),all=[...outer,...holes.flat()];
   for(const t of THREE.ShapeUtils.triangulateShape(outer,holes))batch.triangle(...t.map(i=>point(all[i])),'#f6f5e9');
  }
 }
}
