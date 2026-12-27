import { framePoint, frameRectangle } from './geometry.js?v=2bef74558025';
import { terrainHeight } from './terrain.js?v=2bef74558025';

// Source outline retained; levels, offset terrace and small parts are photo fits.
export function quadrangleFoodcourtGeometry(b,g){
  const at=(u,v)=>framePoint(g.frame,u,v),arc=b.points.slice(25,35);
  const start=g.local(arc[0]),end=g.local(arc.at(-1));
  const corner=at(start.u,end.v),cap=[...arc,corner];
  const centre={u:-40.48,v:21.84};
  const outward=p=>{const q=g.local(p),dx=q.u-centre.u,dz=q.v-centre.v,n=Math.hypot(dx,dz);return {u:dx/n,v:dz/n};};
  const shift=(p,d)=>{const q=g.local(p),n=outward(p);return at(q.u+n.u*d,q.v+n.v*d);};
  // Taper towards Webster Theatres rather than crossing its entrance canopy.
  const widths=[0,3.2,3.2,3.2,3.2,3.2,1.2,0,0,0];
  const outer=arc.map((p,i)=>shift(p,widths[i]));
  const terrace=[];
  for(let i=0;i<arc.length-1;i++)if(widths[i]||widths[i+1]){
    const points=[arc[i],arc[i+1],outer[i+1],outer[i]].filter((p,j,a)=>!j||Math.hypot(p.x-a[j-1].x,p.z-a[j-1].z)>1e-8);
    if(points.length>2&&Math.hypot(points[0].x-points.at(-1).x,points[0].z-points.at(-1).z)<1e-8)points.pop();
    if(points.length>2)terrace.push({points,index:i,reconstructed:true});
  }
  const deckRL=g.courtRL+.24,soffitRL=deckRL+3.75,roofRL=soffitRL+.22,crownRL=roofRL+2.18,shadeRL=soffitRL+.05;
  const faces=arc.slice(0,-1).map((a,i)=>({a,c:arc[i+1],outsideA:outer[i],outsideC:outer[i+1],index:i,length:Math.hypot(arc[i+1].x-a.x,arc[i+1].z-a.z)}));
  const landingLocal=g.local(shift(outer[1],.8)),normal=outward(outer[1]);
  // A small shift along the curve keeps the northern landing corner off the
  // independently mapped University Walk route.
  const landingCentre=at(landingLocal.u+normal.v*.35,landingLocal.v-normal.u*.35),a=at(-57.59,23.16),approach=Math.hypot(landingCentre.x-a.x,landingCentre.z-a.z);
  const direction={x:(landingCentre.x-a.x)/approach,z:(landingCentre.z-a.z)/approach};
  // End the flight at the landing's near edge, outside the curved terrace.
  // An overlapping landing/deck created a half-metre step beside the centreline.
  const landingFrame={...landingCentre,u:{x:direction.z,z:-direction.x},v:direction};
  const landing={points:frameRectangle(landingFrame,2.4,2.4),height:deckRL};
  const c={x:landingCentre.x-direction.x*1.2,z:landingCentre.z-direction.z*1.2};
  const h0=terrainHeight(a.x,a.z)+.22,h1=deckRL,run=Math.hypot(c.x-a.x,c.z-a.z),count=Math.ceil((h1-h0)/.17);
  const stairFrame={x:(a.x+c.x)/2,z:(a.z+c.z)/2,u:{x:(c.z-a.z)/run,z:-(c.x-a.x)/run},v:{x:(c.x-a.x)/run,z:(c.z-a.z)/run}};
  const stair={a,b:c,h0,h1,width:2.4,count,run,frame:stairFrame,reconstructed:true};
  stair.treads=Array.from({length:count},(_,i)=>({points:frameRectangle(stairFrame,stair.width,run/count,0,-run/2+(i+.5)*run/count),height:h0+(h1-h0)*(i+1)/count}));
  const arrival=at(-54,36),target=at(-42,28),lowerAnchor=at(-50,33);
  return {at,arc,cap,corner,landing,stair,start,end,centre,shift,outer,widths,terrace,faces,deckRL,soffitRL,roofRL,crownRL,shadeRL,
    lowerRL:terrainHeight(lowerAnchor.x,lowerAnchor.z)+.22,
    arrival,target,heading:Math.atan2(target.x-arrival.x,arrival.z-target.z),reconstructed:true};
}
