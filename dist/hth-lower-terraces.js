import {hthPoint,hthLocal} from './hth-data.js?v=a74430cc0b5f';
import {terrainHeight} from './terrain.js?v=a74430cc0b5f';

const shape=uv=>uv.map(p=>hthPoint(...p));
// Mod2 labels 55.300 / 56.200 in terrace regions, not wall-top elevations.
// Completed photographs resolve a lower lawn, pale coping, corten strip and
// an eastern stair. These original fitted surfaces do not claim as-built RLs.
export function hthTriangle(points,heights){
 const [a,b,c]=points,den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
 return {points,heights,heightAt(x,z){
  const s=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den,t=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den;
  return s*heights[0]+t*heights[1]+(1-s-t)*heights[2];
 }};
}
const lawnUV=[[43,1],[47,-.5],[59,-.5],[63,1.5],[63,4],[59,6],[47,6],[43,5]],lawn={uv:lawnUV,points:shape(lawnUV),height:55.3};
const upperUV=[[38,9],[40,5],[43,5],[47,6],[59,6],[59,8.5],[63,8.5],[63,17],[61,12],[49,12],[45,12],[42,12]];
// Upper west / stair landing fitted to the model's 56.240 entrance level
// (40mm above the historical 56.200 label). Eastern shared corners follow
// existing plaza grading; triangulation keeps rendering and walking equal.
const upperHeights=[56.24,56.24,56.24,56.24,56.24,56.24,56.24,56.69,56.64,56.34,56.24,56.24];
const upperFaces=[[10,11,0],[0,1,2],[3,4,5],[6,7,8],[9,10,0],[0,2,3],[5,6,8],[8,9,0],[0,3,5],[5,8,0]];
const upperPoints=shape(upperUV),upperTriangles=upperFaces.map(f=>hthTriangle(f.map(i=>upperPoints[i]),f.map(i=>upperHeights[i])));
const steps=Array.from({length:5},(_,i)=>({points:shape([[59,6+i*.5],[63,6+i*.5],[63,6.5+i*.5],[59,6.5+i*.5]]),height:55.3+(56.24-55.3)*(i+1)/5}));
// The planted bank stays within the northern plan boundary. Its outer edge
// vertices meet DEM+60mm (edges interpolate approximately between samples);
// this is a model transition, not a drainage design.
const innerUV=[[43,5],[43,1],[47,-.5],[59,-.5],[63,1.5]],outerUV=[[39,5],[39,-2],[45,-6.5],[59,-6.5],[63,-3]];
const bank=[];
for(let i=0;i<innerUV.length-1;i++){
 const p=shape([innerUV[i],outerUV[i],outerUV[i+1],innerUV[i+1]]),heights=[55.2,terrainHeight(p[1].x,p[1].z)+.06,terrainHeight(p[2].x,p[2].z)+.06,55.2];
 for(const f of [[0,1,2],[0,2,3]])bank.push(hthTriangle(f.map(i=>p[i]),f.map(i=>heights[i])));
}
const bedUV=[[47,6],[59,6],[59,8.35],[50,8.35],[46.5,7.5]],bed={uv:bedUV,points:shape(bedUV),height:56.4};
const view=hthPoint(54,2),target=hthPoint(38,14);
export const HTH_LOWER_TERRACES={lawn,lowerLanding:{points:shape([[59,6],[63,4],[63,6]]),height:55.3},upper:{uv:upperUV,points:upperPoints,triangles:upperTriangles},steps,bank,bed,
 trees:[{u:49,v:7,h:4.8},{u:55,v:7,h:4.2},{u:45,v:-3,h:3.6},{u:60,v:-3,h:4.2}]
};
export const HTH_LOWER_VIEW={id:'health-translation-hub-lower-lawn',name:'Health Translation Hub · lower lawn',code:'C29',kind:'garden',...view,walkFloor:55.3,heading:Math.atan2(target.x-view.x,view.z-target.z),pitch:.12,showSign:false,description:'Lower northern lawn with broad pale coping, corten planting and an eastern stair reconstructed from completed photographs. Historical Mod2 terrace-region RL55.300 informs this model; upper landing is fitted to56.240, not the older56.200 label. Five188mm risers, outlines, trees and a planted bank joining the retained DEM are fitted. No surveyed as-built levels or direct High Street stair are claimed. Hospital context remains incomplete.'};
