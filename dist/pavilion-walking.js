import {pavilionGeometry} from './pavilion-data.js?v=a74430cc0b5f';
import {PAVILION_BALCONY,PAVILION_LANDING} from './pavilion-parts.js?v=a74430cc0b5f';
export function pavilionDeckPatches(g=pavilionGeometry()){
 return [...PAVILION_BALCONY,...PAVILION_LANDING].map(p=>({...p,minimumY:g.floorRL-.42,heightAt:()=>g.floorRL+.02}));
}
