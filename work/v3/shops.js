import {fineSword} from './steelwork'
import {STORMBLADE} from './swords'
import {v,at,min,max,floor,round,hypot,dist,clamp,sin,cos,PI} from './core'
import {hour} from './days'
import {gameHours,hoursDead,phase} from './decay'
import {Mesh} from './mesh'
import {prop} from './props'
import {painted} from './arms'
import {wearing,DYES} from './wardrobe'
// What can be bought and sold, by whom, and what it does. A keeper sells
// wherever they are met while the shop is open; stock is filled up every morning.
const eat=(hp,st)=>w=>{const p=w.p;p.hp=min(100,p.hp+hp);p.stamina=min(100,p.stamina+st);w.fx('bite',p.eye,0)}
export const GOODS={
 apple:{name:'Apple',price:2,icon:'use',pack:1,what:'+8 health, +20 stamina',use:eat(8,20)},
 bread:{name:'Loaf of bread',price:3,icon:'use',pack:1,what:'+16 health, +25 stamina',use:eat(16,25)},
 cheese:{name:'Wedge of cheese',price:5,icon:'use',pack:1,what:'+24 health, +30 stamina',use:eat(24,30)},
 fish:{name:'Smoked fish',price:5,icon:'use',pack:1,what:'+26 health, +30 stamina',use:eat(26,30)},
 pie:{name:'Meat pie',price:9,icon:'use',pack:1,what:'+45 health, +60 stamina',use:eat(45,60)},
 roast:{name:'Roast joint',price:8,icon:'use',pack:1,what:'+40 health, +50 stamina',use:eat(40,50)},
 mead:{name:'Jug of mead',price:6,icon:'use',pack:1,what:'+10 health, full stamina',use:eat(10,100)},
 meat:{name:'Cut of meat',price:4,icon:'use',pack:1,what:'Raw. Sell it, or eat it if you must: +8 health',use:eat(8,5)},
 stick:{name:'Stick',price:1,icon:'use',mat:1,what:'For arrows, bows and fires'},
 fibre:{name:'Bast',price:1,icon:'use',mat:1,what:'Bark fibre. Three make a rope'},
 stone:{name:'Fieldstone',price:1,icon:'use',mat:1,what:'Comes up with every spadeful. For altars and circles'},
 rope:{name:'Rope',price:5,icon:'use',pack:1,mat:1,what:'Ties a bow, laces leather'},
 feather:{name:'Goose feather',price:1,icon:'use',pack:1,mat:1,what:'Two for four arrows'},
 billet:{name:'Billet',price:2,icon:'use',mat:1,what:'A split log, dry at heart'},
 bow0:{name:'Hunting bow',price:26,icon:'bow',what:'Plain ash. It shoots where you look',has:w=>!w.s.bowless,buy:w=>w.s.bowless=false},
 bandage:{name:'Clean bandage',price:6,icon:'mend',what:'+45 health',buy:w=>w.p.wrap=(w.p.wrap||0)+1},
 draught:{name:'Healing draught',price:15,icon:'heal',pack:1,what:'+80 health at once',use:w=>{w.p.hp=min(100,w.p.hp+80);w.fx('heal',w.p.eye,10)}},
 focus:{name:'Focus draught',price:14,icon:'ember',pack:1,what:'+70 focus for spells',use:w=>{w.p.mana=min(100,w.p.mana+70);w.fx('spell',w.p.eye,0)}},
 arrows:{name:'Twelve arrows',price:7,icon:'bow',what:'Ash shafts and goose feathers',buy:w=>w.s.arrows=(w.s.arrows??24)+12},
 whet:{name:'Sharpening',price:5,icon:'axe',what:'Sword and axe like new',has:w=>w.p.edge>=48&&w.p.axe>=64,buy:w=>{w.p.edge=48;w.p.axe=64;w.fx('scrape',w.p.eye,0)}},
 sword1:{name:'Steel longsword',price:70,icon:'sword',one:1,what:'A quarter more harm than the old blade',tier:['sword',1]},
 sword2:{name:'Knight’s blade',price:190,icon:'sword',one:1,what:'Half as much harm again. Cut from one piece of blue steel',tier:['sword',2]},
 axe1:{name:'War axe',price:85,icon:'axe',one:1,what:'A third more harm than the old axe',tier:['axe',1]},
 bow1:{name:'Yew longbow',price:80,icon:'bow',one:1,what:'Arrows fly faster and hit a third harder',tier:['bow',1]},
 bow2:{name:'Horn war bow',price:210,icon:'bow',one:1,what:'Two thirds more harm, and very flat arrows',tier:['bow',2]},
 plate:{name:'Breastplate',price:150,icon:'guard',one:1,what:'Takes a third off every blow',wear:c=>{c.outer='plate';c.shirt=1}},
 helm:{name:'Steel helmet',price:55,icon:'guard',one:1,what:'Takes an eighth off every blow',wear:c=>c.helm=1},
 robe:{name:'Long robe',price:45,icon:'cloak',one:1,what:'Focus comes back a quarter faster',wear:c=>c.outer='robe'},
 jerkin:{name:'Leather jerkin',price:25,icon:'cloak',one:1,what:'Good leather for every day',wear:c=>c.outer='jerkin'},
 fur:{name:'Fur collar',price:30,icon:'cloak',one:1,what:'Warm, and it looks it',wear:c=>c.fur=1},
 cape:{name:'New cape',price:18,icon:'cloak',what:'For those who left theirs somewhere',has:w=>!!wearing(w.s).cape,buy:w=>{wearing(w.s).cape=1;w.s.coat=null}}
}
DYES.forEach(([n],i)=>GOODS['dye'+i]={name:n+' dye',price:6,icon:'bloom',one:1,what:'For any garment you own',dye:i})
// ---- who sells what
const dyes=DYES.map((_,i)=>'dye'+i)
export const KEEPERS={
 brannoc:{title:'Brannoc’s smithy',at:'the smithy',sells:['sword1','sword2','axe1','plate','helm','arrows','whet'],buys:['iron','logs']},
 torvald:{title:'The forge at Frosthold',at:'the forge',sells:['sword1','sword2','axe1','helm','whet','arrows'],buys:['iron','logs']},
 lisbet:{title:'Lisbet’s cloth and needle',at:'the tailor',sells:['robe','jerkin','fur','cape',...dyes],buys:['hides']},
 osgood:{title:'Osgood’s stall',at:'the grocer',food:1,sells:['apple','bread','cheese','pie','bandage'],buys:['meat','fishes','things']},
 hollis:{title:'Hollis the butcher',at:'the butcher',food:1,meat:1,sells:['meat','roast','pie'],buys:['meat','hides','carcass']},
 garrick:{title:'Garrick’s bows',at:'the hunter',sells:['bow0','bow1','bow2','arrows','feather','rope'],buys:['hides']},
 iva:{title:'Iva’s kitchen',at:'Iva',food:1,sells:['bread','cheese','pie'],buys:['meat']},
 sera:{title:'The Ash & Stag',at:'the inn',sells:['bread','pie','mead'],buys:['meat']},
 rin:{title:'Rin’s shelf',at:'the infirmary',sells:['bandage','draught'],buys:[]},
 corvin:{title:'Corvin’s blanket',at:'Corvin',sells:['apple','arrows','bandage','draught','focus','cape','dye0','dye5','dye9'],buys:['logs','hides','meat','iron','things']},
 merlec:{title:'Merlec’s cabinet',at:'the library',sells:['focus','draught'],buys:[]},
 ansel:{title:'The college stores',at:'the college',sells:['focus'],buys:[]},
 hob:{title:'Hob’s fish',at:'the fish stall',food:1,sells:['fish'],buys:['fishes']},
 grete:{title:'The Quay',at:'the Quay',food:1,sells:['bread','fish','mead'],buys:['meat']},
 odessa:{title:'The harbour store',at:'the harbour',sells:['apple','arrows','bandage','rope','cape'],buys:['logs','hides','things']},
 maud:{title:'Harrow Farm',at:'the farm',food:1,sells:['apple','bread','cheese'],buys:[]},
 sigrid:{title:'The hall at Frosthold',at:'the hall',food:1,sells:['bread','roast','mead'],buys:['meat']},
 maren:{title:'Maren’s kettle',at:'Maren',food:1,sells:['bread','cheese','bandage'],buys:['meat']},
 joan:{title:'The castle kitchen',at:'the kitchen',food:1,sells:['bread','pie','roast'],buys:['meat']}
}
const rare={sword1:2,sword2:1,axe1:1,bow1:2,bow2:1,plate:1,helm:2,robe:2,jerkin:3,fur:2,draught:3,focus:4,cape:3}
export const keeperOf=o=>o.was?KEEPERS[o.trade]?o.trade:null:KEEPERS[o.id]?o.id:null
export const stockOf=(s,id)=>{const q=(s.shops??={})[id]??={};for(const g of KEEPERS[id].sells)q[g]??=rare[g]||(g.startsWith('dye')?1:8);return q}
export function restock(s,day){for(const id in KEEPERS){const q=stockOf(s,id);for(const g of KEEPERS[id].sells){const full=rare[g]||(g.startsWith('dye')?1:8);if(q[g]<full)q[g]=full>3?full:q[g]+(day%2)}}}
export const openNow=(w,k)=>{const h=hour(w.s);return k.hp>0&&!k.undead&&!k.abed&&!k.asleep&&!(k.scared>w.s.time)&&h>=7&&h<20.5&&!w.s.zone}
export const counterOf=(k,a)=>({x:k.x+sin(k.yaw)*1.55+cos(k.yaw)*.35*((a.seed||0)%3-1),z:k.z+cos(k.yaw)*1.55-sin(k.yaw)*.35*((a.seed||0)%3-1)})
// Friends pay less. Whoever is feared or hunted pays more.
const manner=o=>clamp(1-.03*(o.trust||0),.85,1.2)
export const priceOf=(w,o,id)=>{const g=GOODS[id];let k=manner(o);if(id==='meat'||id==='roast')k*=clamp(1.5-(w.s.larder?.meat??6)/14,.75,1.5);return max(1,round(g.price*k))}
export const owned=s=>{if(!s.own){const c=wearing(s);s.own={jerkin:1,dye0:1,dye1:1,dye7:1};if(c.outer!=='none')s.own[c.outer]=1;if(c.fur)s.own.fur=1;for(const k in c.dye)s.own['dye'+c.dye[k]]=1}return s.own}
export const hasGood=(w,id)=>{const g=GOODS[id];return g.one?!!owned(w.s)[id]:g.has?.(w)||false}
export const pack=s=>s.provisions??={}
export function give(w,id){const g=GOODS[id],s=w.s;if(g.pack)pack(s)[id]=(pack(s)[id]||0)+1;if(g.one)owned(s)[id]=1;if(g.tier){addArms(s,...g.tier);if(g.tier[1]>=armsTier(s,g.tier[0])&&!(g.tier[0]==='sword'&&swordAway(w)))useArms(w,...g.tier)}if(g.wear)g.wear(wearing(s));g.buy?.(w)}
export function consume(w,id){const q=pack(w.s);if(!(q[id]>0)||!GOODS[id].use)return false;q[id]--;if(!q[id])delete q[id];GOODS[id].use(w);return true}
// ---- what the traveller can sell: name, how many, price each, and how it leaves the pack
const WORTH={sword:14,helm:12,shield:11,axe:9,hammer:6,goblet:5,platter:6,branch:7,globe:22,tome:6,tomes:9,flask:4,book:4,orrery:40,jug:2,pot:2,bottle:2,coffer:14,chest:10,candle:1,armchair:12,bow:9}
const heldThing=w=>w.hold?.b&&!w.hold.b.gone?w.hold.b:null
export function offers(w,o){
 const s=w.s,p=w.p,q=pack(s),buys=KEEPERS[keeperOf(o)].buys,l=[],k=clamp(1+.03*(o.trust||0),.8,1.15),put=(key,name,n,price,take,pic=key)=>{if(n>0)l.push({key,pic,name,n,price:max(1,round(price*k)),take})}
 if(buys.includes('logs'))put('log','Short log',p.logs,4,()=>p.logs--)
 if(buys.includes('meat')){put('meat','Cut of meat',q.meat||0,3,()=>{if(!--q.meat)delete q.meat;if(o.id==='hollis')(s.larder??={meat:6,hides:0,sold:0}).meat++})}
 if(buys.includes('hides'))put('hide','Hide',q.hide||0,6,()=>{if(!--q.hide)delete q.hide})
 if(buys.includes('fishes'))put('fish','Smoked fish',q.fish||0,3,()=>{if(!--q.fish)delete q.fish})
 const b=heldThing(w);if(b){const c=b.spec.carcass,n=b.spec.name
  if(c&&buys.includes('carcass')&&phase(hoursDead(w,b.died??gameHours(s)))<2)put('held',b.spec.title+' in your hands',1,5+(b.spec.meat||1)*4,()=>{w.loose.remove(b);w.hold=null;const L=s.larder??={meat:6,hides:0,sold:0};L.meat+=(b.spec.meat||1)*3;L.hides++},'meat')
  else if(WORTH[n]&&(buys.includes('things')||buys.includes('iron')&&['sword','helm','shield','axe','hammer'].includes(n)))put('held',b.spec.title+' in your hands',1,WORTH[n],()=>{w.loose.remove(b);w.hold=null},'thing:'+b.key)}
 return l
}
// ---- how good arms and armour are
export const armsTier=(s,k)=>s.arms?.[k]||0
// Every weapon that was ever come by stays in the bag; one of each kind is in use (s.arms).
export function armoury(s){const o=s.armoury??={};for(const k of ['sword','axe','bow']){const l=o[k]??=k==='bow'&&s.bowless?[]:[0],now=armsTier(s,k);if(!l.includes(now)&&!(k==='bow'&&s.bowless))l.push(now)}return o}
export const swordName=t=>t===STORMBLADE?'Stormbrand':t?GOODS['sword'+t].name:'Sword'
// The edge of the others is remembered: the enchanted one never dulls and must not sharpen them.
export function useArms(w,k,tier){const s=w.s,was=armsTier(s,k);armoury(s);if(k==='sword'&&was!==tier){if(was!==STORMBLADE)s.dull=w.p.edge;if(tier===STORMBLADE)w.p.edge=48;else if(was===STORMBLADE)w.p.edge=s.dull??48}(s.arms??={})[k]=tier;if(k==='bow')s.bowless=false}
export const addArms=(s,k,tier)=>{if(k==='bow')s.bowless=false;const l=armoury(s)[k];if(!l.includes(tier)){l.push(tier);l.sort()}}
// The sword in use is out in the world: thrown and not called back yet. Another one may be worn meanwhile.
export const swordAway=w=>!!w.hurled&&(w.hurled.tier??armsTier(w.s,'sword'))===armsTier(w.s,'sword')
export const enchanted=w=>armsTier(w.s,'sword')===STORMBLADE
export const bite=(s,tool)=>tool?1+.34*armsTier(s,'axe'):[1,1.25,1.5,4][armsTier(s,'sword')]
export const bowPower=s=>[1,1.33,1.67][armsTier(s,'bow')],bowSpeed=s=>[1,1.12,1.24][armsTier(s,'bow')]
export const armour=s=>{const c=wearing(s);return 1-(c.outer==='plate'?.33:0)-(c.helm?.12:0)}
// A better sword looks like one.
export const swordMesh=tier=>fineSword(tier||0)
// Everything there is, for the Cheats page: all weapons, clothes and dyes, and plenty of the rest.
export function giveAll(w){
 const s=w.s,p=w.p,P=pack(s);for(const [id,g] of Object.entries(GOODS)){if(g.tier)addArms(s,...g.tier);if(g.one)owned(s)[id]=1;if(g.pack||g.mat)P[id]=(P[id]||0)+25}
 P.hide=(P.hide||0)+25;addArms(s,'sword',STORMBLADE);addArms(s,'bow',0);wearing(s).cape=1;s.coat=null;p.logs+=25;p.wrap=(p.wrap||0)+25;s.arrows=(s.arrows??24)+200
}
