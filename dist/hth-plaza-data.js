import {hthPoint,hthLocal,HTH_PLAN} from './hth-data.js?v=ab876df370f8';

const shape=uv=>uv.map(p=>hthPoint(...p));
// A bounded reconstruction from Mod2/3 and the published Architectus plan.
// The drawing supports west-draining 1:40 paving, a northeastern raised lawn
// (historical RL56.800), and separate southern planted islands. Break line,
// XY, stair runs and all furniture positions are fitted, not surveyed.
const floor=HTH_PLAN.groundRL;
const uv=[[24,17],[33.3,16],[38,9],[42,12],[49,12],[61,12],[63,17],[63,76],[54,76],[54,98],[46,98],[46,73],[34,73],[34,43],[24,20]];
export function clipHTHPlaza(ring,value,above,axis=0){
 const result=[];
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],inside=p=>above?p[axis]>=value:p[axis]<=value;
  if(inside(a))result.push(a);
  if(inside(a)!==inside(b)){const t=(value-a[axis])/(b[axis]-a[axis]);result.push(a.map((v,j)=>v+(b[j]-v)*t));}
 }return result;
}
const heightAt=(x,z)=>floor+Math.max(0,hthLocal({x,z}).u-45)/40;
const lawn={height:56.8,uv:[[45,15],[49,12],[61,12],[63,17],[62,32],[49,31],[45,26]]};
lawn.points=shape(lawn.uv);
const steps=Array.from({length:3},(_,i)=>({points:shape([[43.65+i*.45,21],[44.1+i*.45,21],[44.1+i*.45,25],[43.65+i*.45,25]]),height:floor+(56.8-floor)*(i+1)/3}));
const bedUV=[
 [[35.7,33.5],[38.5,32.3],[41,35],[40.2,42],[36.5,43.2]],
 [[36.5,48],[40.8,47.5],[42.8,51],[41,55],[36.5,54]],
 [[47,53],[51,49],[55,50],[57,56],[53,60],[47,58]],
 [[37,61],[41,60],[43,64],[41,68],[37,67]],
 [[59.8,39],[63,38],[63,69],[60,67],[58.7,55]]
];
const beds=bedUV.map(uv=>({uv,points:shape(uv),heightAt:(x,z)=>heightAt(x,z)+.28}));
const view=hthPoint(46,43),target=hthPoint(29,33);
export const HTH_PLAZA={floor,uv,points:shape(uv),parts:[clipHTHPlaza(uv,45,false),clipHTHPlaza(uv,45,true)].map(shape),heightAt,lawn,steps,beds,
 palms:[{u:50,v:17,h:10.8,lawn:true},{u:57,v:18,h:11.5,lawn:true},{u:57,v:27,h:10.2,lawn:true},{u:38,v:36,h:8.6},{u:39,v:40,h:9.4},{u:39,v:51,h:8.8},{u:50,v:55,h:9.2},{u:39,v:64,h:8.4}],
 lights:[[42,38],[57,44],[45,64],[58,73]],
 benches:[{a:[45,15.7],b:[45,20],back:true},{a:[45,25.8],b:[49,30.7],back:true},{a:[36.5,48.2],b:[40.7,47.7]},{a:[47.1,58],b:[52.5,59.8]}]
};
export const HTH_PLAZA_VIEW={id:'health-translation-hub-plaza',name:'Health Translation Hub · eastern plaza',code:'C29',kind:'garden',...view,walkFloor:heightAt(view.x,view.z),heading:Math.atan2(target.x-view.x,view.z-target.z),pitch:.12,showSign:false,description:'Raised eastern court with pale paving, angular corten planting, palms, timber seats and a terraced lawn. Public approved plans support FFL56.240, lawn RL56.800 and west-draining 1:40 paving; the model break line, boundary fit, steps, furniture and vegetation are reconstructed from completed photographs. These historical design levels are not an as-built survey. Northern lower lawn and eastern connecting stair are reconstructed; hospital buildings and link remain incomplete.'};
