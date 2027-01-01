// A held spell may tremble. It may never shake the view so hard that nothing can be seen.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {cameraFeel} from '../combat'
import {BLAST,STORM} from '../equipment'
import {v,PI} from '../core'
for(const [name,tool] of [['charged ball',BLAST],['fire beam',2],['storm beam',STORM]]){
 const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=true;w.air.rain=0;w.warp(33,67.5,PI,0);w.folk=[];w.p.tool=tool;let most=0,off=0,held=0
 for(let k=0;k<240;k++){w.p.mana=100;w.pressed=true;w.step(1/60,{cast:true});if(w.cast)held++;most=Math.max(most,w.p.shake?.power||0);const e=v(0,0,0),c=cameraFeel(w,e,v(0,0,1));off=Math.max(off,c.eye.length())}
 assert.ok(held>60,name+' was never held '+held);assert.ok(most<=.02,name+' shakes '+most);assert.ok(off<.003,name+' moves the eye '+off);console.log('PASS',name,'power',most.toFixed(3),'eye moves',(off*1000).toFixed(1)+' mm')
}
