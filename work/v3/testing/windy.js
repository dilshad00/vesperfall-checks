// The wind rises and falls by itself, storms are stronger, and leaves come from trees, ride it and lie down. node testing/sim.mjs testing/windy.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {windOf} from '../wind'
import {setHour} from '../days'
import {hypot} from '../core'
const go=(kind,t)=>{const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,11);w.warp(40,60,0,0);w.s.weather={kind,until:1e9,count:0};let lo=9,hi=0,sum=0,most=0,lay=0,far=0,ms=0;for(let i=0;i<t*60;i++){w.halt=0;w.beasts=[];w.step(1/60);const a=windOf(w)[2];lo=Math.min(lo,a);hi=Math.max(hi,a);sum+=a;const l=w.fallen?.l||[];most=Math.max(most,l.length);if(l.some(q=>q.lie>0))lay=1;for(const q of l){far=Math.max(far,hypot(q.x-w.p.x,q.z-w.p.z));assert.ok(q.y>=q.g-.3||q.g==null,'under the ground');assert.ok(Number.isFinite(q.x+q.y+q.z))}}return {lo,hi,mean:sum/t/60,most,lay,far,trees:w.fallen?.trees.length}}
const a=go('clear',40),b=go('storm',40);console.log(a,b);assert.ok(a.hi-a.lo>.1,'always the same');assert.ok(b.mean>a.mean*1.5,'a storm is no stronger');assert.ok(a.trees>0&&a.most>3&&b.most>a.most,'leaves '+a.most+' '+b.most);assert.ok(a.lay||b.lay,'none comes to rest');assert.ok(b.most<=170&&b.far<60);console.log('PASS windy')
