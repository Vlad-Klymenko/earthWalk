import {hthPoint,hthLocal,HTH_PLAN} from './hth-data.js?v=81714c974384';
import {terrainHeight} from './terrain.js?v=81714c974384';

// Mod3 DA1001D supplies a connected two-leg route and 1:22 labels, but no
// endpoint RLs. These extents and levels are a fit to the retained DEM and
// entrance, NOT the earlier Mod2 bend RL55.670 or an as-built access survey.
const width=2.6,gradient=22;
const segment=(a,b,high)=>{
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,w=width/2;
 const point=(p,side)=>hthPoint(p[0]-dz*w*side,p[1]+dx*w*side);
 const low=high-length/gradient,from=hthPoint(...a),to=hthPoint(...b);
 return{from,to,length,low,high,points:[point(a,1),point(a,-1),point(b,-1),point(b,1)],
  heightAt(x,z){const p=hthLocal({x,z}),t=Math.max(0,Math.min(1,((p.u-a[0])*dx+(p.v-a[1])*dz)/length));return low+(high-low)*t;}};
};
const east=segment([26,1],[31,13.5],HTH_PLAN.groundRL);
const north=segment([12,-3],[23.5,-2.1],east.low);
const bend={points:[north.points[3],north.points[2],east.points[1],east.points[0]],height:east.low};
// A short fitted transition removes the lip where the retained DEM meets the
// planar north run. The two triangle planes are shared by rendering/walking.
const dx=(north.to.x-north.from.x)/north.length,dz=(north.to.z-north.from.z)/north.length;
const toePoints=[...north.points.slice(0,2).map(p=>({x:p.x-dx*2.5,z:p.z-dz*2.5})),north.points[1],north.points[0]];
const toeHeights=[...toePoints.slice(0,2).map(p=>terrainHeight(p.x,p.z)+.06),north.low,north.low];
const toe={points:toePoints,heights:toeHeights,high:Math.max(...toeHeights),heightAt(x,z){
 const a=toePoints[0],t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/2.5)),s=Math.max(0,Math.min(1,((x-a.x)*dz-(z-a.z)*dx)/width)),h=toeHeights;
 return s>=t?h[0]*(1-s)+h[1]*(s-t)+h[2]*t:h[0]*(1-t)+h[2]*s+h[3]*(t-s);
}};
const gardenRing=[[17.5,-.7],...[north.points[3],east.points[0],east.points[3]].map(p=>{const q=hthLocal(p);return[q.u,q.v];}),[24,6],[21.5,6],[21.5,2.5],[17.5,2.5]];
const clip=(ring,value,above,axis=1)=>{
 const result=[];for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],inside=p=>above?p[axis]>=value:p[axis]<=value;
  if(inside(a))result.push(a);
  if(inside(a)!==inside(b)){const t=(value-a[axis])/(b[axis]-a[axis]);result.push(a.map((v,i)=>v+(b[i]-v)*t));}
 }return result;
};
// The stepped corten palette is observed; these three bed levels and limits
// are fitted. They fill the planted strip inside the plan-supported ramp.
const gardens=[[-10,.5,55.72],[.5,1.5,56.02],[1.5,20,56.37]].map(([low,high,height])=>({height,points:clip(clip(gardenRing,low,true),high,false).map(p=>hthPoint(...p))}));
const apron=[hthPoint(-7.5,-6),hthPoint(8,-6),toe.points[1],toe.points[0],hthPoint(13,-.7),hthPoint(-2.04,-.7),hthPoint(-2.04,8.5),hthPoint(-7.5,8.5)];
const apronUV=apron.map(p=>{const q=hthLocal(p);return[q.u,q.v];});
const apronParts=[[-20,-6.7],[-6.7,-4.2],[-4.2,30]].map(([a,b])=>clip(clip(apronUV,a,true,0),b,false,0).map(p=>hthPoint(...p)));
// Preserve the mapped footway's .22m walking offset along its shared edge,
// then blend to the .06m entrance paving offset over 2.5m of apron.
const apronOffset=(x,z)=>.06+.16*Math.max(0,Math.min(1,(-4.2-hthLocal({x,z}).u)/2.5));
export const HTH_APPROACH={width,gradient,north,east,bend,toe,gardens,apron,apronParts,apronOffset,apronHeightAt:(x,z)=>terrainHeight(x,z)+apronOffset(x,z),
 // Raised connector ends on the existing portico, outside the occupied lobby.
 landing:{height:HTH_PLAN.groundRL,points:[hthPoint(21.5,6),hthPoint(24,6),east.points[3],east.points[2],hthPoint(33.3,16),hthPoint(24,17),hthPoint(21.5,10.8)]}
};
