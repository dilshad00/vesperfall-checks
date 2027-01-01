import {v,at,sin,cos,min,max,abs,hypot,clamp,floor} from './core'
import {pack} from './shops'
import {shrubsNear} from './flora'
import {reachOf} from './shovel'
import {shake} from './combat'
// The hoe takes the green off the ground: grass, flowers, ferns and bushes come out
// with their roots, and bare raked earth is left. It stays bare for some five days.
export const REACH=.66
export function hoeAt(w,x,z,R=REACH){
 const L=w.land;if(L.deck(x,z)!=null||L.wet?.(x,z,.03))return 0
 let n=L.dirt.hoe(x,z,R);const bushes=shrubsNear(L,x,z,R+.45);for(const o of bushes){n+=L.dirt.hoe(o.x,o.z,.5);const c=v(o.x,o.y+.4,o.z);w.leaves?.(c,0,16);w.fx('creak',c,0)}
 if(n)L.shrubs?.clear();if(bushes.length&&!w.silent){const P=pack(w.s),k=bushes.length;P.stick=(P.stick||0)+k;P.fibre=(P.fibre||0)+k;w.say('+'+k+(k>1?' sticks':' stick')+', +'+k+' bast',1.2)}
 return n
}
export function stroke(w){
 const p=w.p,[x,z]=reachOf(w);if(p.mount)return w.say('Not from the saddle.',1.4);if(w.land.deck(x,z)!=null){w.fx('clink',v(x,w.land.floor(x,z),z),3);return w.say('Only on open ground.',1.4)}
 const n=hoeAt(w,x,z),c=v(x,w.land.floor(x,z)+.06,z);w.fx('dig',c,5);if(n)w.leaves?.(c,0,9);shake(w,.07);w.hook.vibrate?.(12);w.event('hoed',n)
}
void at;void sin;void cos;void min;void max;void abs;void hypot;void clamp;void floor
