// Level, free ground for a large house: node testing/sim.mjs testing/site.js <half width> <half depth>
import {World} from '../world'
import {wayAt} from '../places'
import {river} from '../layout'
const w=new World(),hx=+process.argv[3]||10,hz=+process.argv[4]||8,out=[]
for(let x=-90;x<=40;x+=3)for(let z=-20;z<=110;z+=3){let lo=99,hi=-99,bad=false;for(let i=-1;i<=1&&!bad;i+=.5)for(let j=-1;j<=1;j+=.5){const X=x+i*(hx+2),Z=z+j*(hz+2),y=w.land.ground(X,Z);lo=Math.min(lo,y);hi=Math.max(hi,y);if(wayAt(X,Z).d<2||Math.abs(Z-river(X))<6||w.town.boxes.some(b=>Math.abs((b.x??(b.x0+b.x1)/2)-X)<2.5&&Math.abs((b.z??(b.z0+b.z1)/2)-Z)<2.5)){bad=true;break}}if(!bad&&hi-lo<(+process.argv[5]||1.6))out.push([x,z,(hi-lo).toFixed(2),lo.toFixed(2),Math.hypot(x,z).toFixed(0)])}
out.sort((a,b)=>a[2]-b[2]);console.log(out.slice(0,30).map(q=>q.join(' ')).join('\n')||'none');console.log(JSON.stringify(w.town.boxes[0]))
