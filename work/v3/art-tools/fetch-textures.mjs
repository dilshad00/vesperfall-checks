// Fetches the CC0 materials from Poly Haven: node fetch-textures.mjs <folder>
import fs from 'node:fs'
import path from 'node:path'
export const names=['medieval_blocks_05','medieval_blocks_03','rock_face_03','red_brick_03','rock_wall_08','roof_slates_03','roof_slates_02','worn_cracked_plaster','weathered_planks','monastery_stone_floor','cobblestone_floor_08','natural_walnut_veneer','old_wood_floor','velour_velvet','quatrefoil_jacquard_fabric','rusty_metal_02']
const dir=process.argv[2];fs.mkdirSync(dir,{recursive:true});const head={headers:{'User-Agent':'asset-fetch/1.0'}},jobs=[]
for(const n of names)jobs.push((async()=>{
 const j=await (await fetch('https://api.polyhaven.com/files/'+n,head)).json(),want={diff:['Diffuse','diff'],nor:['nor_gl'],ao:['AO','ao']}
 for(const [k,keys] of Object.entries(want)){const key=keys.find(x=>j[x])||Object.keys(j).find(x=>keys.some(q=>x.toLowerCase().includes(q.toLowerCase()))),f=j[key]?.['1k'],u=f?.jpg?.url||f?.png?.url;if(!u){console.log(n,'has no',k,Object.keys(j).join());continue}const out=path.join(dir,n+'_'+k+path.extname(u));if(fs.existsSync(out))continue;fs.writeFileSync(out,Buffer.from(await (await fetch(u,head)).arrayBuffer()))}
})().catch(e=>console.log(n,e.message)))
await Promise.all(jobs);console.log(fs.readdirSync(dir).length,'files')
