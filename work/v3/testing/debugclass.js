import {World} from '../world'
import {setHour} from '../days'
import {dist} from '../core'
const w=new World();w.s.safe=true;w.p.mount=false;setHour(w.s,8);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(-78,60,0,0)
let was={};for(let k=0;k<60*150;k++){w.halt=0;w.beasts=[];w.s.clock=8;w.step(1/60);for(const a of w.folk){const q=a.class;if(q&&was[a.id]!==q){was[a.id]=q;(was.n??={})[a.id]=((was.n)[a.id]||0)+1}}if(k%(60*30)===0)console.log((k/60)|0,w.folk.filter(a=>a.class).map(a=>a.name+' '+a.x.toFixed(1)+','+a.z.toFixed(1)+' to '+a.class.p.x.toFixed(1)+','+a.class.p.z.toFixed(1)+' d '+dist(a,a.class.p).toFixed(1)+(a.class.there?' there':'')+' stuck '+(a.stuck||0).toFixed(1)+' i'+a.class.i+' new '+was.n[a.id]).join(' | '))}
