// Frosthold stands far from the castle, and saves from before the move follow it.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {HIGH,snowAt,waterAt,beck,FALLS} from '../places'
import {hypot,PI,atan2} from '../core'
const four=['nils','sigrid','torvald','astrid']
{const w=new World();assert.ok(hypot(HIGH.x,HIGH.z+83)>125,'far from the castle');for(const [x,z] of [[-16,-84],[-26,-90],[-45,-95],[0,-120]])assert.ok(snowAt(x,z)<.02,'snow at the castle '+x+','+z);for(const id of four){const a=w.s.actors.find(a=>a.id===id);assert.ok(hypot(a.home.x-HIGH.x,a.home.z-HIGH.z)<20,id)}console.log('PASS no snow at the castle, Frosthold on its own mountain')}
{const old=JSON.parse(JSON.stringify(new World().s));delete old.high;for(const a of old.actors)if(four.includes(a.id))for(const q of [a,a.home]){q.x+=62;q.z+=26}Object.assign(old.player,{x:-60,z:-100,mount:false})
 const w=new World(old);for(const id of four){const a=w.s.actors.find(a=>a.id===id);assert.ok(hypot(a.home.x-HIGH.x,a.home.z-HIGH.z)<20,id+' stayed behind')}assert.ok(hypot(w.p.x+122,w.p.z+126)<.1);const again=new World(JSON.parse(JSON.stringify(w.s)));assert.ok(hypot(again.p.x+122,again.p.z+126)<1,'moved twice');console.log('PASS an old save moves once')}
// The whole road up, on horseback.
{const w=new World();w.s.safe=true;w.folk=[];w.warp(-28,-75,-PI/2);w.p.mount=true;let t=0;for(const [x,z] of [[-40,-81],[-52,-87],[-66,-92],[-80,-97],[-94,-104],[-108,-114],[-118,-121],[-124,-125]]){while(hypot(w.p.x-x,w.p.z-z)>1.2&&t<90){w.p.yaw=atan2(x-w.p.x,z-w.p.z);w.updateLook();w.halt=0;w.step(1/60,{z:1,run:true});t+=1/60}assert.ok(hypot(w.p.x-x,w.p.z-z)<1.5,'stuck at '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1))}console.log('PASS the road to Frosthold, '+t.toFixed(0)+' s at a gallop')}
// The beck: water all the way, never uphill, never floating over its banks.
{const w=new World(),L=w.land;let last=99;for(const c of beck)for(let i=1;i<c.length;i++)for(let k=0;k<=8;k++){const t=k/8,x=c[i-1][0]+(c[i][0]-c[i-1][0])*t,z=c[i-1][1]+(c[i][1]-c[i-1][1])*t,q=waterAt(x,z);if(!q)continue;assert.ok(q.y<=last+.01,'uphill');last=q.y;assert.ok(L.ground(x,z)<q.y,'dry at '+x+','+z);const a=c[i-1],ux=c[i][0]-a[0],uz=c[i][1]-a[1],l=hypot(ux,uz),W=a[3]+(c[i][3]-a[3])*t+.9;if(c!==beck[2]&&t<.9)for(const s of [-1,1])assert.ok(L.ground(x-uz/l*W*s,z+ux/l*W*s)>q.y-.25,'no bank at '+x.toFixed(1)+','+z.toFixed(1)+' side '+s)}
 assert.ok(waterAt(46,-58.6),'ends in the lake');console.log('PASS the beck runs from the castle to the lake')}
