import {pack} from './shops'
import bookURL from '../art/book/book.webp'
import fell from '../art/book/im-fell-english-latin-400-normal.woff2'
import fellItalic from '../art/book/im-fell-english-latin-400-italic.woff2'
import apple from '../art/book/homemade-apple-latin-400-normal.woff2'
import beanie from '../art/book/reenie-beanie-latin-400-normal.woff2'
import {docket} from './law'
import {census,villagesOf} from './growth'
import {drawing,drawNow} from './living'
import {studio,allPaintings,keepPainting,dropPainting} from './painter'
import {ui,min,max,sin,cos,PI,TAU,hypot,clamp,hash,round,floor} from './core'
import {objective,siteName} from './story'
import {goal} from './lessons'
import {debtGoal,huntGoal,raisedNow} from './reckoning'
import {clockText,dayPart,forecast} from './days'
import {learned,costOf} from './equipment'
import {skyJournal} from './skywatch'
import {RECIPES,hindrance} from './craft'
import {GOODS} from './shops'
import {icon} from './icons'
import {trips} from './pages'
import {lens} from './lens'
import {baseH} from './terrain'
import {shore,lighthouse} from './layout'
import {frame,ink,foundSites,onMap,fromMap} from './atlas'

import {ACADEMY,HOSPITAL} from './places'
import {PLANS,modelOf,needOf,needName,layOut,WHERE} from './blueprint'
// The traveller's book: journal, magic, crafts, places, map, beasts, and the
// pictures they paint themselves. Every page is a function that fills a leaf.
const el=(tag,c,parent,text)=>{const e=document.createElement(tag);if(c)e.className=c;if(text!=null)e.textContent=text;parent?.appendChild(e);return e}
const note=(p,text,c='')=>el('p','hand '+c,p,text)
let dressed=false
function dress(){
 if(dressed)return;dressed=true;const face=(n,u,s='normal')=>`@font-face{font-family:'${n}';src:url(${u}) format('woff2');font-style:${s};font-display:swap}`
 el('style','',document.head,face('Fell',fell)+face('Fell',fellItalic,'italic')+face('Apple',apple)+face('Beanie',beanie)+`.book,.side{background-image:url(${bookURL})}`)
}
// ---- what stands on the pages
const MAGIC=[
 [2,'Ember','A bolt of fire that sets light to grass, wood and paper.',['Tap to throw a bolt.','Hold for a stream of flame.','Rain puts it out. So does Frost.'],'not near the hay!!','I still owe Wat a barn'],
 [3,'Mend','Closes wounds, your own or another’s.',['Look at somebody and cast.','Look away, and it heals you.','It cannot wake the dead.'],'Rin says, clean it first','works on dragons, too'],
 [4,'Gale','A push of air, straight ahead.',['Throws furniture and people.','Topples a tree that is nearly cut.','Feeds a fire, or blows it on.'],'hold on to your hat','lost: one good hat'],
 [14,'Nature','Wakes whatever sleeps in the ground. (Matter)',['Hold: felled trees stand up again, slowly.','Bare earth heals, grass and flowers spread.','Tap: a handful of green.'],'for Una’s window','smells of rain'],
 [6,'Grasp','Lifts things from across the room.',['Cast to lift, look to carry.','Logs: hold for up to six. They fly to the white dashes.','Attack throws what you hold.'],'cups. chairs. a goose.','the goose was angry'],
 [7,'Storm','Lightning that leaps from one to the next.',['Tap for a bolt, hold for a stream.','It jumps further in rain.','Never while standing in water.'],'hair will settle. eventually','count one, two, boom'],
 [8,'Frost','Patience, thrown hard.',['Freezes wolves, fires and water.','Ice carries you for half a minute.','Then it does not.'],'do not stop to look at the fish','Thane was right'],
 [9,'Blast','A ball of fire that grows in the hand.',['Tap for a quick throw.','Hold, and ball and burst both grow.','Keep your distance.'],'run. then look back','there was a shed here'],
 [18,'Sunfall','A small sun, grown over the head.',['Hold until it is as large as a cart.','Throw it far. Then farther.','The dust comes first, the cloud after.'],'not in the garden!!','one can see it from Saltmere'],
 [10,'Mortis','It ends what it touches.',['There is no shield against it.','Everybody who sees it will remember.','So will you.'],'I tore this page out once','it was back in the morning'],
 [11,'Raise','Calls the dead, in one of three ways.',['Thrall: it rises and serves.','Restless: it rises and hates.','True Life: breath, flesh, a name.'],'ask them first. how??','be kind to them after'],
 [14,'Earth','The ground is only waiting to be asked. (Matter)',['Hold: it rises out of the ground.','Let go: it flies where you look.','Tap: a hole closes, level and green.'],'fill the hole before supper','I buried my boots once'],
 [14,'Water','It remembers every shape it had. (Matter)',['Hold: draw it from river or puddle.','Let go: it soaks, throws, puts out fire.','Tap: a flooded place runs dry.'],'the cellar!! drain the cellar','air and growing things obey too'],
 [19,'Pale hand','Light that leaves the palms like a pair of blades.',['Tap: right, left, then both.','Hold: it gathers at the hip. Let go: a ring opens.','It follows a sword cut, and leads into one.'],'keep your feet wide!','the grass bent, for a moment']
]
const WOOD=[[8,'Felling','The notch grows where the axe lands. Walk round the trunk, and the tree falls over the deepest cut.','stand clear!'],[9,'Boughs','Cut them off one by one. Strip them by hand for sticks and bast.','keep the straight ones'],[10,'Splitting','Look along the log and strike: halves, billets, sticks. The dotted line shows where it parts.','dry wood sings'],[11,'Carrying','Bend your knees. Logs, deer and the fallen go on the shoulder.','left shoulder tomorrow'],[8,'Building','Lift a log and look: white dashes show where it fits. The shield button turns it upright. Beams go on posts, logs between posts, half logs on beams.','a strut lets the post go'],[10,'Stumps','A stump sprouts again in two days. Out with it, by axe or spade, and the ground stays clear.','leave the good ones'],[11,'Hauling','Three logs fit on the shoulder, fourteen on a sledge.','the horse pulls better']]
const HOW={rope:0,arrows:1,bow:2,bandage:3,fire:4,roast:5,jerkin:6,fur:7}
const PLACES=[['Bellwick','The inn never closes before the last song. Vale builds, Orr fells, Iva feeds everybody.'],['High Court','Five towers, one king, and a ledger that forgets nothing.'],['Frosthold','Plank halls in the snow. The bear Hrim sleeps above them, badly.'],['Saltmere','Boats, nets and gossip. Something large moves under the piers.'],['Gull Light','It wants three logs and a steady hand to burn again.'],['Harrow Farm','Wheat to the horizon. Mind the geese.'],['Glass School','Fire, hands, frost. The mirror in the hall is broken in three places.'],['Mothlight Wood','Trees older than the crown. Do not chase the lights.'],['Newhollow','Every plank carried by somebody who will live there.'],['Cloudrest','Islands on the wind. A bell with no tongue.'],['The Deep','Below the graves the Unburied waits.'],['Mirrormere','So still that the mountains stand in it twice.']]
const BEASTS=[['Red stag','Hears you long before you see him. Come against the wind.'],['Wolf','Never one. Frost holds them, fire scatters them.'],['Hrim','White, old and hungry. He stands up before he strikes.'],['Nerith','Wounds slow her, kindness more so.'],['Rhyl','A thorn in the wing, not malice. Mend it.'],['Fox','Watches your camp. Takes only the cheese.'],['Boar','Charges once. Be elsewhere.'],['Horse','Comes when called. Likes apples and quiet hands.'],['Hare','Faster than your arrow, mostly.'],['Crow','Remembers faces. Feathers for the patient.'],['Goose','Fears nothing under the sky. Best feathers of all.'],['The Pale Magister','He stepped into the Glass to look at the night, and the night kept him.']]
// ---- the map: painted places, and where they lie in the world (atlas.js)
export {onMap,fromMap}
// Name, where it stands, and how far below that the name is written (share of the page).
export const CHART=[['Frosthold',-126,-122,.08],['High Court',0,-92,-.165],['Bellwick',0,6,.06],['Saltmere',128,6,.05],['Gull Light',lighthouse.x,lighthouse.z,.055],['Harrow Farm',62,12,-.066],['Mirrormere',62,-58,.06],['Watch Hill',98,48,.03],['Glass School',50,66,.07],['Amber Pass',0,100,.0],['Newhollow',-48,24,.035],['Mothlight Wood',-88,-38,.0],['Goldleaf Lane',-84,34,.055],['The Crossing',0,-24,-.055]]
const outsideVale=(x,z)=>x<-150||x>165||z<-146||z>118
// Seen only from near by: single doors.
const DOORS=[['Ash & Stag',10,2.5,.016],['Infirmary',-7.5,-5.2,.016],['College',7,-12,.016],['Crypt stairs',-9,-14,-.05],['The lodge',-6.8,3.8,.014],['Iva’s house',22,-1.4,.016],['Sera’s house',-24,12,.016],['Bram’s cabin',-39,-7,.016],['Corvin’s house',11,32,.016],['Hunter’s cabin',-50,-15,.016],['Autumn trail',0,43,0]]
const SAY={'The Crossing':'The old bridge between village and crown.','Watch Hill':'From up here you see the weather an hour early.','Amber Pass':'The gate to everywhere else.','Ash & Stag':'Stew, songs, and a bed upstairs.','Infirmary':'Bandages, and no questions.','College':'Ansel knows why it glows.','Crypt stairs':'Down. Only down.','The lodge':'Una’s home, log by log.','Iva’s house':'It smells of thyme.','Sera’s house':'Nets on the line, boots at the door.','Bram’s cabin':'An axe in the block.','Corvin’s house':'Letters on every shelf.','Hunter’s cabin':'Knock before you enter.','Autumn trail':'Leaves, all the way down.'}
export function onChart(x,z){
 const [X,Y]=onMap(x,z),far=X<.01||X>.99||Y<.01||Y>.985||x<-150||x>165||z<-146||z>118;return {x:clamp(X,.03,.97),y:clamp(Y,.04,.96),far}
}
const CH=[['journal','Journal'],['magic','Magic'],['craft','Crafts'],['build','Building'],['places','Places'],['map','Map'],['beasts','Beasts'],['paint','Pictures']]
// A blueprint as somebody would draw it: every face by its light, every edge in ink.
const drawnPlans=new Map()
function sketch(q){
 const c=el('canvas','draft');c.width=640;c.height=400;const kept=drawnPlans.get(q.id);if(kept){c.getContext('2d').drawImage(kept,0,0);return c}
 const g=c.getContext('2d'),m=modelOf(q),V=m.v,I=m.i,a=.62,b=q.group==='Dark works'?.78:.44,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),X=[],Y=[],D=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
 for(let i=0;i<V.length;i+=12){const x=V[i]*ca-V[i+2]*sa,z=V[i]*sa+V[i+2]*ca,y=V[i+1],u=x,v=-(y*cb)+z*sb;X.push(u);Y.push(v);D.push(z*cb+y*sb);x0=min(x0,u);x1=max(x1,u);y0=min(y0,v);y1=max(y1,v)}
 const k=min(590/(x1-x0),360/(y1-y0)),ox=320-(x0+x1)/2*k,oy=200-(y0+y1)/2*k,T=[];for(let t=0;t<I.length;t+=3){const [p,r,s]=[I[t],I[t+1],I[t+2]],n=(X[r]-X[p])*(Y[s]-Y[p])-(X[s]-X[p])*(Y[r]-Y[p]);if(Math.abs(n)*k*k<.12)continue;T.push([D[p]+D[r]+D[s],p,r,s])}T.sort((p,r)=>p[0]-r[0])
 g.lineJoin='round';for(const [,p,r,s] of T){const i=p*12,l=.62+.3*max(0,V[i+4])+.16*(V[i+3]*.6+V[i+5]*.5),L=(.3*V[i+6]+.6*V[i+7]+.1*V[i+8])*.55+.5,w=min(1,l*L+.12);g.fillStyle=g.strokeStyle=`rgb(${226*w|0},${204*w|0},${164*w|0})`;g.lineWidth=.8;g.beginPath();g.moveTo(X[p]*k+ox,Y[p]*k+oy);g.lineTo(X[r]*k+ox,Y[r]*k+oy);g.lineTo(X[s]*k+ox,Y[s]*k+oy);g.closePath();g.fill();g.stroke()}
 // The outline in brown ink, taken from what has been painted.
 const d=g.getImageData(0,0,640,400),o=d.data,q0=new Uint8ClampedArray(o),at=(x,y)=>(y*640+x)*4;for(let y=1;y<399;y++)for(let x=1;x<639;x++){const i=at(x,y),A=q0[i+3],e=Math.max(Math.abs(A-q0[at(x+1,y)+3]),Math.abs(A-q0[at(x,y+1)+3])),f=Math.abs(q0[i]-q0[at(x+1,y)])+Math.abs(q0[i]-q0[at(x,y+1)]),h=Math.min(1,e/160+max(0,f-16)/70);if(h>.05){o[i]=o[i]*(1-h)+74*h;o[i+1]=o[i+1]*(1-h)+46*h;o[i+2]=o[i+2]*(1-h)+28*h;o[i+3]=Math.max(o[i+3],h*235)}}g.putImageData(d,0,0)
 const keep=document.createElement('canvas');keep.width=640;keep.height=400;keep.getContext('2d').drawImage(c,0,0);drawnPlans.set(q.id,keep);return c
}
export class Book{
 constructor(g){this.g=g;this.at=0;this.art=[]}
 get w(){return this.g.w}
 // The whole book as a list of leaves, left and right in turn.
 leaves(){
  const L=[],mark={},w=this.w,s=w.s,put=(id,...f)=>{if(L.length%2)L.push(p=>this.blank(p));mark[id]??=L.length;L.push(...f)}
  put('journal',p=>this.today(p),p=>this.events(p));put('court',p=>this.court(p),p=>this.lawHow(p));put('people',p=>this.people(p),p=>this.annals(p));put('magic',p=>this.magicList(p),p=>this.magicHow(p));MAGIC.forEach((m,i)=>put('magic'+m[1],p=>this.spellArt(p,m,i),p=>this.spellText(p,m,i)))
  put('craft',p=>this.wood(p,0),p=>this.wood(p,2));put('craft2',p=>this.wood(p,4),p=>this.wood(p,6));for(let i=0;i<RECIPES.length;i+=2)put('recipe'+i,p=>this.recipe(p,RECIPES[i]),p=>RECIPES[i+1]?this.recipe(p,RECIPES[i+1]):this.blank(p))
  put('build',p=>this.buildHow(p),p=>this.buildList(p));put('build2',p=>this.buildFree(p),p=>this.buildSeal(p));for(let i=0;i<PLANS.length;i+=2)put('plan'+i,p=>this.plan(p,PLANS[i]),p=>PLANS[i+1]?this.plan(p,PLANS[i+1]):this.blank(p))
  for(let i=0;i<12;i+=4)put('places',p=>this.pair(p,'places',PLACES,i,'Places'),p=>this.pair(p,'places',PLACES,i+2));put('map',p=>this.atlas(p),null)
  for(let i=0;i<12;i+=4)put('beasts',p=>this.pair(p,'beasts',BEASTS,i,'Beasts'),p=>this.pair(p,'beasts',BEASTS,i+2))
  put('paint',p=>this.easel(p),...this.art.map(a=>p=>this.picture(p,a)),p=>this.nextOne(p));if(L.length%2)L.push(p=>this.blank(p))
  this.mark=mark;return this.list=L
 }
 show(root,arg={}){
  dress();const g=this.g;this.root=root;root.replaceChildren();ui('panelTabs').replaceChildren();ui('panelPurse').hidden=true;ui('panelTitle').textContent='Your book';ui('panelOver').textContent=''
  const b=this.box=el('div','book',root);this.left=el('div','leaf left-leaf',b);this.right=el('div','leaf right-leaf',b);const nav=this.nav=el('nav','ribbons',root);for(const [id,label] of CH){const q=el('button','',nav,label);q.dataset.id=id;q.onclick=()=>this.go(id)}
  for(const [c,d,t] of [['prev',-1,'Back'],['next',1,'On']]){const q=el('button','turn '+c,root);q.setAttribute('aria-label',t);q.onclick=()=>this.turn(d)}
  let x0=null;b.onpointerdown=e=>x0=e.clientX;b.ondragstart=e=>e.preventDefault();b.onpointercancel=()=>x0=null;b.onpointerup=e=>{if(x0!=null&&Math.abs(e.clientX-x0)>46)this.turn(e.clientX<x0?1:-1);x0=null}
  const fit=()=>{const r={width:b.offsetWidth||900,height:b.offsetHeight||400},one=this.single=r.width<r.height;b.classList.toggle('single',one);root.style.setProperty('--u',min(r.width/(one?41:84),r.height/(one?62:38.5))+'px')};fit();this.fit?.disconnect();if(self.ResizeObserver){this.fit=new ResizeObserver(()=>{const was=this.single;fit();if(was!==this.single)this.fill()});this.fit.observe(b)}
  this.leaves();if(arg.go!=null)this.at=this.mark[arg.go]??0;this.at=min(this.at,this.list.length-1);this.fill();b.classList.add('opening');g.sound.fx('page')
  allPaintings().then(l=>{if(!root.isConnected||this.fresh)return;const n=this.art.length;this.art=l;if(n!==l.length){this.leaves();if(arg.go==='paint')this.at=this.mark.paint;this.fill()}})
 }
 go(id){const to=this.mark[id];if(to==null)return;if(this.single?to===this.at:to>>1===this.at>>1)return;this.turn(0,to)}
 fill(){
  if(!this.single)this.at&=~1;const L=this.list,a=this.at;this.left.className='leaf left-leaf';this.right.className='leaf right-leaf';this.left.replaceChildren();this.right.replaceChildren()
  if(this.single){this.left.hidden=true;const f=L[a]||L[a-1];f?.(this.right)}else{this.left.hidden=false;L[a]?.(this.left);if(L[a+1])L[a+1](this.right);else if(L[a+1]===undefined)this.blank(this.right)}
  const now=CH.filter(([id])=>this.mark[id]<=a+(this.single?0:1)).pop()?.[0];for(const b of this.nav.children)b.classList.toggle('now',b.dataset.id===now);this.root.querySelector('.prev').hidden=a<=0;this.root.querySelector('.next').hidden=a+(this.single?1:2)>=L.length
 }
 // A leaf swings over on the stitching: its front is the old page, its back the new one.
 turn(d,to=null){
  if(this.flying)return;const step=this.single?1:2,L=this.list;let next=to??this.at+d*step;if(this.single&&L[next]===null)next+=d||1;next=clamp(next,0,L.length-1);if(next===this.at)return;d=next>this.at?1:-1;this.g.sound.fx('page')
  const b=this.box,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;if(quiet||this.g.testFreeze){this.at=next;this.fill();return}
  this.flying=true;const leaf=el('div','flying '+(d>0?'on':'back'),b),front=el('div','side front',leaf),back=el('div','side reverse',leaf),was=d>0?this.right:this.left,copy=(from,into,c)=>{const q=el('div','leaf '+c,into);const cs=from.querySelectorAll('canvas');q.append(...[...from.childNodes].map(n=>n.cloneNode(true)));q.querySelectorAll('canvas').forEach((k,i)=>{if(cs[i]?.width)try{k.getContext('2d').drawImage(cs[i],0,0)}catch{}})}
  copy(was,front,d>0?'right-leaf':'left-leaf');this.at=next;this.fill();drawNow();const under=d>0?this.left:this.right;if(!this.single)copy(under,back,d>0?'left-leaf':'right-leaf');under.classList.add('waiting')
  setTimeout(()=>under.classList.remove('waiting'),this.single?120:560);setTimeout(()=>{leaf.remove();this.flying=false},720)
 }
 title(p,t,small){const h=el('h2','',p,t);if(small)el('span','by',h,small);return h}
 blank(p){p.classList.add('empty');note(p,['nothing here yet','this side up','the ink is still drying'][this.at%3],'faint centre')}
 // ---- journal
 today(p){const w=this.w,s=w.s;p.classList.add('scrolls');this.title(p,'The Timber Oath');el('p','lead',p,objective(w));for(const [t,x] of [['The Broken Glass',goal(s)],['The Paid Debt',debtGoal(s)],['The raised',huntGoal(s)||raisedNow(s).join(' ')||null],['Cloudrest',s.echo||s.chimed||s.roost?skyJournal(s):null]])if(x){el('h3','',p,t);el('p','',p,x)}if(s.law)note(p,'the watch is looking for me. hide at the infirmary','red');note(p,'Day '+((s.day||0)+1)+', '+dayPart(s)+', '+clockText(s)+(s.zone===0&&forecast[s.weather?.kind]?'. '+forecast[s.weather.kind]:''),'foot')}
 people(p){const s=this.w.s,c=census(s);p.classList.add('scrolls');this.title(p,'The people of the Vale');el('p','lead',p,c.total+' people live here: '+c.children+' children, '+c.old+' of them past sixty.');for(const [n,k] of c.towns){el('p','entry',p,n+' · '+k+' people');const q=villagesOf(s).find(q=>q.name===n);if(q){const b=el('button','text',p,'Mark '+n+' on the map');b.onclick=()=>{s.flag={x:q.x,z:q.z};b.textContent='Marked. Follow the arrow.'}}}
  el('p','item',p,c.houses+' new houses stand, '+c.building+' are being built, and '+c.fields+' new fields have been broken.');if(s.wedding?.phase==='set'){const a=s.actors.find(a=>a.id===s.wedding.a),b=s.actors.find(a=>a.id===s.wedding.b);el('p','item',p,a.name+' and '+b.name+' marry in the chapel at half past one.')}note(p,'every one of them has a name','foot')}
 annals(p){const l=(this.w.s.annals||[]).slice(0,16);p.classList.add('scrolls');this.title(p,'Born, married, buried');if(!l.length)el('p','lead',p,'Nothing has happened yet that needs writing down.');for(const a of l)el('p','entry',p,'Day '+a.day+' · '+a.text)}
 court(p){const w=this.w,s=w.s,l=docket(s);p.classList.add('scrolls');this.title(p,'The king’s board');if(!l.length)el('p','lead',p,'Nobody is wanted, held or waiting for the king. Enjoy it while it lasts.');for(const c of l){el('p','entry',p,c.name+' · '+c.what+'. '+c.text);const b=el('button','text',p,'Mark the place');b.onclick=()=>{s.flag={x:c.at.x,z:c.at.z};b.textContent='Marked. Follow the arrow.'}}
  const old=(s.cases||[]).filter(c=>c.phase==='done').slice(-5).reverse();if(old.length)note(p,'settled: '+old.map(c=>(s.actors.find(a=>a.id===c.by)?.name||'?')+' ('+({hanged:'hanged',served:'served',acquitted:'let go',dead:'died'}[c.end]||'closed')+')').join(', '),'foot')}
 lawHow(p){this.title(p,'The law of the Vale');for(const t of ['Whoever steals, beats or kills is only caught if somebody has seen it. The witness runs to the watch.','If you have seen it yourself, tell any guard. They will believe you.','The hearing is in the High Court between ten and four. Stand before the king when he looks round the hall, and he will listen to you too.','Theft and blows cost days in the cell. For murder there is the meadow west of Bellwick, at four in the afternoon.'])el('p','item',p,t);note(p,'mercy is also a law','red tilt')}
 events(p){const s=this.w.s;this.title(p,'What happened');const l=s.history.slice(0,8);if(!l.length)el('p','',p,'Nothing yet. That will change.');for(const t of l)el('p','entry',p,t);note(p,'lodge '+s.lodge+' of 10 · '+s.stock+' logs on the rack · '+s.food+' bowls of stew','foot');p.classList.add('scrolls')}
 // ---- magic
 magicList(p){const s=this.w.s;this.title(p,'Magic');const g=el('div','medals',p);MAGIC.forEach((m,i)=>{const b=el('button','medal'+(learned(s,m[0])?'':' unknown'),g);b.appendChild(drawing('spells',m[0]===19?5:i));el('span','',b,m[1]);b.onclick=()=>this.go('magic'+m[1])});note(p,s.magic?'twelve of them, so far':'none of them. yet','foot')}
 magicHow(p){const s=this.w.s;this.title(p,'How it works');const c=el('div','circle',p);c.innerHTML=rune();el('p','lead',p,'Magic is borrowed. The loan is called focus, and it comes back with every breath.');for(const t of ['The first five: Ansel, College of Glass.','Frost: Glass School. Bloom: Cloudrest.','A robe brings focus back faster.'])el('p','item',p,t);note(p,'do not read this page aloud!','red foot')}
 spellArt(p,m,i){const known=learned(this.w.s,m[0]);p.classList.add('art');p.appendChild(drawing('spells',m[0]===19?5:i,'big'+(known?'':' unknown')));note(p,known?m[5]:'I have only heard of this one','under')}
 spellText(p,m,i){const s=this.w.s,known=learned(s,m[0]);this.title(p,m[1],costOf(s,m[0])+' focus');el('p','lead',p,m[2]);for(const t of m[3])el('p','item',p,t);const c=el('div','circle small',p);c.innerHTML=rune(i+1);note(p,m[4],'red tilt');if(known){const b=el('button','ink-button',p,'Take it in hand');b.onclick=()=>{if(m[0]===14)this.w.s.matter={Water:1,Nature:3}[m[1]]||0;this.w.equip(m[0]);this.g.close()}}else note(p,'not learned yet','faint foot')}
 // ---- crafts
 wood(p,k){if(!k)this.title(p,'Wood');for(const [i,t,x,n] of WOOD.slice(k,k+2)){const r=el('div','plate',p);r.appendChild(drawing('crafts',i));const q=el('div','',r);el('h3','',q,t);el('p','',q,x);note(q,n)}}
 recipe(p,r){const w=this.w;this.title(p,r.name);p.appendChild(drawing('crafts',HOW[r.id]??0,'mid'));el('p','lead',p,r.what);const n=el('div','needs',p);for(const [k,c] of Object.entries(r.need)){const q=el('span','need',n);q.appendChild(icon(k));el('b','',q,c+' × '+(GOODS[k]?.name||k[0].toUpperCase()+k.slice(1)))}if(r.fire)note(n,'and a fire!','red');const no=hindrance(w,r),b=el('button','ink-button',p,no?'Look at the mat':'Make it now');b.onclick=()=>{this.g.pages.recipe=r.id;this.g.open('gear',{tab:'craft'})}}
 // ---- building: how it is done, and every blueprint with its own page
 buildHow(p){p.classList.add('scrolls');this.title(p,'Building');el('p','lead',p,'There are two ways: lay down a blueprint and fill it, or build freely, piece by piece.');for(const t of ['Choose a page on the right and press “Lay it out”. White lines show where it will stand. The shield turns it, Use lays it down.','Bring what the page asks for. With a log on the shoulder press Use anywhere near the lines: it finds its own place. Three logs on the shoulder go in one after the other.','Furniture, sledge and tombs take things from your pack. Look at the lines and press Use. Any log counts as four billets.','What you carry too much of rests on a log rack or a sledge.'])el('p','item',p,t);note(p,'measure twice. fell once.','red')}
 buildList(p){p.classList.add('scrolls');let last='';for(const [i,q] of PLANS.entries()){if(q.group!==last){last=q.group;el('h3','',p,last);this.shelf=el('div','plans',p)}const b=el('button','text',this.shelf,q.name);b.onclick=()=>this.go('plan'+(i&~1))}}
 buildFree(p){p.classList.add('scrolls');this.title(p,'By hand');for(const t of ['Clear the ground first: the hoe takes grass, flowers and bushes, the pickaxe the boulders, axe and shovel the trees and stumps.','Lift a log: white dashes show what it could become where you look. The shield button turns it: upright a post, lying a sill.','A log across two posts is a beam. Logs between two posts are a wall, one on the other.','A half log lies on two beams as floor, roof or step, or stands in the corner as a strut. Three of them make a door where the axe has opened a wall.','Billets between two posts are a rail.','The axe shortens posts and cuts doors and windows. It also breaks what stands: so do swords, falling trees, fire and Blast. Whatever loses its hold comes down.','Grasp lifts up to six logs and builds with them from afar.'])el('p','item',p,t);note(p,'a strut lets the post go')}
 buildSeal(p){p.classList.add('scrolls');this.title(p,'Of tombs and seals');el('p','lead',p,'I should not have copied this. I copied it twice.');for(const t of ['Break boulders with the pickaxe. The stones go into the pack or onto the sledge. The shovel brings up a few as well.','Lay out the Tomb of sacrifice, or the Crimson Seal, and put the stones in.','Throw the lasso, tie the caught, take them on the shoulder and press Use at a free slab. The dead can be laid there as well.','Light them, and they burn as beacons. The more burn together, the faster focus flows and the harder spells hit. They waste away, but they do not die of it.','The blade fills the basin. Who drinks from it is stronger for good.','A seal takes up to four rings, with thirty-two slabs.'])el('p','item',p,t);note(p,'it hums at night','red')}
 plan(p,q){p.classList.add('scrolls');this.title(p,q.name);const r=el('div','planrow',p);r.appendChild(sketch(q));const n=el('div','planneeds',r),P=pack(this.w.s);for(const [k,c] of Object.entries(needOf(q))){const b=el('span','need',n),h=q.build?null:P[k]||0;b.appendChild(icon({full:'log',half:'billet',quarter:'billet'}[k]||k));const t=el('b',h!=null&&h>=c?'got':'',b,(h!=null?h+' / ':'')+c+' '+needName(k).toLowerCase())}
  const b=el('button','ink-button',n,this.w.s.zone?'Not down here':'Lay it out');b.disabled=!!this.w.s.zone;b.onclick=()=>{this.g.close();layOut(this.w,q.id)};el('p','lead',p,q.what);el('p','item',p,q.build?'Fell a tree, cut short logs, split them along the grain. Three fit on the shoulder, fourteen on a sledge.':Object.keys(q.need).map(k=>WHERE[k]).filter(Boolean).join(' '))}
 pair(p,kind,list,i,title){if(title&&!i)this.title(p,title);for(let k=i;k<i+2;k++){const [t,x]=list[k],r=el('div','plate'+(k%2?' turned':''),p);r.appendChild(drawing(kind,k));const q=el('div','',r);el('h3','',q,t);el('p','',q,x)}}
 // ---- the map
 // One sheet for the whole country, as far as somebody has walked it, with the Vale in its middle. It
 // lies in a lens (lens.js). Round it, always in the same place: nearer, further, where am I.
 table(p,tap){
  const both=!this.single,m=el('div','chart-frame',p);p.classList.add('map-leaf');if(both)this.right.classList.add('under-map');const c=el('div','chart wide',m),L=this.lens=lens(m,c,{most:()=>max(4,this.near(6)),swipe:d=>this.turn(d),tap:(u,v)=>tap(c,u,v),change:z=>{const k=z/this.near(1);m.classList.toggle('close',k>1.75);m.classList.toggle('closest',k>3.9);this.moved?.()}}),tools=el('div','map-tools',p)
  for(const [t,name,f] of [['+','Closer',()=>L.by(1.7)],['−','Further',()=>L.by(1/1.7)],['◎','Where am I?',()=>this.here&&L.go(this.here[0],this.here[1],max(L.zoom,this.near(2.3)))]]){const b=el('button','',tools,t);b.setAttribute('aria-label',name);b.onclick=()=>{f();this.g.sound.fx('tap')}}
  return c
 }
 // The zoom at which a metre of land is k points wide on the screen.
 near(k){const f=this.sheetOf,c=this.lens?.sheet;return f&&c?k*f.span/max(1,c.offsetWidth):2}
 // Whatever one looks at closely is painted anew, as fine as the screen can show it.
 sharpen(c,cv,f){
  const fine=el('canvas','sea',null),s=this.w.s;cv.after(fine);fine.hidden=true;let wait=0
  const draw=()=>{if(!c.isConnected)return;const m=c.parentNode,[x,y,z]=this.lens.view,W=c.offsetWidth*z,H=c.offsetHeight*z,d=min(3,devicePixelRatio||1);m.classList.remove('moving');if(W*d<2150){fine.hidden=true;return}
   const u0=clamp((-x-24)/W),u1=clamp((m.clientWidth-x+24)/W),v0=clamp((-y-24)/H),v1=clamp((m.clientHeight-y+24)/H);let w=(u1-u0)*W*d,h=(v1-v0)*H*d;const k=min(1,Math.sqrt(4.6e6/(w*h)));w=round(w*k);h=round(h*k);if(w<8||h<8)return
   ink(fine,s,f,{u0,v0,u1,v1,w,h});Object.assign(fine.style,{inset:'auto',left:u0*100+'%',top:v0*100+'%',width:(u1-u0)*100+'%',height:(v1-v0)*100+'%'});fine.hidden=false}
  this.moved=()=>{c.parentNode?.classList.add('moving');clearTimeout(wait);wait=setTimeout(draw,170)}
 }
 me(c,X,Y,yaw,words,far){this.here=[X,Y];const q=el('div','me'+(far?' far':''),c);q.style.left=X*100+'%';q.style.top=Y*100+'%';q.innerHTML='<svg viewBox="-20 -20 40 40"><g transform="rotate('+((PI-yaw)*180/PI)+')"><path d="M0-15 9 11 0 5-9 11z"/></g></svg>';el('span','',q,words)}
 // The first look: on an upright page the sheet is wider than the frame.
 settle(){const L=this.lens,k=this.kept;requestAnimationFrame(()=>{if(L!==this.lens)return;k?L.set(...k.at):L.go(this.here?.[0]??.5,this.here?.[1]??.5,clamp(this.near(this.single?1.5:2.05),1,40),true)})}
 atlas(p){
  this.here=null;const w=this.w,s=w.s;let f=null;const c=this.table(p,(c,u,v)=>this.ask(c,u,v,f)),cv=el('canvas','sea',c);f=this.sheetOf=frame(s,w.p,clamp((c.offsetWidth||900)/(c.offsetHeight||500),.8,3));ink(cv,s,f);this.sharpen(c,cv,f)
  // What moves in the Vale: glints, smoke, moths, the light on its rock.
  const live=el('canvas','sea',c),[a,b,W,H]=f.page;live.width=1152;live.height=768;Object.assign(live.style,{inset:'auto',left:a*100+'%',top:b*100+'%',width:W*100+'%',height:H*100+'%'});water(live)
  const put=(n,x,z,d,k,go)=>{const [X,Y0]=f.spot(x,z),b=el('button','pin '+k,c,n),Y=clamp(Y0+d*H,.02,.98);b.style.left=X*100+'%';b.style.top=Y*100+'%';b.onclick=()=>go(X,Y)}
  const main=new Set(['Frosthold','High Court','Bellwick','Saltmere']);for(const [n,x,z,d] of CHART)put(n,x,z,d,main.has(n)?'main':'near',(X,Y)=>this.visit(c,n,X,Y));for(const [n,x,z,d] of DOORS)put(n,x,z,d,'door',(X,Y)=>this.visit(c,n,X,Y))
  const far=(n,x,z,text,to,k='small')=>put(n,x,z,0,k+' below',(X,Y)=>{const b=this.slip(c,X,Y,n,text);if(w.s.zone)note(b,'not from here','red');else if(w.timber.held||w.hold)note(b,'hands full!','red');else{const g=el('button','ink-button',b,'Go there');g.onclick=()=>this.g.travel(...to,.02,false,n)}this.lens.glance(b)})
  for(const q of foundSites(s))far(q.name,q.x,q.z,{hamlet:'A few roofs, a well, and somebody who waves.',farm:'Hay, hens and early mornings.',hut:'One chimney. One chair.',camp:'Ashes and a log to sit on.',ruin:'It was taller once.',stones:'Nobody remembers who set them up, or why.',shrine:'A small light that somebody keeps.'}[q.kind],[q.x+(q.way==='west'?-q.R*.8:2),q.z+(q.way==='west'?0:q.R*.8),q.way==='west'?PI/2:PI])
  const all=census(s).towns;for(const q of villagesOf(s)){const l=(s.built||[]).filter(b=>b.village===q.id),done=l.filter(b=>b.stage>=10).length,n=all.find(t=>t[0]===q.name)?.[1]||0;far(q.name,q.x,q.z,n+(n===1?' soul lives':' people live')+' here. '+(done?done+(done===1?' house stands':' houses stand')+(l.length>done?', '+(l.length-done)+' more being built.':'.'):'The first house is being built.'),[q.x,q.z+8,PI],'small new')}
  far('Alderwick',ACADEMY.x,ACADEMY.z,'The great school. Ask for the headmaster, and wipe your boots.',[ACADEMY.x+2,ACADEMY.z-37,0],'near');far('Saint Alder',HOSPITAL.x,HOSPITAL.z,'Beds, bandages, and people who stay up all night.',[HOSPITAL.x,HOSPITAL.z-17,0],'near')
  if(s.zone)note(p,s.zone===1?'I am under the earth. no map for that.':'I am above this map!','red zone');else{const [X,Y]=f.spot(w.p.x,w.p.z);this.me(c,X,Y,w.p.yaw,'I am here')}
  this.flag(c,(x,z)=>f.spot(x,z));this.settle()
 }
 // A slip of paper beside a place.
 slip(c,X,Y,title,text){c.querySelector('.slip')?.remove();const up=Y>.55,q=el('div','slip'+(up?' up':''),c);q.style.left=X*100+'%';q.style.top=Y*100+(up?-1.5:1.5)+'%';el('h3','',q,title);if(text)el('p','',q,text);this.g.sound.fx('select');return q}
 visit(c,n,X,Y){
  const w=this.w,t=trips.find(t=>t[0]===n),i=PLACES.findIndex(p=>p[0]===n),q=this.slip(c,X,Y,n,i>=0?PLACES[i][1]:SAY[n]||'Tall houses under gold leaves.')
  if(t){if(w.s.zone||w.timber.held||w.hold)note(q,w.s.zone?'not from here':'hands full!','red');else{const b=el('button','ink-button',q,'Go there');b.onclick=()=>this.g.travel(t[1],t[2],t[3],t[4],t[5],t[0])}}this.lens.glance(q)
 }
 // A tap on the open land: what is here, how far is it, and shall I mark it?
 ask(c,u,v,f){const [x,z]=f.from(u,v),name=outsideVale(x,z)?undefined:siteName({s:{zone:0},p:{x,z}});this.mark_(c,u,v,x,z,name)}
 mark_(c,u,v,x,z,name){
  if(c.querySelector('.slip')){c.querySelector('.slip').remove();return}
  const w=this.w,p=w.p,d=hypot(p.x-x,p.z-z),q=this.slip(c,u,v,name||'Somewhere out there',w.s.zone?null:d<6?'I am standing on it.':'About '+(d<100?round(d/5)*5:round(d/10)*10)+' steps from here.'),b=el('button','ink-button',q,'Mark this spot');b.onclick=()=>{w.s.flag={x:round(x*10)/10,z:round(z*10)/10};this.keepView();this.fill();this.g.sound.fx('select');this.g.save()};this.lens.glance(q)
 }
 flag(c,at){const f=this.w.s.flag;if(!f)return;const [X,Y]=at(f.x,f.z);if(X<0||X>1||Y<0||Y>1)return;const b=el('button','flag',c);b.setAttribute('aria-label','My mark');b.style.left=X*100+'%';b.style.top=Y*100+'%';b.innerHTML='<svg viewBox="0 0 24 30"><path d="M5 29V2" class="pole"/><path d="M5 3 21 7 5 14z"/></svg>';b.onclick=()=>{const q=this.slip(c,X,Y,'My mark',this.w.s.zone?null:'About '+round(hypot(this.w.p.x-f.x,this.w.p.z-f.z)/5)*5+' steps from here.'),k=el('button','ink-button',q,'Take it away');k.onclick=()=>{this.w.s.flag=null;this.keepView();this.fill();this.g.sound.fx('tap');this.g.save()};this.lens.glance(q)}}
 keepView(){this.kept={at:this.lens.view};setTimeout(()=>this.kept=null,200)}
 // ---- pictures
 easel(p){this.title(p,'Pictures');el('p','lead',p,'What the eye loves, the hand should keep.');el('p','',p,'Choose a view and paint it. The picture stays in this book.');const b=el('button','ink-button',p,'Paint what I see');b.onclick=()=>this.g.pose();el('p','',p,this.art.length?this.art.length+(this.art.length>1?' pictures so far.':' picture so far.'):'No pictures yet.');note(p,'brushes: washed. (mostly)','foot')}
 // After the last picture there is always an empty page.
 nextOne(p){p.classList.add('art','next-one');note(p,this.busy?'one at a time':this.art.length?'room for the next one':'room for the first one','next-note');const b=el('button','ink-button',p,'New picture');b.disabled=!!this.busy;b.onclick=()=>{if(!this.busy)this.g.pose()}}
 picture(p,a){
  p.classList.add('art');if(!a)return this.nextOne(p)
  const f=el('div','painting',p);if(a.canvas)f.appendChild(a.canvas);else{const i=el('img','',f);i.src=a.data;i.alt=a.name}
  el('p','caption',p,a.name);note(p,a.when,'under');if(!a.canvas){const b=el('button','tear',p,'Tear out');b.onclick=()=>{if(b.dataset.sure){dropPainting(a.id);this.art=this.art.filter(q=>q!==a);this.leaves();this.at=min(this.at,this.list.length-1);this.fill();this.g.sound.fx('page')}else{b.dataset.sure=1;b.textContent='Really tear it out?'}}}
 }
 // Stroke by stroke, while one looks on.
 paint(source){
  const g=this.g,w=this.w,s=w.s,sheet=document.createElement('canvas'),a={id:Date.now(),at:Date.now(),canvas:sheet,name:siteName(w),when:'Day '+((s.day||0)+1)+', '+dayPart(s)};sheet.width=1440;sheet.height=900;{const c=sheet.getContext('2d');c.fillStyle='#f3e8cd';c.fillRect(0,0,1440,900)}this.fresh=this.busy=true
  const ready=studio(source,floor(s.time))
  allPaintings().then(async l=>{this.art=[...l,a];g.open('book',{go:'paint'});this.leaves();const at=this.mark.paint+this.art.length;this.at=this.single?at:at&~1;this.fill()
   const P=await ready;P.canvas.className=sheet.className;if(sheet.isConnected)sheet.replaceWith(P.canvas);a.canvas=P.canvas
   let sound=0,began=null;const quick=g.testFreeze,long=10,step=now=>{if(!P.canvas.isConnected){while(!P.step(4000));}else{if(quick)P.step(99999);else{began??=now;const want=((now-began)/1000/long)**1.15,until=performance.now()+26;while(!P.done&&P.part<min(1,want)&&performance.now()<until)P.step(6);if(want>=1&&P.part>.999)P.step(50)}if(now-sound>(P.stage==='pencil'?900:1000)){sound=now;g.sound.fx(P.stage)}}
    if(!P.done){requestAnimationFrame(step);return}
    a.data=P.canvas.toDataURL('image/webp',.88);const {canvas,...keep}=a,over=()=>{if(this.flying)return setTimeout(over,200);if(g.panel==='book'&&this.at>=this.mark.paint-1)this.fill()};this.busy=this.fresh=false;delete a.canvas;g.sound.fx('ready');over();keepPainting(keep).then(ok=>{if(!ok)w.say('There is no room left to keep the picture.',3)})}
   requestAnimationFrame(step)})
 }
}
// A circle with signs, turning very slowly.
function rune(k=0){
 const n=k?3+k%5:6,pt=(i,r,m=n)=>[round(100+r*sin(i*TAU/m)*1.0),round(100-r*cos(i*TAU/m))].join(' ');let marks='';for(let i=0;i<24;i++){const a=i*15,h=hash(i,k+3);marks+='<path transform="rotate('+a+' 100 100)" d="M100 13v'+(5+h*5).toFixed(0)+(h>.5?'l4-4':'m-3-3h6')+(h>.75?'v7':'')+'"/>'}
 const star=Array.from({length:n},(_,i)=>'M'+pt(i,68)+'L'+pt(i+(n>4?2:1),68)).join('');return '<svg viewBox="0 0 200 200"><g class="slow"><circle cx="100" cy="100" r="94"/><circle cx="100" cy="100" r="78"/>'+marks+'</g><g class="slow back"><path d="'+star+'"/><circle cx="100" cy="100" r="68"/></g><circle cx="100" cy="100" r="30"/><circle cx="100" cy="100" r="25"/></svg>'
}
// Life on the map: glints on the sea, smoke over the roofs, moths, the light on
// its rock, the falling water. All of it stands where it stands in the world.
function water(canvas){
 const c=canvas.getContext('2d'),W=1152,H=768,at=(x,z,y)=>{const [X,Y]=onMap(x,z,y);return [X*W,Y*H]},m=W/380,glow=(x,y,r,color,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(1,'rgba('+color+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 const sea=[];for(let i=0;sea.length<40&&i<400;i++){const z=-190+320*hash(i,3),x=shore(z)+7+60*hash(i,2);if(x<197)sea.push([...at(x,z,0),i])}
 const smoke=[[-126,-128,4],[-4,-2,3],[10,3,3],[126,0,3],[56,4,2]].map(([x,z,n])=>[...at(x,z,baseH(x,z,0)+8),n]),moths=Array.from({length:14},(_,i)=>at(-112+56*hash(i,5),-14+44*hash(i,6),16)),lamp=at(lighthouse.x,lighthouse.z,baseH(lighthouse.x,lighthouse.z,0)+14.7),fall=[at(21.4,-61.9,33),at(21.4,-61.9,14.4)]
 let last=0;const step=now=>{if(!canvas.isConnected)return;requestAnimationFrame(step);if(now-last<50)return;last=now;const t=now/1000;c.clearRect(0,0,W,H);c.lineWidth=1.2;c.lineCap='round'
  for(const [x,y,i] of sea){const u=(t*.16+hash(i,1))%1;c.strokeStyle='rgba(255,255,255,'+.6*sin(u*PI)+')';c.beginPath();c.arc(x-8*u,y+3*sin(t+i),3+3*hash(i,4),PI*1.15,PI*1.85);c.stroke()}
  for(const [X,Y,n] of smoke)for(let i=0;i<n;i++){const u=(t*.13+i/n)%1;c.fillStyle='rgba(235,232,226,'+.42*sin(u*PI)+')';c.beginPath();c.arc(X+12*u+1.5*sin(t+i),Y-20*u,1.5+4.5*u,0,TAU);c.fill()}
  moths.forEach(([x,y],i)=>glow(x+6*sin(t*.8+i*2),y+5*cos(t*.9+i),6,'255,232,130',.85*(.5+.5*sin(t*2.4+i*1.7))))
  glow(lamp[0],lamp[1],16,'255,225,130',.3+.5*(.5+.5*sin(t*1.3)))
  for(let i=0;i<6;i++){const u=(t*.9+i/6)%1,y=fall[0][1]+(fall[1][1]-fall[0][1])*u;c.strokeStyle='rgba(255,255,255,'+.7*(1-u*.6)+')';c.beginPath();c.moveTo(fall[0][0]+(hash(i,7)-.5)*3*m,y);c.lineTo(fall[0][0]+(hash(i,7)-.5)*3*m,y+4);c.stroke()}}
 requestAnimationFrame(step)
}
