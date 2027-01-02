import {v,min,max,clamp,lerp,hypot,turn,planar,dist,sin,cos,TAU} from './core'
import {gameHours} from './decay'
import {finished} from './hollow'
import {looks} from './body'
import {childOf,grownFrom,SMALL} from './crowd'
import {callingOf} from './classes'
// Families. Couples have children, children grow up beside the people they
// like best, and grown children take up that person's work.
const couples=[['wat','maud'],['dunstan','maren'],['torvald','sigrid'],['hob','tamsin'],['hask','linnet'],['hollis','berta']]
const parents={robin:['wat','maud'],tib:['dunstan','maren'],pip:['tamsin'],una:['emmet']}
// Hours these three had already lived when the game begins.
const lived={tib:78,robin:96,pip:112,nia:104,osric:92,fen:118,bryn:70,mabli:88,otto:58,sable:99,corin:80,wenna:64}
// The vale can feed so many. New lives make up for lost ones.
export const BABY=30,GROWN=150,CAP=8,FOLK=94
const girls=['Ada','Brin','Elsie','Hild','Nell','Runa','Tilda','Yrsa'],boys=['Arlo','Cob','Finn','Leif','Perrin','Wil','Osk','Rowan']
const get=(s,id)=>s.actors.find(a=>a.id===id)
export const townOf=a=>a.town||(a.home.z<-70&&a.home.x<-34?'high':a.home.x>110?'salt':a.home.x>30?'farm':a.home.x<-34&&a.home.z>5?'hollow':'bell')
export const ageOf=(s,a)=>a.born!=null?gameHours(s)-a.born:lived[a.id]!=null?gameHours(s)+lived[a.id]:999
export const isChild=(s,a)=>ageOf(s,a)<GROWN
export const isBaby=(s,a)=>a.born!=null&&ageOf(s,a)<BABY
export const sizeOf=(s,a)=>{const h=ageOf(s,a);return h>=GROWN?1:lerp(.5,.985,clamp((h-BABY)/(GROWN-BABY))**.85)}
export const parentsOf=a=>a.parents||parents[a.id]||[]
// A year is ten hours. Those who were here from the start have a day of birth of their own (dob).
export const yearsOf=(s,a)=>a.born!=null?(gameHours(s)-a.born)/10:a.dob!=null?(gameHours(s)-a.dob)/10:lived[a.id]!=null?(gameHours(s)+lived[a.id])/10:32
export const pairsOf=s=>[...couples,...(s.pairs||[])]
// Asked for very often, so it looks without making lists.
export function spouseOf(s,a){
 const P=s.pairs;let last=null
 if(P)for(let i=P.length-1;i>=0;i--){const c=P[i],o=c[0]===a.id?c[1]:c[1]===a.id?c[0]:null;if(o){if(s.actors.find(b=>b.id===o)?.hp>0)return o;last??=o}}
 for(const c of couples){const o=c[0]===a.id?c[1]:c[1]===a.id?c[0]:null;if(o&&!(c[0]==='hask'&&!s.wed))return !last||s.actors.find(b=>b.id===o)?.hp>0?o:last}
 return last
}
export const childrenOf=(s,a)=>s.actors.filter(b=>parentsOf(b).includes(a.id))
// 2 for close family, 1 for a neighbour, 0 for anyone else.
export function near(s,a,b){
 if(a===b)return 0
 const p=parentsOf(a),q=parentsOf(b);if(spouseOf(s,a)===b.id||p.includes(b.id)||q.includes(a.id)||p.some(x=>q.includes(x)))return 2
 return townOf(a)===townOf(b)?1:0
}
// Everyone who is up and about: not asleep, not a babe in arms, not buried.
export const present=(s,a)=>a.zone===s.zone&&!a.away&&!a.asleep&&!a.buried&&!isBaby(s,a)
export const person=a=>!a.undead&&!['wolf','wraith','bandit'].includes(a.role)
// ------------------------------------------------------------- birth
export function birth(w,mother,father){
 const s=w.s,n=s.births=(s.births||0)+1,k=(n*5+mother.seed)%6,girl=k%2===0,list=girl?girls:boys,used=new Set(s.actors.map(a=>a.name)),name=list.find((x,i)=>!used.has(list[(i+n)%list.length]))&&list.map((_,i)=>list[(i+n)%list.length]).find(x=>!used.has(x))||list[n%list.length]+' the younger'
 const a={id:'kid'+n,name,role:childOf(looks,mother.role,father.role,girl,(mother.seed*.37+n*.618)%1),x:mother.x,z:mother.z,y:mother.y,home:{...mother.home},yaw:0,zone:0,hp:100,maxHP:100,memory:[],trust:max(0,min(3,mother.trust)),scared:0,task:'Sleeping',seed:60+n,action:'idle',start:0,duration:0,actionLocked:false,stride:0,gait:0,route:[],speed:0,stuck:0,hunger:0,seat:-1,bites:0,meals:0,carry:null,tree:null,work:0,leg:n,born:gameHours(s),parents:[mother.id,father.id],...(mother.village?{village:mother.village,away:!!mother.away}:{}),nature:max(-1,min(1,.55*((mother.nature??.4)+(father.nature??.4))/2+.75*(2*Math.random()-1)+.12)),town:townOf(mother),bedOf:mother.id,girl,skills:{}}
 s.actors.push(a);mother.due=null
 for(const p of [mother,father]){p.memory.unshift('Our '+(girl?'daughter':'son')+' '+name+' was born.');p.memory.length=min(p.memory.length,14)}
 w.news?.(name+' was born to '+mother.name+' and '+father.name);w.record(mother.name+' and '+father.name+' have a '+(girl?'daughter':'son')+', '+name+'.');(s.annals??=[]).unshift({kind:'birth',text:name+' was born to '+mother.name+' and '+father.name+'.',day:(s.day||0)+1});w.event('born',a.id);return a
}
export function stepKin(w){
 const s=w.s;if(s.zone)return
 const now=gameHours(s),k=s.kin??={at:now};const hours=now-k.at;k.at=now
 if(!s.wed&&finished(s)>=4){const a=get(s,'hask'),b=get(s,'linnet');if(a?.hp>0&&b?.hp>0){s.wed=true;w.record('Hask and Linnet were married on the green in Newhollow.');w.event('wed','hask')}}
 const alive=s.actors.filter(a=>a.hp>0&&!a.far&&!a.village&&person(a)).length
 for(const c of pairsOf(s)){
  const pair=c.map(id=>get(s,id)),[x,y]=pair;if(!x||!y||x.hp<=0||y.hp<=0||x.undead||y.undead||c[0]==='hask'&&!s.wed)continue
  const mother=looks[x.role]?.female?x:y,father=mother===x?y:x;if(!looks[mother.role]?.female||yearsOf(s,mother)>46&&!mother.due)continue
  // Where there are too many already, nobody is expected for a while (population.js).
  if(!mother.due&&s.calm>now)continue
  if(mother.due){if(now>=mother.due)birth(w,mother,father);continue}
  const v0=mother.village||null,small=s.actors.filter(a=>a.born!=null&&!a.far&&(a.village||null)===v0&&a.hp>0&&isChild(s,a)),own=small.filter(a=>a.parents.includes(mother.id))
  const due=s.actors.filter(a=>a.due).length
  if((v0?s.actors.filter(a=>a.hp>0&&a.village===v0).length>=16:alive+due>=FOLK)||small.length+(v0?0:due)>=(v0?6:CAP)||own.length>=3||own.some(a=>ageOf(s,a)<BABY+20)||mother.grief>now||father.grief>now||townOf(mother)==='hollow'&&finished(s)<2)continue
  // About one chance in three on any day.
  if(hours>0&&Math.random()<1-Math.pow(.67,hours/24)){mother.due=now+42;mother.memory.unshift('There will be one more of us soon.');w.event('expecting',mother.id)}
 }
 for(const a of s.actors){
  if(a.hp<=0||a.far)continue
  if(a.born!=null&&!isBaby(s,a)&&!a.walks){a.walks=true;const m=get(s,a.bedOf);a.x=m.x;a.z=m.z;a.y=m.y;w.folkChanged=true;w.event('walks',a.id)}
  if((a.born!=null||lived[a.id]!=null)&&!a.grown&&!isChild(s,a))comeOfAge(w,a)
  // Grown people have grown faces and bodies.
  if(SMALL['kid'+a.id])a.role=isChild(s,a)?'kid'+a.id:SMALL['kid'+a.id]
  if(a.grown&&/^kid\d/.test(a.role))a.role=grownFrom(looks,a.role,(a.seed*.61)%1)
 }
}
const works=(w,b,able)=>b.hp>0&&person(b)&&!isChild(w.s,b)&&able(b)
export function comeOfAge(w,a){
 const s=w.s;a.grown=true
 if(a.id==='robin'||a.id==='pip'){w.record(a.name+' has grown up.');return}
 const town=s.actors.filter(b=>b!==a&&person(b)&&townOf(b)===townOf(a)&&w.hasTrade(b))
 // Work that a dead neighbour left behind comes first, then what they learned.
 const call=callingOf(s,a);if(call&&!town.some(b=>b.hp<=0&&!s.actors.some(c=>c.hp>0&&c.trade===b.id))){a.trade=call.by.trade||call.by.id;a.memory.unshift('Alderwick taught me what I am.');w.record(a.name+' has finished school at Alderwick, and becomes a '+{sword:'soldier',bow:'hunter',magic:'mage',letters:'scribe'}[call.what]+'.');w.event('grown',a.id);return}
 const left=town.find(b=>b.hp<=0&&!s.actors.some(c=>c.hp>0&&c.trade===b.id)),skill=Object.entries(a.skills||{}).sort((x,y)=>y[1]-x[1])[0]?.[0]
 const by=left||town.find(b=>b.id===skill&&b.hp>0)||town.find(b=>parentsOf(a).includes(b.id)&&b.hp>0)||town.find(b=>b.hp>0)
 if(!by){w.record(a.name+' has grown up.');return}
 a.trade=by.trade||by.id;const what=w.tradeName(by).toLowerCase()
 a.memory.unshift(left?'I took up '+by.name+'’s work.':by.name+' taught me the work.');w.record(a.name+' is grown, and '+(left?'takes over '+by.name+'’s work as '+what:'learned from '+by.name+' to be a '+what)+'.');w.event('grown',a.id)
}
// ------------------------------------------------------------- a child's day
const greens={bell:[-1.6,3.2,3.4],salt:[154,2.2,3.6],farm:[55,9,4],high:[-125.5,-125.5,3.4],hollow:[-54.5,20.6,3.4],lane:[-81.4,28.6,2.4]}
export function childhood(w,a,dt,walk){
 const s=w.s,t=s.time,p=a.day;let q=p
 if(!q||t>q.until){
  // Choose the next hour: watch somebody work, play with others, or roam.
  const town=townOf(a),r=Math.random(),adults=w.folk.filter(b=>b.hp>0&&person(b)&&!isChild(s,b)&&townOf(b)===town&&w.hasTrade(b)&&dist(a,b)<60&&dist(b,a.home)<32),kids=w.folk.filter(b=>b!==a&&b.hp>0&&isChild(s,b)&&townOf(b)===town&&dist(a,b)<40&&!b.duty)
  const weight=b=>(parentsOf(a).includes(b.id)?1.5:1)+min(4,(a.skills?.[b.id]||0)*.1)
  if(r<.5&&adults.length){let sum=adults.reduce((n,b)=>n+weight(b),0)*Math.random(),m=adults[0];for(const b of adults){sum-=weight(b);if(sum<=0){m=b;break}}q={kind:'watch',with:m.id,until:t+34}}
  else if(kids.length&&r<.86){const b=kids[Math.random()*kids.length|0];q={kind:'tag',with:b.id,it:true,until:t+26};if(!b.day||b.day.kind!=='tag')b.day={kind:'tag',with:a.id,it:false,until:t+26}}
  else q={kind:'roam',until:t+20,a:Math.random()*TAU}
  a.day=q
 }
 const [gx,gz,R]=greens[townOf(a)]||[a.home.x,a.home.z,2.5]
 if(q.kind==='watch'){
  const m=w.folk.find(b=>b.id===q.with&&b.hp>0);if(!m||dist(m,a.home)>40){a.day=null;return}
  const side=a.seed%2?1:-1,to=v(m.x-sin(m.yaw)*.5+cos(m.yaw)*1.25*side,0,m.z-cos(m.yaw)*.5-sin(m.yaw)*1.25*side)
  if(dist(a,to)>.7){if(!walk(w,a,dt,to,'Following '+m.name,.5,dist(a,to)>4?2.6:1.5))return}
  a.yaw=turn(a.yaw,planar(a,m),dt*4);a.look=v(m.x,m.y+1.2,m.z);a.action='idle';a.task='Watching '+m.name+' work';a.skills??={};a.skills[m.id]=(a.skills[m.id]||0)+dt*.1;return
 }
 if(q.kind==='tag'){
  const b=w.folk.find(b=>b.id===q.with&&b.hp>0);if(!b){a.day=null;return}
  if(q.it){
   if(dist(a,b)<.85){q.it=false;q.rest=t+1.2;if(b.day?.kind==='tag'&&b.day.with===a.id){b.day.it=true;b.day.rest=t+1.6}}
   else if(!(q.rest>t)){walk(w,a,dt,b,'Chasing '+b.name,.6,3.1);return}
   a.action='idle';a.task='Catching a breath';a.yaw=turn(a.yaw,planar(a,b),dt*5);return
  }
  // Run round the green, away from whoever is chasing.
  if(!q.to||dist(a,q.to)<.7||t>q.turn){let best=-9;for(let i=0;i<7;i++){const u=Math.random()*TAU,x=gx+sin(u)*R*(.4+.7*Math.random()),z=gz+cos(u)*R*(.4+.7*Math.random()),score=hypot(x-b.x,z-b.z)-.3*hypot(x-a.x,z-a.z);if(score>best&&w.space.free(x,z,.3)){best=score;q.to={x,z}}}q.turn=t+2.6;q.to??={x:gx,z:gz}}
  walk(w,a,dt,q.to,'Playing tag with '+b.name,.5,2.9);return
 }
 const to=v(gx+sin(q.a)*R*.8,0,gz+cos(q.a)*R*.8);if(walk(w,a,dt,to,'Exploring',.5,1.7)){a.action='idle';a.task='Looking for beetles';if(Math.random()<dt*.16)q.a=Math.random()*TAU}
}
