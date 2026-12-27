import {HTH_PARTS} from './hth-parts.js?v=1651a6eeda44';
import {hthPoint,hthLocal} from './hth-data.js?v=1651a6eeda44';
import {clipHTHPlaza} from './hth-plaza-data.js?v=1651a6eeda44';
// L8 north terrace: historical DA1009C floor/guard levels, completed
// Leathwood145/152 appearance. All bed, panel and furniture sizes are fitted.
const distance=(p,a,b)=>{
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);
};
const boundary=HTH_PARTS.main.flatMap(p=>p.points.map((a,i)=>[a,p.points[(i+1)%p.points.length]]));
// Only exposed terrace edges that coincide with the podium boundary get
// glass. No guard is drawn through the tower or along its internal wall.
const guards=HTH_PARTS.terrace.flatMap(p=>p.points.flatMap((a,i)=>{
 const b=p.points[(i+1)%p.points.length];
 return boundary.some(([c,d])=>distance(a,c,d)<1e-6&&distance(b,c,d)<1e-6)?[{a,b}]:[];
}));
const north=HTH_PARTS.terrace.map(p=>clipHTHPlaza(p.points.map(p=>{const q=hthLocal(p);return[q.u,q.v];}),10,false,1));
const bedUV=[[1,.65],[22.6,.34],[22.6,1.6],[1,1.9]];
export const HTH_ROOF_TERRACE={floor:92.9,guardTop:93.8,guards,north,
 bed:{uv:bedUV,points:bedUV.map(p=>hthPoint(...p)),curbTop:93.24,soil:93.18},
 lights:[{u:4,v:1.1},{u:11.7,v:1},{u:19.4,v:.9}],
 tables:[{u:5,v:6.5},{u:12,v:6.5},{u:19,v:6.5}]
};
