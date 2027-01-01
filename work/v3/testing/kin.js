// Families: births, growing up, play, and learning a trade.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {birth,ageOf,isBaby,isChild,sizeOf,stepKin,GROWN,BABY,near,CAP,FOLK,person} from '../kin'
import {gameHours} from '../decay'
import {pose} from '../motion'
import {v,dist,hypot} from '../core'
const only=process.argv[3],run=(n,f)=>{if(only&&!n.includes(only))return;const t=performance.now();console.log('PASS',n,f()||'',(performance.now()-t|0)+' ms')}
const fresh=(h=10)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(0,30);setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};return w}
const get=(w,id)=>w.s.actors.find(a=>a.id===id),step=(w,t)=>{for(let i=0;i<t*60;i++)w.step(1/60)},on=(w,h)=>{const d=w.s.day,t=gameHours(w.s)+h;w.s.day=Math.floor(t/24);w.s.clock=t%24;w.s.night=w.s.clock>20.2||w.s.clock<5.7}
run('born: couples have children in time, never too many, and only while both live',()=>{
 const w=fresh();w.s.hollow.stage=[10,10,10,10];for(let i=0;i<400;i++){on(w,6);stepKin(w);w.growUp()}
 const kids=w.s.actors.filter(a=>a.born!=null);assert.ok(kids.length>=4,'only '+kids.length);assert.ok(w.s.actors.filter(a=>a.hp>0&&person(a)).length<=FOLK+4,'overcrowded');assert.equal(new Set(kids.map(a=>a.id)).size,kids.length)
 for(const a of kids){assert.equal(a.parents.length,2);assert.ok(near(w.s,a,get(w,a.parents[0]))===2)}
 const q=fresh();get(q,'wat').hp=0;for(const id of ['dunstan','torvald','hob','hollis'])get(q,id).hp=0;for(let i=0;i<200;i++){on(q,6);stepKin(q)}assert.equal(q.s.actors.filter(a=>a.born!=null).length,0)
 let most=0;const r=fresh();for(let i=0;i<300;i++){on(r,6);stepKin(r);most=Math.max(most,r.s.actors.filter(a=>a.born!=null&&isChild(r.s,a)).length)}assert.ok(most<=CAP);return kids.length+' born in 100 days: '+kids.map(a=>a.name).slice(0,8).join(', ')
})
run('play: a baby is carried, a child walks, follows and runs, and cannot be hurt',()=>{
 const w=fresh(),m=get(w,'maud'),a=birth(w,m,get(w,'wat'));w.growUp();step(w,2);assert.ok(m.infant&&!w.folk.includes(a));assert.ok(pose(m,1,()=>0).items.length)
 a.born=gameHours(w.s)-BABY-6;step(w,3);assert.ok(w.folk.includes(a)&&!m.infant,'not walking');assert.ok(a.size>.48&&a.size<.62,'size '+a.size)
 const b=birth(w,m,get(w,'wat'));b.born=gameHours(w.s)-BABY-40;const tasks=new Set();let moved=0,x=a.x,z=a.z;for(let i=0;i<60*130||i<60*420&&tasks.size<3;i++){w.step(1/60);tasks.add(a.task.split(' ')[0]);moved+=hypot(a.x-x,a.z-z);x=a.x;z=a.z}
 assert.ok(moved>40,'moved '+moved);assert.ok(tasks.size>=3,[...tasks].join());assert.ok(dist(a,{x:55,z:9})<45)
 w.damage(a,500,'blade',true,v(a.x,a.y+.6,a.z),v(0,0,1));assert.equal(a.hp,100);assert.ok(a.scared>w.s.time)
 setHour(w.s,21.5);step(w,50);assert.ok(a.asleep||a.abed,'not in bed: '+a.task);return [...tasks].join(', ')+', '+Math.round(moved)+' m'
})
run('trade: grown children take up work, first what a dead neighbour left behind',()=>{
 const w=fresh(),a=birth(w,get(w,'maud'),get(w,'wat'));a.skills={oswin:9,wat:2};a.born=gameHours(w.s)-GROWN-1;step(w,3);assert.ok(a.grown);assert.equal(a.trade,'oswin');assert.ok(!a.size);step(w,45);assert.ok(/mill|flour|sacks|sails|Walking/.test(a.task),a.task)
 const b=birth(w,get(w,'maud'),get(w,'wat'));get(w,'edda').hp=0;b.skills={wat:50};b.born=gameHours(w.s)-GROWN-1;step(w,2);assert.equal(b.trade,'edda',b.trade)
 const back=new World(JSON.parse(w.snapshot()));assert.equal(get(back,a.id).trade,'oswin');assert.ok(back.folk.some(q=>q.id===a.id))
 const t=get(w,'tib');assert.ok(isChild(w.s,t)&&t.size<1);on(w,90);step(w,2);assert.ok(t.grown&&t.trade,'tib '+t.trade);return w.tradeName(a)+', '+w.tradeName(b)+', '+w.tradeName(t)
})
