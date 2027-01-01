import {shore} from '../layout'
import {baseH} from '../terrain'
const o=[];for(let z=-215;z<=130;z++)o.push(+shore(z).toFixed(2));console.log(JSON.stringify(o))
