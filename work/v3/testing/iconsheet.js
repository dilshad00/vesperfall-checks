// All item pictures on one sheet: node testing/sim.mjs testing/iconsheet.js
import {picture} from '../icons'
import {writeFileSync} from 'node:fs'
const keys='apple bread cheese fish pie roast mead meat bandage draught focus arrows whet sword sword1 sword2 axe axe1 bow0 bow1 bow2 spade plate helm robe jerkin shirt legs cape scarf gloves fur quiver log hide bell key scale coins stick billet fibre rope feather fire dye0 dye2 dye5 robe3 cape2'.split(' '),O=104,W=11,H=Math.ceil(keys.length/W),B=Buffer.alloc(W*O*H*O*3,0x26),t=Date.now()
keys.forEach((k,i)=>{const p=picture(k),X=i%W*O,Y=(i/W|0)*O;let n=0;for(let y=0;y<O;y++)for(let x=0;x<O;x++){const o=(y*O+x)*4,a=p[o+3]/255,q=((Y+y)*W*O+X+x)*3;if(a)n++;for(let j=0;j<3;j++)B[q+j]=B[q+j]*(1-a)+p[o+j]*a}if(n<300)throw Error('empty picture '+k)})
writeFileSync('shots/icons.ppm',Buffer.concat([Buffer.from(`P6 ${W*O} ${H*O} 255\n`),B]));console.log('PASS',keys.length,'pictures in',Date.now()-t,'ms')
