import {launch,pageFor} from './look.mjs'
import fs from 'node:fs'
import {crc32} from 'node:zlib'
import {execFileSync} from 'node:child_process'
const fps=+process.env.FPS||24,width=+process.env.W||960,height=+process.env.H||540,preset=process.env.QUALITY||'balanced'
const feature=process.argv.includes('--wood')
const input=feature?'dist/wood.html':'dist/reel.html'
const revision=crc32(fs.readFileSync(input)).toString(16)
const work='captures/'+width+'x'+height+'x'+fps+'-'+preset+(feature?'-wood-':'-vale-')+revision
fs.mkdirSync('shots',{recursive:true})
fs.mkdirSync(work,{recursive:true})
fs.copyFileSync(input,work+'/page.html')
const b=await launch()
let frames
try{
 let p=await pageFor(b,{width,height,file:work+'/page.html'})
 p.setDefaultTimeout(150000)
 await p.waitForFunction(()=>window.reel||window.errorMessage)
 let err=await p.evaluate(()=>window.errorMessage)
 if(err)throw Error(err)
 const meta=await p.evaluate(args=>reel.init(...args),[fps,preset,feature]);frames=meta.frames
 console.log('Rendering',meta)
 const start=Date.now(),sample=process.argv.includes('--proof')
 let drawn=0
 for(let i=0;i<frames;i++){
   if(sample&&!meta.cuts.some(c=>i===c+Math.floor(fps*.75)))continue
   let file=work+'/'+String(i).padStart(5,'0')+'.jpg'
   if(sample)file='shots/'+(feature?'wood-proof-':'reel-')+i+'.jpg'
   if(!sample&&fs.existsSync(file)&&fs.statSync(file).size>4096){
     const first=i
     while(i<frames-1&&fs.existsSync(work+'/'+String(i+1).padStart(5,'0')+'.jpg')&&fs.statSync(work+'/'+String(i+1).padStart(5,'0')+'.jpg').size>4096)i++
     await p.evaluate(args=>{for(let j=args[0];j<=args[1];j++)reel.sample(j,true)},[first,i])
     continue
   }
   let encoded=await p.evaluate(i=>reel.sample(i),i)
   let bytes=Buffer.from(encoded,'base64')
   if(bytes.length<4096)throw Error('Blank frame '+i)
   fs.writeFileSync(file,bytes)
   drawn++
   if(i%16===0||sample||drawn===5)console.log(i,bytes.length,'bytes',((Date.now()-start)/drawn).toFixed(0)+'ms/frame')
 }
 if(!sample){
  let audio=await p.evaluate(()=>reel.soundtrack())
  fs.writeFileSync(work+'/ambience.pcm',Buffer.from(audio,'base64'))
 }
}finally{await b.close()}
if(!process.argv.includes('--proof')){
 const out=feature?'../../outputs/Vesperfall-III-Mothlight.mp4':'../../outputs/Vesperfall-III-gameplay.mp4'
 execFileSync('ffmpeg',['-hide_banner','-loglevel','warning','-y','-framerate',String(fps),'-i',work+'/%05d.jpg','-f','s16le','-ar','44100','-ac','2','-i',work+'/ambience.pcm','-t',String(frames/fps),'-threads','3','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-c:a','aac','-b:a','160k',out],{stdio:'inherit',windowsHide:true})
 console.log('Written',out,fs.statSync(out).size)
}
