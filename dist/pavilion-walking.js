import {pavilionGeometry} from './pavilion-data.js?v=d7492630d838';
import {PAVILION_BALCONY,PAVILION_LANDING} from './pavilion-parts.js?v=d7492630d838';
export function pavilionDeckPatches(g=pavilionGeometry()){
 return [...PAVILION_BALCONY,...PAVILION_LANDING].map(p=>({...p,minimumY:g.floorRL-.42,heightAt:()=>g.floorRL+.02}));
}
