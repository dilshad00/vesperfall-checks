// Hunger and the place of sacrifice: node testing/sim.mjs testing/altar.js [hunger|beacon|blood|dead|child]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {chestOf,liftTied} from '../lasso'
import {makeAltar,altarsOf,light,letUp,takeBlood,drainDead,altarLabel,TOP} from '../altar'
import {thinner,fed,starved} from '../frail'
import {beginFall} from '../impact'
import {pack} from '../shops'
import {gameHours} from '../decay'
import {strength,BLAST} from '../equipment'
import {faceKey,looks} from '../body'
import {isChild} from '../kin'
import {v,PI,hypot,dist} from '../core'
const part=process.argv[3]||'',on=k=>!part||part===k,X=57,Z=30
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z,PI,0);w.beasts=[];return w}
let only=[];const go=(w,s,i={},f)=>{for(let k=0;k<s*60;k++){w.halt=0;w.beasts=[];w.folk=w.s.actors.filter(a=>only.includes(a.id));w.step(1/60,i);if(f?.())return k/60}return null}
const put=(w,id,x,z)=>{const a=w.s.actors.find(a=>a.id===id);Object.assign(a,{x,z,y:w.land.floor(x,z),zone:0,yaw:0,route:[],abed:null,asleep:false});return a}
const bind=(w,a)=>{beginFall(w,a,v(0,0,1),8,'blow');a.tied=1;a.tiedAt=gameHours(w.s);w.anyTied=true;go(w,2);assert.ok(a.fall&&a.hp>0)}
const carry=(w,a)=>{const c=chestOf(a);w.warp(c.x+.6,c.z+.6,PI,0);liftTied(w,a);go(w,2);assert.equal(w.hold?.a,a)}
const bring=(w,a)=>{const A=altarsOf(w.s)[0];carry(w,a);w.p.x=A.x+1.7;w.p.z=A.z;w.p.y=w.land.floor(w.p.x,w.p.z);const e=()=>{w.p.yaw=Math.atan2(A.x-w.p.x,A.z-w.p.z);w.p.pitch=.35;w.updateLook?.()};e();go(w,.6);e();go(w,.05);const t=w.target();assert.equal(t?.type,'altar','not aimed at the altar: '+t?.type);w.use();return A}
const raise=w=>{w.p.yaw=PI/2;makeAltar(w);assert.equal(altarsOf(w.s).length,1,'no altar');go(w,.2);return altarsOf(w.s)[0]}
if(on('hunger')){
 const w=start(),a=put(w,'jonas',X+3,Z);only=['jonas'];go(w,.2);assert.ok(!a.thin);a.coins=0;const role0=faceKey(a);let n=0
 for(let d=0;d<8;d++){a.coins=0;a.fed=-9;for(const h of [12,23.9]){w.s.clock=h;go(w,1.2);a.coins=0}w.s.day++;w.s.clock=.5;go(w,1.2);n=a.thin||n}
 assert.ok(a.hungryDays>=5&&a.thin>.8,'not thin after eight days: '+a.hungryDays+' '+a.thin);assert.ok(a.hp>0&&a.hp<60);const L=looks[faceKey(a)];assert.ok(L.thin>=.75&&faceKey(a)!==role0,'body unchanged');pack(w.s).bread=2;const t0=a.thin;assert.ok(fed(w,a,'bread')&&a.thin<t0&&a.hungryDays===0&&pack(w.s).bread===1);console.log('hunger ok',t0.toFixed(2),'->',a.thin.toFixed(2),'hp',a.hp)
}
if(on('beacon')){
 const w=start(),A=raise(w),a=put(w,'jonas',X-4,Z);only=['jonas'];go(w,.2);bind(w,a);bring(w,a);assert.equal(a.altar,A.i);go(w,3);const c=chestOf(a);assert.ok(hypot(c.x-A.x,c.z-A.z)<.7&&c.y>A.y+TOP-.15&&c.y<A.y+TOP+.5,'not on the slab '+(c.y-A.y).toFixed(2));{const [h,n,l,r]=[0,2,3,6].map(i=>v(...a.fall.points[i])),up=n.sub(h),face=r.sub(l).cross(up).normalize();assert.ok(face.y>.6,'lies face down '+face.y.toFixed(2));for(const i of [0,1,11,14]){const q=a.fall.points[i];assert.ok(Math.abs((q[0]-A.x)*Math.cos(A.yaw)-(q[2]-A.z)*Math.sin(A.yaw))<.42,'hangs over the edge '+i)}}const k0=strength(w.s,'storm');light(w,A);w.p.mana=0;go(w,1);const flow=w.p.mana;assert.ok(flow>15,'no focus '+flow);assert.ok(strength(w.s,'storm')>k0*1.2);w.s.clock+=2;go(w,1);assert.ok(a.thin>.2&&a.thin<.6,'thin '+a.thin);const copy=new World(JSON.parse(w.snapshot()));assert.ok(copy.s.altars[0].who==='jonas'&&copy.s.actors.find(a=>a.id==='jonas').fall,'lost by saving')
 w.s.clock+=5;go(w,1);assert.ok(starved(a)&&a.hp>0&&a.frail===4&&!A.lit&&!w.s.beacon,'must stay alive');letUp(w,A);go(w,12);assert.ok(!a.fall&&a.hp>0&&a.altar==null,'did not get up');console.log('beacon ok',flow.toFixed(1),a.hp)
}
if(on('blood')){
 const w=start(),A=raise(w),a=put(w,'jonas',X-4,Z);only=['jonas'];go(w,.2);bind(w,a);bring(w,a);go(w,2);w.p.tool=0;w.p.armed=true;w.p.edge=40;w.p.yaw=Math.atan2(A.x-w.p.x,A.z-w.p.z);w.p.pitch=.4;w.hit();go(w,1.5);assert.equal(a.hp,0,'still alive');assert.equal(A.bowl,1);go(w,4);const c=chestOf(a);assert.ok(hypot(c.x-A.x,c.z-A.z)<.8,'fell off');const k0=strength(w.s,'fire');w.p.mana=3;takeBlood(w,A);assert.ok(strength(w.s,'fire')>k0*1.3&&w.p.mana===100&&!A.bowl&&w.s.slain===1);w.s.day+=2;assert.ok(strength(w.s,'fire')>k0&&strength(w.s,'fire')<k0*1.1);carry(w,a);go(w,.2);assert.equal(A.who,null);console.log('blood ok',altarLabel(w,A).join(' / '))
}
if(on('dead')){
 const w=start(),A=raise(w),a=put(w,'crow',X-4,Z);only=['crow'];go(w,.2);a.hp=0;a.diedAt=gameHours(w.s);beginFall(w,a,v(0,0,1),20,'blow');go(w,2);bring(w,a);go(w,2);assert.equal(A.who,'crow');drainDead(w,A);assert.equal(A.bowl,.5);drainDead(w,A);assert.equal(A.bowl,.5);console.log('dead ok')
}
if(on('child')){
 const w=start(),A=raise(w),k=w.s.actors.find(a=>isChild(w.s,a)&&a.hp>0);assert.ok(k);only=[k.id];put(w,k.id,X-4,Z);go(w,.2);beginFall(w,k,v(0,0,1),8,'blow');go(w,1);carry(w,k);w.hold.a=k;const {offer}=await import('../altar');assert.ok(!offer(w,A)&&!A.who&&k.altar==null);thinner(k,.0);console.log('child ok')
}
void dist;void BLAST
