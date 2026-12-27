import {CAMPUS as RAW} from './campus-data.js?v=a69f7a2ddbe4';
import {scienceLabGeometry} from './science-precinct-data.js?v=a69f7a2ddbe4';
import {framePoint,frameRectangle} from './geometry.js?v=a69f7a2ddbe4';
import {terrainHeight} from './terrain.js?v=a69f7a2ddbe4';
export const HILMER_PHOTO_SOURCE='https://grimshaw.global/projects/education-and-science/unsw-hilmer-building/';
export const HILMER_DETAIL={colonnadeDepth:5.2,finPitch:1.0,standoff:.52,floorOffset:.12,reconstructed:true};
// Original channel-like section; only the photographed edge-return character
// is used, not a measured or copied fabrication profile.
export const HILMER_FIN_PROFILE=[[-.44,-.0225],[.44,-.0225],[.44,.12],[.40,.12],[.40,.0225],[-.40,.0225],[-.40,.12],[-.44,.12]];
export const HILMER_FIN_CAPS=[[[-.44,-.0225],[.44,-.0225],[.44,.0225],[-.44,.0225]],[[-.44,.0225],[-.40,.0225],[-.40,.12],[-.44,.12]],[[.40,.0225],[.44,.0225],[.44,.12],[.40,.12]]];
const raw=RAW.buildings.find(b=>b.id==='hilmer'),signed=ps=>ps.reduce((s,p,i)=>{const q=ps[(i+1)%ps.length];return s+p.x*q.z-q.x*p.z;},0);
const NORTH_CLOSED=[[[0,.06]],[[0,.36]],[[0,.36]],[[.36,.55]],[[.36,.55]],[[0,.36]],[[0,.55]]];
export function hilmerBladeAngle(mode,row,t){
 const closed=mode==='north'?(NORTH_CLOSED[Math.min(row,6)]||[]).some(([a,c])=>t>=a&&t<c):Math.sin(t*Math.PI*2+(row-3)*.38+(mode==='south'?.5:0))>.2;
 return closed?.06:1.32;
}
export function hilmerFacadeGeometry(b=raw){
 const g=scienceLabGeometry(b),f=g.frame,local=p=>({u:(p.x-f.x)*f.u.x+(p.z-f.z)*f.u.z,v:(p.x-f.x)*f.v.x+(p.z-f.z)*f.v.z}),ring=signed(b.points)>0?b.points:[...b.points].reverse(),northBack=-f.length/2+HILMER_DETAIL.colonnadeDepth;
 // The former final one-metre blade row becomes part of the taller upper
 // field. This is an appearance grouping, not a changed floor / bridge level.
 const bands=[...g.bands.slice(0,-2),{low:g.bands.at(-2).low,high:g.bands.at(-1).high}];
 const faces=ring.map((a,i)=>{
  const c=ring[(i+1)%ring.length],length=Math.hypot(c.x-a.x,c.z-a.z),tx=(c.x-a.x)/length,tz=(c.z-a.z)/length,nx=tz,nz=-tx,nu=nx*f.u.x+nz*f.u.z,nv=nx*f.v.x+nz*f.v.z,mode=nv<-.8?'north':nv>.8?'south':nu>.8?'east':'west',point=(s,y,d=0)=>[a.x+tx*s+nx*d,y,a.z+tz*s+nz*d],count=Math.max(1,Math.floor((length-.6)/HILMER_DETAIL.finPitch)),pitch=(length-.6)/count;
  const fins=mode==='west'||length<2?[]:bands.flatMap((band,row)=>Array.from({length:count},(_,k)=>{const s=.3+(k+.5)*pitch,t=s/length,angle=hilmerBladeAngle(mode,row,t),co=Math.cos(angle),si=Math.sin(angle),at=(q,y)=>point(s+q[0]*co-q[1]*si,y,HILMER_DETAIL.standoff+q[0]*si+q[1]*co);return {row,s,t,angle,bottom:band.low+.035,top:band.high-.035,point:at,points:HILMER_FIN_PROFILE.map(q=>{const p=at(q,0);return {x:p[0],z:p[2]};}),reconstructed:true};}));
  return {a,c,length,tx,tz,nx,nz,mode,point,pitch,fins};
 });
 // These supports stand outside the recessed paving. Embed their bases just
 // below the lowest terrain-mesh corner (DEM minus 0.08 m), rather than using
 // the raised colonnade floor offset and leaving a visible gap underneath.
 const north=faces.find(f=>f.mode==='north'),columns=[-35,-21.5,-8,5.5,19,32.5].map(u=>{const p=framePoint(f,u,-f.length/2-.55),points=frameRectangle(f,.50,.60,u,-f.length/2-.55);return {...p,u,points,bottom:Math.min(...points.map(q=>terrainHeight(q.x,q.z)))-.10,top:33.14,reconstructed:true};});
 const groundFins=north.fins.filter(p=>p.row===0&&p.t>=.55&&p.t<.93).map(p=>{
  const angle=p.t<.72?.06:1.32,co=Math.cos(angle),si=Math.sin(angle),at=(q,y)=>north.point(p.s+q[0]*co-q[1]*si,y,-3.40+q[0]*si+q[1]*co),points=HILMER_FIN_PROFILE.map(q=>{const a=at(q,0);return {x:a[0],z:a[2]};}),bottom=Math.max(...points.map(p=>terrainHeight(p.x,p.z)))+HILMER_DETAIL.floorOffset-g.base+.025;
  return {...p,angle,point:at,points,bottom,top:g.foyerTop-.04,reconstructed:true};
 });
 const colonnadeStrip={points:frameRectangle(f,f.width+4,HILMER_DETAIL.colonnadeDepth+2,0,northBack-(HILMER_DETAIL.colonnadeDepth+2)/2)};
 // Fitted structural edge beneath the projecting facade: the outside posts
 // must meet the soffit instead of ending in air beyond the mapped footprint.
 const frontBeam={points:[[0,-.15],[north.length,-.15],[north.length,.95],[0,.95]].map(([s,d])=>{const p=north.point(s,0,d);return{x:p[0],z:p[2]};}),bottom:g.foyerTop-.25,top:g.foyerTop,reconstructed:true};
 return {...g,local,faces,bands,northBack,colonnadeStrip,columns,groundFins,frontBeam};
}
const g=hilmerFacadeGeometry(),overview=framePoint(g.frame,0,-62),target=framePoint(g.frame,0,-17),walk=framePoint(g.frame,-30,g.northBack-.75),walkTarget=framePoint(g.frame,30,g.northBack-.75);
export const HILMER_VIEWS=[{id:'hilmer-alumni-facade',aliases:['Hilmer Building','Materials Science and Engineering Building'],name:'Hilmer · Alumni Lawn facade',code:'E10',kind:'viewpoint',...overview,heading:Math.atan2(target.x-overview.x,overview.z-target.z),pitch:.30,showSign:false,description:'Photograph-led rectangular fields of open / closed off-white GRC blades, edge returns, dark glazing and upper plant zone. Original source outline and planning-derived parapet remain; blade profile, spacing, field assignments and detailed component levels are fitted estimates'}, {id:'hilmer-north-colonnade',aliases:['MCIC','Michael Crouch Innovation Centre','Michael Crouch Innovation Center','MCIC Makerspace','Hilmer Building'],locationSource:'https://www.making.unsw.edu.au/access/contact-us/',name:'Hilmer · northern colonnade',code:'E10',kind:'viewpoint',...walk,heading:Math.atan2(walkTarget.x-walk.x,walk.z-walkTarget.z),pitch:.03,showSign:false,description:'Exterior approach to the Michael Crouch Innovation Centre (MCIC), in Hilmer Building E10. Explore the shaded northern colonnade beside Alumni Green. This outdoor viewpoint is reconstructed; check UNSW Making for current access information'}];
