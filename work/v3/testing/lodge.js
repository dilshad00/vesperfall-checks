// The scene "Lodge" of Village life: is the house finished in time?
import {World} from '../world'
import {chapters,prepareScene} from '../view'
const i=chapters.findIndex(c=>c.title==='Lodge'),c=chapters[i]
for(let k=0;k<3;k++){const w=new World();w.s.safe=true;w.p.mount=false;w.warp(.7,11.8);w.hook={};prepareScene(w,i);while(w.s.time+.008<c.start)w.step(1/60,{},true);let t=0,done=0;while(t<26){for(let j=0;j<(c.pace||1);j++)w.step(1/60,{},true);t+=1/60;if(w.s.lodge>=10&&!done){done=t;break}}console.log('lodge',w.s.lodge,'finished after',done.toFixed(2),'s of 16.16')}
