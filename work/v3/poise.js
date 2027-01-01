import {v,max,sin,cos,dist,planar,abs,angleDiff} from './core'
import {interrupt,hostile} from './citizens'
import {flash,dust} from './strikefx'
import {shake} from './combat'
import {tumble} from './impact'
// Footing. Every blow that lands, and every one that is turned aside, shakes a fighter's stand.
// It comes back when nothing happens. Whoever has lost it reels with open guard for a moment, and
// the next blow from near by ends the fight (fight.js finish).
//   a.poise 0..100, a.reel: until when
const REEL=3.4
export const reeling=(w,a)=>(a.reel||0)>w.s.time&&a.hp>0&&!a.fall&&!a.tumble
export function wear(w,a,amount,dir=null){
 if(a.hp<=0||a.role==='wraith'||a.fall||reeling(w,a))return false;a.poise=(a.poise||0)+amount;a.poiseAt=w.s.time
 if(a.poise<100||a.role==='wolf'||!a.role)return false
 a.poise=0;a.reel=w.s.time+REEL;interrupt(w,a);a.guardUntil=0;a.nerve=0;a.openUntil=a.reel;a.nextStrike=a.reel+.3;a.reelFrom=w.s.time;const at=v(a.x,a.y+1.35,a.z);flash(w,at,dir||v(0,1,0),1.15);dust(w,v(a.x,a.y+.9,a.z),dir,1.1);w.fx('block',at,6);w.event('reeling',a.id);shake(w,.3);return true
}
export function stepPoise(w,dt){const t=w.s.time;for(const a of w.folk)if(a.poise>0&&t-(a.poiseAt||0)>2.2)a.poise=max(0,a.poise-34*dt)}
// The one who can be finished now.
export function finishable(w,far=2.9){const p=w.p;let best=null,d0=far;for(const a of w.folk){if(!reeling(w,a)||!hostile(w,a))continue;const d=dist(a,p);if(d<d0&&abs(angleDiff(p.yaw,planar(p,a)))<1.15){best=a;d0=d}}return best}
// A foot against the breast: the body is thrown off the blade.
export function throwOff(w,s){
 const a=s.victim;s.victim=null;if(!a||a.hp<=0)return;const d=v(sin(s.face),0,cos(s.face)),at=v(a.x,a.y+1.15,a.z)
 w.halt=.1;shake(w,.6);w.kick=1;flash(w,at,d,1.5);dust(w,at,d,1.7);w.fx('thump',at,8);w.hook.vibrate?.(45)
 w.damage(a,Math.round(130*(w.s.fang?1.25:1)),'blade',true,at,d);if(a.hp>0)tumble(w,a,d,76,.8);w.event('finished',a.id)
}
