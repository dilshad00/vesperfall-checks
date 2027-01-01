// Heaviest models as seen from far and near.
import {World} from '../world'
const w=new World(),l=w.town.objects.map(o=>[o.id,o.far.i.length/3,o.near.i.length/3]).sort((a,b)=>b[1]-a[1]);console.log(l.slice(0,9).map(x=>x.join(' ')).join('\n'))
