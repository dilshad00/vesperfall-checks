// Map of heights, ways (w), walls (#) and water (~): node testing/sim.mjs testing/relief.js x0 x1 z0 z1 step
import {World} from '../world'
import {wayAt,onPlot} from '../places'
import {onWay} from '../upkeep'
const w=new World(),[x0,x1,z0,z1,s]=process.argv.slice(3).map(Number);let h='     ';for(let x=x0;x<=x1;x+=s)h+=String(x).padStart(5);console.log(h)
for(let z=z0;z<=z1;z+=s){let l=String(z).padStart(5);for(let x=x0;x<=x1;x+=s){const y=w.land.ground(x,z),b=w.town.boxes.some(b=>x>b.minX-s/2&&x<b.maxX+s/2&&z>b.minZ-s/2&&z<b.maxZ+s/2);l+=((onWay(x,z)?'w':b?'#':w.land.water?.(x,z)?.y>y?'~':'')+y.toFixed(1)).padStart(5)}console.log(l)}
