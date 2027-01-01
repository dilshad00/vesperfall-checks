import spellsURL from '../art/book/spells.webp'
import craftsURL from '../art/book/crafts.webp'
import placesURL from '../art/book/places.webp'
import beastsURL from '../art/book/beasts.webp'
import {sin,cos,abs,min,max,floor,PI,TAU,hash,clamp} from './core'
// Drawings that live. Each is one cell of a painted sheet; what moves in it is
// said by a few words: wave (rows of the picture sway), bob, stretch, spin, glow,
// and motes drawn as ink on top. White is paper: the page multiplies it away.
const URLS={spells:spellsURL,crafts:craftsURL,places:placesURL,beasts:beastsURL},sheets={},W=384,H=1024/3
export const sheet=k=>{if(!sheets[k]){const i=sheets[k]=new Image();i.src=URLS[k]||'';i.decoding='async'}return sheets[k]}
const cut=(q,x,y,w,h,X=x,Y=y,Wd=w,Hd=h)=>{if(w>.5&&h>.5)q.c.drawImage(q.img,q.x+x,q.y+y,w,h,X,Y,Wd,Hd)}
const white=(q,x,y,w,h)=>{q.c.fillStyle='#fff';q.c.fillRect(x,y,w,h)},px=(a,...f)=>f.map((v,i)=>v*(i%2?H:W))
const wave=(x,y,w,h,amp,o={})=>(q,t)=>{const [X,Y,Wd,Hd]=px(0,x,y,w,h),n=3;white(q,X,Y,Wd,Hd);for(let r=0;r<Hd;r+=n){const u=r/Hd,free=o.pin==='bottom'?1-u:o.pin==='top'?u:1,d=amp*free*(sin(r*(o.len||.05)+t*(o.speed||4))+.5*sin(r*.11-t*(o.speed||4)*1.6));cut(q,X,Y+r,Wd,min(n,Hd-r),X+d,Y+r,Wd,min(n,Hd-r)+.6)}}
const bob=(x,y,w,h,ax,ay,s=1.6,ph=0)=>(q,t)=>{const [X,Y,Wd,Hd]=px(0,x,y,w,h);white(q,X,Y,Wd,Hd);cut(q,X,Y,Wd,Hd,X+ax*sin(t*s+ph),Y+ay*sin(t*s*1.13+ph),Wd,Hd)}
const stretch=(x,y,w,h,ay,s=1.8)=>(q,t)=>{const [X,Y,Wd,Hd]=px(0,x,y,w,h),d=ay*(.5+.5*sin(t*s));white(q,X,Y-abs(ay),Wd,Hd+abs(ay));cut(q,X,Y,Wd,Hd,X,Y-d,Wd,Hd+d)}
const spin=(x,y,r,s)=>(q,t)=>{const c=q.c,X=x*W,Y=y*H,R=r*W;c.save();c.beginPath();c.arc(X,Y,R,0,TAU);c.clip();c.translate(X,Y);c.rotate(t*s);cut(q,X-R,Y-R,R*2,R*2,-R,-R,R*2,R*2);c.restore()}
const glow=(x,y,r,rgb,a=.3,s=2,o={})=>(q,t)=>{const c=q.c,X=x*W+(o.dx||0)*sin(t*.7+x*9),Y=y*H+(o.dy||0)*sin(t*.9+y*7),R=r*W*(1+.12*sin(t*s)),g=c.createRadialGradient(X,Y,0,X,Y,R),A=a*(.65+.35*sin(t*s*1.3+x*20));g.addColorStop(0,`rgba(${rgb},${A})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(X-R,Y-R,R*2,R*2)}
// Motes on a path of their own: at(i, u) gives place, size and strength.
const motes=(n,life,colour,at,shape)=>(q,t)=>{const c=q.c;for(let i=0;i<n;i++){const u=(t/life*(.8+.4*hash(i,3))+hash(i,9))%1,[x,y,r,a=1]=at(i,u);c.globalAlpha=clamp(a);c.fillStyle=c.strokeStyle=typeof colour==='function'?colour(i):colour;if(shape)shape(c,x*W,y*H,r,u,i);else{c.beginPath();c.arc(x*W,y*H,r,0,TAU);c.fill()}}c.globalAlpha=1}
const sparks=(x,y,wide,high,n=16)=>motes(n,1.7,i=>['#e8891c','#c9531a','#f0b23a'][i%3],(i,u)=>[x+wide*(hash(i,5)-.5)*(1+u)+.02*sin(u*9+i),y-high*u,2.6*(1-u)+.4,1-u])
const leaf=(c,x,y,r,u,i)=>{c.save();c.translate(x,y);c.rotate(u*9+i);c.beginPath();c.ellipse(0,0,r,r*.42,0,0,TAU);c.fill();c.lineWidth=.7;c.strokeStyle='#5a3a1c';c.stroke();c.restore()}
const flake=(c,x,y,r,u,i)=>{c.lineWidth=.9;for(let k=0;k<3;k++){const a=k*PI/3+u*2;c.beginPath();c.moveTo(x-cos(a)*r,y-sin(a)*r);c.lineTo(x+cos(a)*r,y+sin(a)*r);c.stroke()}}
const snow=motes(26,5,'#7f9cc4',(i,u)=>[hash(i,1)+.03*sin(u*8+i),u*1.02,2+2*hash(i,2),.85*sin(u*PI)],flake)
const bolts=(from,ends)=>(q,t)=>{const c=q.c,k=floor(t*13);c.lineCap='round';ends.forEach((e,j)=>{if(hash(k,j)<.35)return;for(const [w,col] of [[5,'rgba(120,160,255,.35)'],[1.6,'rgba(60,90,220,.9)']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(from[0]*W,from[1]*H);for(let i=1;i<=7;i++){const u=i/7,s=i<7?16:0;c.lineTo((from[0]+(e[0]-from[0])*u)*W+s*(hash(k*7+i,j)-.5)*2,(from[1]+(e[1]-from[1])*u)*H+s*(hash(k*5+i,j+9)-.5)*2)}c.stroke()}})}
const water=(x,y,w,h,a=3)=>wave(x,y,w,h,a,{len:.22,speed:2.2})
export const LIFE={
 spells:[
  [wave(.36,0,.42,.56,9,{pin:'bottom',len:.045,speed:6}),sparks(.55,.5,.22,.5)],
  [glow(.5,.42,.3,'80,200,90',.34),motes(14,2.6,'#6fb552',(i,u)=>[.36+.32*hash(i,2)+.02*sin(u*7+i),.5-.42*u,2.4*(1-u)+.6,sin(u*PI)])],
  [wave(.0,.0,1,.44,6,{len:.03,speed:3}),wave(.12,.44,.72,.4,10,{pin:'bottom',len:.02,speed:3.4}),motes(9,3.4,i=>['#b7742a','#8a9a3c','#a4542a'][i%3],(i,u)=>[-.05+1.1*u,.18+.4*hash(i,4)-.16*sin(u*PI*1.4),6,sin(u*PI)],leaf)],
  [wave(.08,.04,.86,.68,6,{pin:'bottom',len:.012,speed:1.7}),motes(9,4.2,'#e8b8c4',(i,u)=>[.25+.5*hash(i,2)+.07*sin(u*6+i),.15+.75*u,4,sin(u*PI)],leaf)],
  [bob(.0,.02,1,.5,2,7,1.5),glow(.5,.36,.4,'240,190,60',.12)],
  [bolts([.36,.33],[[.76,.12],[.84,.42],[.7,.86]]),glow(.36,.33,.12,'110,150,255',.35,9)],
  [snow,glow(.5,.34,.26,'140,180,240',.24)],
  [stretch(0,.02,1,.96,5,5),glow(.5,.5,.36,'255,150,30',.26,6),motes(22,1.3,i=>['#d9661a','#f0a52a'][i%2],(i,u)=>[.5+(.16+.36*u)*cos(i*2.4),.5+(.16+.36*u)*sin(i*2.4),3.2*(1-u)+.5,1-u])],
  [wave(.06,0,.93,.52,7,{len:.03,speed:2}),glow(.68,.26,.3,'120,190,130',.3,1.6)],
  [wave(.04,.0,.6,.22,6,{len:.05,speed:2}),stretch(.2,.2,.34,.54,9,1.4),motes(10,2.4,'#8fae92',(i,u)=>[.2+.5*hash(i,2)+.03*sin(u*8+i),.75-.7*u,3,.7*sin(u*PI)])],
  [bob(.22,.0,.78,.52,3,5,1.8),motes(16,1.6,i=>['#7a5230','#9a744a'][i%2],(i,u)=>[.3+.65*hash(i,2),.15+.6*u*u,2.8,1-u])],
  [wave(.34,.0,.66,.98,5,{len:.035,speed:3.2}),motes(16,1.5,'#5d93b8',(i,u)=>[.4+.55*hash(i,2),.1+.8*u*u,2.2,1-u])]],
 crafts:[[bob(.05,.02,.48,.42,1.6,1.4,3)],[],[],[],[wave(.2,.02,.6,.5,8,{pin:'bottom',len:.045,speed:6}),sparks(.5,.5,.24,.5)],[wave(.24,.0,.5,.16,5,{len:.05,speed:2}),wave(.3,.5,.42,.24,5,{pin:'bottom',speed:6}),sparks(.5,.62,.24,.2,8)],[],[stretch(0,.04,1,.92,2,1.2)],[motes(12,.9,'#d8a860',(i,u)=>[.42-.36*u*hash(i,2),.5+.5*u*u-.36*u*hash(i,4),3.4,1-u])],[],[],[bob(.0,.0,1,.86,1,2.4,3.4)]],
 places:[[motes(7,4,'#a79c92',(i,u)=>[.52+.07*u+.02*sin(u*7+i),.12-.12*u,5+9*u,.3*sin(u*PI)])],[water(.02,.76,.96,.2)],[snow,glow(.42,.72,.13,'250,150,40',.5,7)],[water(.02,.64,.7,.3)],[glow(.44,.13,.16,'255,200,80',.6,1.6),water(0,.68,.5,.3,4),motes(6,3,'#8fb4c8',(i,u)=>[.1+.4*u,.75-.1*sin(u*PI)*hash(i,2),3,.7*sin(u*PI)])],[spin(.36,.32,.235,.7),wave(0,.64,.86,.32,3,{pin:'bottom',len:.03,speed:2})],[glow(.5,.2,.22,'140,200,255',.2,1.2)],[glow(.3,.42,.07,'250,220,90',.7,3,{dx:14,dy:12}),glow(.68,.34,.07,'250,220,90',.7,2.4,{dx:18,dy:9}),glow(.5,.62,.06,'250,220,90',.6,2.8,{dx:22,dy:10})],[],[water(.33,.68,.2,.3,2),glow(.4,.3,.12,'255,220,140',.3,1.4)],[glow(.2,.3,.13,'255,160,50',.55,8),glow(.8,.3,.13,'255,160,50',.55,7)],[water(.04,.52,.92,.26,3)]],
 beasts:Array.from({length:12},(_,i)=>i===3?[wave(0,.72,1,.24,4,{len:.12,speed:3}),stretch(.1,.06,.8,.66,5,1.3)]:i===11?[wave(0,.3,1,.66,7,{pin:'top',len:.02,speed:1.8}),glow(.82,.14,.1,'120,200,240',.5,2)]:[stretch(0,.05,1,.9,2.6,1.5+.2*(i%3))])
}
const alive=new Set();let running=false
// Everything drawn at once, for a page that is about to turn.
export function drawNow(){tick(performance.now(),true)}
function tick(now,once=false){
 for(const q of alive){if(!q.canvas.isConnected){alive.delete(q);continue}if(!q.img.complete||!q.img.naturalWidth||now-q.last<(q.fx.length?41:1e9)&&q.drawn)continue;q.last=now;q.drawn=true;const c=q.c;c.globalAlpha=1;white(q,0,0,W,H);cut(q,0,0,W,H);const t=now/1000+q.seed;for(const f of q.fx)f(q,t);q.after?.(q,t)}
 if(once===true)return
 if(alive.size)requestAnimationFrame(t=>tick(t));else running=false
}
export function drawing(kind,i,className=''){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=round(H);canvas.className='sketch '+className
 alive.add({canvas,c:canvas.getContext('2d'),img:sheet(kind),x:(i%4)*W,y:floor(i/4)*H,fx:matchMedia('(prefers-reduced-motion: reduce)').matches?[]:LIFE[kind][i]||[],seed:i*3.7,last:0})
 if(!running){running=true;requestAnimationFrame(t=>tick(t))}return canvas
}
const round=Math.round
