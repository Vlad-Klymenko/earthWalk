import {pavilionGeometry} from './pavilion-data.js?v=d275b9dde48f';
import {PAVILION_BALCONY,PAVILION_LANDING} from './pavilion-parts.js?v=d275b9dde48f';
export function pavilionDeckPatches(g=pavilionGeometry()){
 return [...PAVILION_BALCONY,...PAVILION_LANDING].map(p=>({...p,minimumY:g.floorRL-.42,heightAt:()=>g.floorRL+.02}));
}
