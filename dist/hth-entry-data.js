import {hthPoint,HTH_PLAN} from './hth-data.js?v=81714c974384';

const shape=coords=>coords.map(([u,v])=>hthPoint(u,v));
// Original fitted reconstruction of Mod3 DA1001 D's tapered NW stair and
// terrace. FFL56.240 is labelled; tread count, run and XY are not surveyed.
export const HTH_ENTRY={floor:HTH_PLAN.groundRL,atriumTop:74.2,door:{u:8.5,v:10.8,radius:1.55,height:3.25},hingedDoor:{u:5.65,v:11,width:1.35,height:3.1},terrace:shape([[1,2.5],[21.5,2.5],[21.5,11],[1,11]])};
export const HTH_ENTRY_STEPS=Array.from({length:8},(_,i)=>{
 const left=-2.04+i*.38,front=-.7+i*.4,right=14.5+i*.375;
 return{points:shape([[left,front],[right,front],[right+.375,front+.4],[left+.38,front+.4],[left+.38,8.5],[left,8.5]]),height:54.88+(i+1)*.17};
});
export const HTH_ENTRY_VIEW={id:'health-translation-hub-entrance',name:'Health Translation Hub · north entrance',code:'C29',kind:'academic',...hthPoint(10,5.5),walkFloor:HTH_PLAN.groundRL,heading:Math.atan2(hthPoint(8.5,10.8).x-hthPoint(10,5.5).x,hthPoint(10,5.5).z-hthPoint(8.5,10.8).z),pitch:.08,showSign:false,description:'C29 · Raised entrance terrace, tapered corner stair, north/east approach ramps, stepped corten planting beds, solid awning and recessed revolving / hinged doors reconstructed from completed photographs and approved Mod3 plans. Terrace uses planned FFL56.240 AHD; two 1:22 ramp runs, toe transition and joining landing are fitted to retained terrain, not surveyed endpoint levels. High-edge rail placement is reconstructed. Stair rise, run, placement and current condition remain approximate. Closed exterior doors; no interior access.'};
