import {pavilionGeometry} from './pavilion-data.js?v=c21f94edc6ac';
import {PAVILION_BALCONY,PAVILION_LANDING} from './pavilion-parts.js?v=c21f94edc6ac';
export function pavilionDeckPatches(g=pavilionGeometry()){
 return [...PAVILION_BALCONY,...PAVILION_LANDING].map(p=>({...p,minimumY:g.floorRL-.42,heightAt:()=>g.floorRL+.02}));
}
