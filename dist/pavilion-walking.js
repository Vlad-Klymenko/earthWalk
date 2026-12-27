import {pavilionGeometry} from './pavilion-data.js?v=81714c974384';
import {PAVILION_BALCONY,PAVILION_LANDING} from './pavilion-parts.js?v=81714c974384';
export function pavilionDeckPatches(g=pavilionGeometry()){
 return [...PAVILION_BALCONY,...PAVILION_LANDING].map(p=>({...p,minimumY:g.floorRL-.42,heightAt:()=>g.floorRL+.02}));
}
