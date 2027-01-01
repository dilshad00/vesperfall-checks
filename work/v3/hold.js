import {keeperOf,armoury,useArms,swordName,swordAway,GOODS,KEEPERS,stockOf,priceOf,hasGood,give,offers,owned,pack,consume,armsTier,bite,bowPower,armour} from './shops'
import {purse,pay,earn} from './money'
import {arrowsLeft} from './bow'
import {wearing,wearRole,toggle,usual,DYES} from './wardrobe'
import {buildBody} from './body'
import {learned,costOf,SPADE,BOW,LASSO,PICK,HOE} from './equipment'
import {lodgeSteps} from './layout'
import {icon,drawable} from './icons'
import {glyph} from './glyphs'
import {art} from './painted'
import {mirror,speaker} from './parley'
import {RECIPES,hindrance,haveOf,craft,bench,nearFire} from './craft'
import {v,ui,min,max,round,floor,clamp} from './core'
import {storeOf,carriedOf,moveStore} from './household'
// The bag and the shops. bag() lists everything the traveller has, as plain
// data; the pages below only lay it out.
const tale={
 pickaxe:'It has opened harder things than stone.',hoe:'Patience on a stick.',
 stone:'It lay in the dark for a thousand years. Now it has work.',
 stick:'Dry, straight, and full of plans.',fibre:'Peeled in long strips from under the bark.',rope:'Your own hands made this hold.',feather:'Light enough to make iron fly.',billet:'Split clean along the grain.',

 apple:'From the old trees behind Harrow Farm.',bread:'Baked before sunrise. Still warm if you are early.',cheese:'Hard, yellow and honest.',fish:'Smoked over alder by the harbour.',pie:'Nobody asks what is in it. Everybody asks for more.',roast:'Turned slowly over the fire all morning.',mead:'Honey, water and a good deal of patience.',meat:'Straight from the butcher’s block.',bandage:'Boiled linen, rolled tight.',draught:'Bitter first, then warm all the way down.',focus:'It tastes of cold glass and starlight.',arrows:'Ash shafts and goose feathers.',whet:'A minute with the stone saves an hour of regret.',
 sword:'It has been with you longer than most people.',sword1:'Folded twice and quenched in oil.',sword2:'Made for a knight who never came back to pay for it.',sword3:'Nobody forged it. It was found standing in a stone, and the stone was warm.',axe:'Good for pines, and for those who hide behind them.',axe1:'Too heavy to carry for nothing.',bow0:'Plain ash. It shoots where you look.',bow1:'Cut from one stave of mountain yew.',bow2:'Horn, sinew and glue. It took two winters to make.',spade:'Every garden and every grave begins with it.',
 plate:'Hammered to fit, and polished so that others see it.',helm:'Leave the hair, save the head.',robe:'The cut of the Glass School.',jerkin:'Leather that has learned the shape of your shoulders.',shirt:'Linen, washed a hundred times.',legs:'Wool. Warm when dry, honest when wet.',cape:'It keeps out the rain and turns heads.',scarf:'Somebody knitted this for you.',gloves:'Thin enough to feel a bowstring.',fur:'Winter in the north begins at the neck.',
 log:'Pine, short enough to carry.',hide:'A tailor or a butcher will want it.',bell:'The tongue of the bell of Cloudrest. It hums when the wind rises.',key:'The key to a house that has never been locked.',scale:'Rhyl’s scale guards the edge of your blades.'}
const rank=(id,price)=>price>=150?'rare':price>=45?'fine':''
const garment=(k,dye)=>k==='jerkin'&&dye===1||(k==='cape'||k==='scarf')&&dye===0||k==='legs'&&dye===7||k==='shirt'&&dye===0?k:/^(jerkin|robe|shirt|legs|cape|scarf)$/.test(k)?k+dye:k
export const typeOf=id=>/^(sword|axe|bow|spade|pickaxe|hoe)/.test(id)?'Weapon':id==='arrows'?'Ammunition':/^dye/.test(id)?'Dye':GOODS[id]?.wear||id==='cape'||/^(shirt|legs|scarf|gloves)$/.test(id)?/^(plate|helm)$/.test(id)?'Armour':'Clothing':/^(draught|focus|bandage)$/.test(id)?'Remedy':GOODS[id]?.pack?'Food':id==='whet'?'Service':'Goods'
export function bag(w){
 const s=w.s,p=w.p,c=wearing(s),own=owned(s),l=[],put=(id,kind,name,q={})=>l.push({id,kind,name,pic:id,what:'',type:typeOf(id),tale:tale[id]||'',...q})
 const arm=(id,i,name,what,q)=>put(id,'arms',name,{on:p.tool===i,what,label:p.tool===i?p.armed===false?'At your side':'In your hand':'Take in hand',act:p.tool===i?null:()=>w.equip(i),...q})
 // Every weapon one owns lies here; the one in use is what the wheel takes in hand.
 const own0=armoury(s),arms=(k,i,t,name,what,q)=>{const now=armsTier(s,k)===t,id=k+(k==='bow'?t:t||''),held=now&&p.tool===i;put(id,'arms',name,{on:now,what,pic:id,tale:tale[id]||'',label:held?p.armed===false?'At your side':'In your hand':now?'Take in hand':'Equip',
  act:held?null:()=>{if(!now){if(k==='sword'&&w.hurled?.tier===t){useArms(w,k,t);p.tool=0;p.armed=true;return w.say('It is not here. Call it back.',1.8)}useArms(w,k,t);if(p.tool===i){p.armed=true;w.fx('unsheathe',p.eye,0);return w.say(name,1)}}if(!(i===0&&swordAway(w)))w.equip(i)},...q})}
 for(const t of own0.sword)arms('sword',0,t,swordName(t),t===3?'Golden lightning lives in it. It leaps from whoever it strikes to the next, and only the worthy can lift it.':'',{rank:t>1?'rare':t?'fine':'',stats:[['Attack',round(27*[1,1.25,1.5,4][t])],['Edge',t===3?'Never dulls':armsTier(s,'sword')===t?p.edge+' / 48':'48']]})
 for(const t of own0.axe)arms('axe',1,t,t?GOODS.axe1.name:'Axe','Fells trees and splits trunks.',{rank:t?'fine':'',stats:[['Attack',round(34*(1+.34*t))],['Edge',p.axe+' / 64']]})
 for(const t of own0.bow)arms('bow',BOW,t,t?GOODS['bow'+t].name:'Bow','Hold to draw, let go to loose.',{rank:t>1?'rare':t?'fine':'',stats:[['Power',round(56*[1,1.33,1.67][t])],['Arrows',arrowsLeft(s)]]})
 arm('lasso',LASSO,'Lasso','Hold to swing, let go to throw. Hold again to pull. Beside the caught: Use to tie.',{type:'Tool'})
 arm('pickaxe',PICK,'Pickaxe','Breaks boulders into stones for tombs, walls and hearths.',{type:'Tool'});arm('hoe',HOE,'Hoe','Clears grass, flowers and bushes. The ground stays bare for days.',{type:'Tool'})
 arm('spade',SPADE,'Shovel','Digs soil, graves and foundations.',{type:'Tool'})
 const worn=(id,name,part,on,act,dye)=>put(id,'wear',name,{pic:garment(id,dye!=null?c.dye[dye]:null),on,part,dye,what:id==='cape'?'':GOODS[id]?.what||'',rank:rank(id,GOODS[id]?.price||0),label:on?'Take off':'Put on',act})
 for(const k of ['jerkin','robe','plate'])if(own[k])worn(k,GOODS[k].name,'chest',c.outer===k,()=>{c.outer=c.outer===k?'none':k;if(c.outer==='plate')c.shirt=1},k==='plate'?null:'outer')
 if(own.helm)worn('helm','Steel helmet','head',!!c.helm,()=>toggle(w,'helm'));if(own.fur)worn('fur','Fur collar','neck',!!c.fur,()=>toggle(w,'fur'))
 worn('shirt','Linen shirt','shirt',!!c.shirt||c.outer==='plate',c.outer==='plate'?null:()=>toggle(w,'shirt'),'shirt')
 worn('cape','Cape','back',!!c.cape,()=>{c.cape=c.cape?0:1;if(s.coat){c.dye.cape=s.coat.dye;s.coat=null;w.coatSheet=null}},'cape')
 worn('scarf','Scarf','scarf',!!c.scarf,()=>toggle(w,'scarf'),'cape');worn('gloves','Gloves','hands',!!c.gloves,()=>toggle(w,'gloves'));worn('legs','Trousers','legs',true,null,'legs')
 for(const [k,n] of Object.entries(pack(s)))if(n>0&&GOODS[k]?.mat)put(k,'goods',GOODS[k].name,{n,what:GOODS[k].what,type:'Material'});else if(n>0&&GOODS[k])put(k,k==='meat'?'goods':'food',GOODS[k].name,{n,what:GOODS[k].what,label:/^(draught|focus|mead)$/.test(k)?'Drink':'Eat',act:()=>consume(w,k)})
 if(p.wrap)put('bandage','food','Clean bandage',{n:p.wrap,what:'+45 health',label:'Dress wounds',act:()=>{if(p.hp>=100)return w.say('You are already well.');p.hp=min(100,p.hp+45);p.wrap--;w.fx('heal',p.eye,6)}})
 if(arrowsLeft(s))put('arrows','goods','Arrows',{n:arrowsLeft(s),what:'Ash shafts and goose feathers.'})
 if(p.logs)put('log','goods','Short log',{n:p.logs,what:'Racks, hearths and smiths take them.',type:'Timber'})
 if(pack(s).hide)put('hide','goods','Hide',{n:pack(s).hide,type:'Trade good'})
 if(s.echo&&!s.chimed)put('bell','key','Silver tongue',{type:'Key item',rank:'rare',what:'Take it to Cloudrest.'})
 if(s.crown==='free'&&s.lodge>=lodgeSteps&&!s.keyGiven)put('key','key','Una’s key',{type:'Key item',rank:'rare',what:'Give it to Una.'})
 if(s.scaleTaken)put('scale','key','Storm scale',{type:'Key item',rank:'rare',what:'Sword and axe wear half as quickly.'})
 return l
}
const spells=[null,null,['Ember','A bolt of fire. Hold it for a stream. Grass, wood and paper catch.'],['Mend','Heals whoever you look at, or yourself when you look away.'],['Gale','Pushes people, timber and furniture.'],null,['Grasp','Lifts things from across a room. Attack to throw.'],['Storm','Leaps from one enemy to the next, further in rain and water.'],['Frost','Stills fire, wolves and water. Ice carries you for half a minute.'],['Blast','A ball of fire. The longer you hold, the greater the burst.'],['Mortis','Kills what it touches. Nobody forgives it.'],['Raise','Calls back the dead, as a thrall, as a restless one, or alive.'],null,null,['Matter','Earth, water, air and what grows, taken by the hand. Hold it, then let go.'],null,null,null,['Sunfall','A small sun, grown overhead and thrown far. Nothing near it is left standing.'],['Pale hand','Right palm, left palm, both. Close by it strikes, from afar it flies. Hold it, and a ring opens where it lands.'],['Ascendant','Makes a hero of you. Jump to fly, push the stick fully for speed, tap guard to blink, hold guard to land. Attack shoots from the palms, strikes close by, and dives on an enemy at full speed. Hold attack for the great beam.']]
const el=(tag,c,parent,text)=>{const e=document.createElement(tag);if(c)e.className=c;if(text!=null)e.textContent=text;parent?.appendChild(e);return e}
const tint=i=>'#'+DYES[i][1].toString(16).padStart(6,'0')
const kinds=[['all','All','menu'],['arms','Weapons','sword'],['wear','Clothing','cloak'],['food','Provisions','use'],['goods','Goods','pack']]
// One square with a thing in it.
function tile(P,box,q,{on,pick,go,price,dim,dear}={}){
 const b=el('button','tile '+(q.rank||'')+(q.on?' worn':'')+(on?' picked':'')+(dim?' dim':'')+(dear?' dear':''),box);b.setAttribute('aria-label',q.name);b.title=q.name
 if(q.glyph)b.insertAdjacentHTML('beforeend','<span class="rune">'+(art(q.glyph)||glyph(q.glyph))+'</span>');else b.appendChild(icon(q.pic));el('span','sr',b,q.name)
 if(q.n>1)el('i','n',b).dataset.n=q.n;if(price!=null)el('i','cost',b).dataset.n=price;if(q.off)b.disabled=true
 b.onclick=e=>{e.stopPropagation();P.g.sound.fx('select');if(on&&go)go();else pick()};return b
}
const blanks=(box,n)=>{for(let i=0;i<n;i++)el('div','tile empty',box)}
function card(P,mid,q,rows,buttons){
 const c=el('div','card '+(q.rank||''),mid),top=el('div','top',c),name=el('div','',top);el('h3','',name,q.name);el('span','type',name,q.type+(q.on?'  ·  Equipped':''));if(!q.glyph)top.appendChild(icon(q.pic,'big'));else top.insertAdjacentHTML('beforeend','<span class="rune big">'+(art(q.glyph)||glyph(q.glyph))+'</span>')
 for(const [a,b,d] of rows||q.stats||[]){const r=el('div','stat',c);el('span','',r,a);el('b',d>0?'better':d<0?'worse':'',r,b)}
 if(q.what)el('p','what',c,q.what);if(q.tale)el('p','tale',c,q.tale)
 const row=el('div','acts',c);buttons?.(row);if(!row.children.length)row.remove();return c
}
const press=(P,box,label,ic,fn,c='')=>P.btn(label,fn,ic,box,c)
function grids(root){const k={};for(const n of ['left','mid','right'])k[n]=el('div',n,root);return k}
const scrolls=root=>[...root.querySelectorAll('.tiles')].map(e=>e.scrollTop)
export const tabs=(P,now)=>{const g=P.g,nav=ui('panelTabs');for(const [id,label,page] of [['bag','Inventory','gear'],['craft','Crafting','gear'],['spells','Magic','gear'],['book','Book','book'],['map','Map','book'],['menu','Menu','menu']]){const b=el('button',now===id?'now':'',nav,label);b.onclick=()=>{g.sound.fx('select');if(page==='gear')g.open('gear',{tab:id});else g.open(page,{go:id==='map'?'map':undefined})}}}
const coins=w=>{ui('panelPurse').textContent=purse(w.s);ui('panelPurse').hidden=false}
export function showBag(P,arg={}){
 if((arg.tab||P.bagTab)==='craft'){P.bagTab='craft';return showCraft(P,arg)}
 const g=P.g,w=g.w,s=w.s,p=w.p,tab=P.bagTab=arg.tab||P.bagTab||'bag',keep=arg.keep?scrolls(P.root):null,again=()=>showBag(P,{tab,keep:1}),items=bag(w),magic=tab==='spells'
 if(g.stand?.kind!=='mirror'){g.stand=mirror(w);g.stand.kind='mirror'}g.stand.side=.13
 P.header('Inventory','Traveller');tabs(P,tab);coins(w);const {left,mid,right}=grids(P.root)
 const dress=()=>{buildBody(wearRole(s),2);g.save();again()},doing=q=>()=>{const wear=q.kind==='wear';q.act();P.pick=q.id;if(wear)dress();else{g.save();again()}}
 const runes=spells.map((q,i)=>q&&{id:'spell'+i,name:q[0],glyph:['','','ember','mend','gale','bloom','grasp','storm','frost','blast','curse','raise','','','matter','','','','sunfall','palehand','ascend'][i],type:'Spell',what:q[1],tale:'',on:p.tool===i,off:!learned(s,i),stats:[['Focus',costOf(s,i)]],label:p.tool===i?'In your hand':'Take in hand',act:p.tool===i?null:()=>w.equip(i)}).filter(Boolean)
 const list=magic?runes:items.filter(q=>(P.sort||'all')==='all'||q.kind===P.sort||P.sort==='goods'&&q.kind==='key'),all=magic?runes:items;let sel=all.find(q=>q.id===P.pick&&!q.off)||all.find(q=>q.on)||(magic?null:all[0]);const pick=q=>()=>{P.pick=q.id;again()}
 // ---- who you are: what you wear round a list of numbers
 const doll=el('div','doll',left),part=k=>items.find(q=>q.part===k&&q.on),weapon=k=>items.find(q=>q.id.startsWith(k)&&q.kind==='arms'&&(q.on||k==='spade'))
 for(const [q,ghost] of [[part('head'),'guard'],[part('neck'),'cloak'],[part('scarf'),'cloak'],[part('back'),'cloak'],[weapon('sword'),'sword'],[part('chest'),'cloak'],[part('shirt'),'cloak'],[weapon('bow'),'bow'],[weapon('axe'),'axe'],[part('hands'),'grasp'],[part('legs'),'cloak'],[weapon('spade'),'dig']])
  if(q){const b=tile(P,doll,q,{on:sel===q&&!magic,pick:()=>{P.pick=q.id;P.sort='all';showBag(P,{tab:'bag'})},go:q.act&&doing(q)});b.querySelector('.sr').remove()}else el('div','tile empty',doll).innerHTML=glyph(ghost)
 const nums=el('div','nums',left),bar=(k,a,b,c)=>{const r=el('div','num',nums);el('span','',r,k);el('b','',r,b?floor(a)+' / '+b:a);if(b)el('i','',r).style.cssText='--k:'+max(0,min(1,a/b))+';--c:'+c}
 bar('Health',p.hp,100,'#c8463a');bar('Stamina',p.stamina,100,'#6fa05a');if(s.magic||s.cheats?.spells)bar('Focus',p.mana,100,'#4f8fd0');bar('Sword',round(27*bite(s,0)));bar('Axe',round(34*bite(s,1)));bar('Bow',round(56*bowPower(s)));bar('Armour',round((1-armour(s))*100)+' %');bar('Logs',p.logs)
 // ---- the thing you look at, and yourself behind it
 if(sel)card(P,mid,sel,null,row=>{
  if(sel.act)press(P,row,sel.label,sel.glyph||(sel.kind==='food'||sel.id==='meat'?'use':'check'),doing(sel),'gold')
  if(sel.dye&&sel.on){const d=el('div','dots',row),c=wearing(s);DYES.forEach(([name],i)=>{if(!owned(s)['dye'+i])return;const b=el('button','dot'+(c.dye[sel.dye]===i?' now':''),d);b.style.setProperty('--c',tint(i));b.setAttribute('aria-label',name);b.title=name;b.onclick=()=>{g.sound.fx('select');c.dye[sel.dye]=i;P.pick=sel.id;dress()}})}
 })
 if(magic&&!s.magic)el('small','hint',mid,'Study fire, healing and wind with Ansel at the College of Glass.')
 else if(p.edge<5||p.axe<5)el('small','hint',mid,'Your blades are blunt. Orr and Vale can repair them.')
 const foot=el('div','foot',mid);press(P,foot,'Pack log','pack',()=>{g.close();w.pack()});if(p.tool<2&&!p.mount)press(P,foot,p.armed===false?'Draw':'Sheathe','sword',()=>{g.close();w.sheathe()});press(P,foot,p.mount?'Dismount':'Call horse','horse',()=>{g.close();w.ride()});if(P.sort==='wear'&&!magic)press(P,foot,'Usual clothes','restart',()=>{s.wear={...usual(),outer:owned(s).jerkin?'jerkin':'none'};if(s.coat)s.coat=null;dress()})
 spin(P,mid)
 // ---- everything else
 if(!magic){const f=el('div','sorts',right);for(const [k,label,ic] of kinds){const b=el('button',(P.sort||'all')===k?'now':'',f);b.innerHTML=glyph(ic);b.setAttribute('aria-label',label);b.title=label;b.onclick=()=>{g.sound.fx('select');P.sort=k;showBag(P,{tab})}}el('span','',f,(kinds.find(k=>k[0]===(P.sort||'all'))[1]))}
 const box=el('div','tiles',right);for(const q of list)tile(P,box,q,{on:sel===q,pick:pick(q),go:q.act&&doing(q)});blanks(box,max(0,magic?20-list.length:list.length<30?30-list.length:(5-list.length%5)%5))
 if(keep)[...P.root.querySelectorAll('.tiles')].forEach((e,i)=>e.scrollTop=keep[i]||0)
 g.dirty=true
}
// The mat: recipes on the left, the traveller kneeling at it, materials on the right.
export function showCraft(P,arg={}){
 const g=P.g,w=g.w,again=()=>showCraft(P,{});if(g.stand?.kind!=='bench'){g.stand=bench(w);g.stand.side=.1}
 P.header('Crafting','Traveller');tabs(P,'craft');coins(w);const {left,mid,right}=grids(P.root),sel=RECIPES.find(r=>r.id===P.recipe)||RECIPES.find(r=>!hindrance(w,r))||RECIPES[0],busy=g.stand.began!=null
 if(!busy)g.stand.recipe=sel
 el('h4','',left,'What you can make');const list=el('div','recipes',left);for(const r of RECIPES){const no=hindrance(w,r),b=el('button','recipe'+(r===sel?' picked':'')+(no?' dim':''),list);b.appendChild(icon(r.pic));el('span','',b,r.name);b.onclick=()=>{if(g.stand.began!=null)return;g.sound.fx('select');P.recipe=r.id;again()}}
 {const b=el('button','recipe',list);b.appendChild(icon('billet'));el('span','',b,'Blueprints: furniture, houses, tombs');b.onclick=()=>g.open('book',{go:'build'})}
 const no=hindrance(w,sel);card(P,mid,{...sel,type:'Recipe',what:'',tale:sel.what},Object.entries(sel.need).map(([k,n])=>[GOODS[k]?.name||k[0].toUpperCase()+k.slice(1),haveOf(w,k)+' / '+n,haveOf(w,k)>=n?1:-1]).concat(sel.fire?[['Fire',nearFire(w)?'burning':'none near',nearFire(w)?1:-1]]:[]),row=>{const b=press(P,row,busy?'Working …':'Make it','axe',()=>begin(P,sel),'gold');b.disabled=!!no||busy;if(no&&no!=='Something is missing.')el('small','',row,no)})
 const bar=el('div','progress',mid);el('i','',bar);bar.hidden=!busy
 el('h4','',right,'Materials');const box=el('div','tiles',right),mats=bag(w).filter(q=>q.type==='Material'||['hide','meat','log','arrows'].includes(q.id));for(const q of mats)tile(P,box,q,{pick(){},dim:!(q.id in sel.need)});blanks(box,max(0,20-mats.length));el('small','hint',right,mats.length?'Boughs give sticks and bast. Split logs give billets and sticks. Geese, ducks and crows give feathers.':'Fell a tree with the axe, cut off its boughs, and strip them with Use.')
 spin(P,mid);g.dirty=true
}
function begin(P,r){
 const g=P.g,w=g.w,S=g.stand;if(hindrance(w,r)||S.began!=null)return;S.recipe=r;S.began=g.standing||0;showCraft(P,{});P.root.classList.add('making')
 const total=r.steps.reduce((a,s)=>a+s[1],0),sounds={carve:'scrape',bind:'creak',twist:'soft',lay:'thump',turn:'crackle'};let beat=0;clearInterval(P.pen)
 P.pen=setInterval(()=>{
  if(g.panel!=='gear'||g.stand!==S){clearInterval(P.pen);P.root.classList.remove('making');if(!S.given){S.given=1;if(craft(w,r))g.save()}return}
  const t=(g.standing||0)-S.began,i=P.root.querySelector('.progress i');if(i)i.style.width=clamp(t/total)*100+'%'
  if(t<total){let u=t,step=r.steps[0][0];for(const [n,d] of r.steps){if(u<d){step=n;break}u-=d}if(t-beat>(step==='twist'?.8:.62)){beat=t;g.sound.fx(sounds[step]||'soft')}}
  else if(!S.given){S.given=1;if(craft(w,r)){g.sound.fx('ready');g.save();w.hook.vibrate?.(20)}}
  if(t>total+1.5){clearInterval(P.pen);S.began=null;S.given=0;P.root.classList.remove('making');showCraft(P,{})}
 },60)
}
// A finger across the middle turns the traveller round.
function spin(P,mid){const g=P.g;let x=null;mid.onpointerdown=e=>{if(e.target===mid)x=e.clientX};mid.onpointermove=e=>{if(x!=null&&g.stand?.kind==='mirror'){g.stand.spin+=(e.clientX-x)*.011;x=e.clientX;g.dirty=true}};mid.onpointerup=mid.onpointercancel=mid.onpointerleave=()=>x=null}
// A chest of one's own: what lies in it on the left, what is carried on the right.
// One touch moves the whole pile over.
export function showStore(P,arg={}){
 const g=P.g,w=g.w,o=arg.o||P.chest;P.chest=o;const keep=arg.keep?scrolls(P.root):null,again=()=>showStore(P,{o,keep:1}),S=storeOf(w,o),mine=pack(w.s)
 P.header(o.spec.title,'Yours');coins(w);const {left,mid,right}=grids(P.root),item=(k,n)=>({id:k,pic:k==='coins'?'coins':k,name:k==='coins'?'Coins':k==='log'?'Short log':GOODS[k]?.name||(k==='hide'?'Hide':k),n})
 const row=(box,l,to)=>{for(const [k,n] of l)tile(P,box,item(k,n),{pick:()=>{moveStore(w,o,k,to);g.save();again()}})}
 const inside=Object.entries(S).filter(q=>q[1]>0),carried=carriedOf(w)
 el('h4','',left,'In the '+o.spec.title.toLowerCase());const a=el('div','tiles',left);row(a,inside,-1);blanks(a,max(0,20-inside.length))
 el('h4','',right,'Your pack');const b=el('div','tiles',right);row(b,carried,1);blanks(b,max(0,20-carried.length))
 const box=el('div','storebox',mid);if(carried.some(q=>q[0]!=='coins'))press(P,box,'Put everything in','use',()=>{for(const [k] of carried)if(k!=='coins')moveStore(w,o,k,1);g.save();again()});if(inside.length)press(P,box,'Take everything out','use',()=>{for(const [k] of inside)moveStore(w,o,k,-1);g.save();again()});el('small','hint',box,'Touch a pile to move it over.')
 if(keep)[...P.root.querySelectorAll('.tiles')].forEach((e,i)=>e.scrollTop=keep[i]||0);void mine;g.dirty=true
}
const compare=(w,id)=>{const s=w.s,t=GOODS[id].tier;if(t){const own=armsTier(s,t[0]),base={sword:27,axe:34,bow:56}[t[0]],at=n=>round(base*(t[0]==='axe'?1+.34*n:t[0]==='sword'?[1,1.25,1.5][n]:[1,1.33,1.67][n])),d=at(t[1])-at(own);return [['Attack',at(own)+' → '+at(t[1]),d]]}if(id==='plate'||id==='helm'){const a=round((1-armour(s))*100),b=a+(owned(s)[id]?0:id==='plate'?33:12);return [['Armour',a+' % → '+b+' %',b-a]]}return []}
export function showShop(P,arg={}){
 const g=P.g,w=g.w,s=w.s,o=arg.o||s.actors.find(a=>a.id===P.keeper);P.keeper=o.id;const k=KEEPERS[keeperOf(o)],keep=arg.keep?scrolls(P.root):null,again=()=>showShop(P,{o,keep:1}),stock=stockOf(s,keeperOf(o)),sale=offers(w,o)
 if(g.stand?.of!==o){g.stand=speaker(w,o);g.stand.of=o;g.stand.sx=.24;g.stand.talk=0}
 P.header(k.title,o.name);coins(w);const {left,mid,right}=grids(P.root),goods=k.sells.map(id=>({id,pic:id,name:GOODS[id].name,type:typeOf(id),what:GOODS[id].what,tale:tale[id]||'',rank:rank(id,GOODS[id].price),n:stock[id],price:priceOf(w,o,id),has:hasGood(w,id)}))
 const mine=bag(w).filter(q=>!sale.some(e=>e.key===q.id)),sell=sale.map(e=>({id:'sell:'+e.key,pic:e.pic,name:e.name,type:'To sell',what:'',tale:tale[e.key]||'',n:e.n,price:e.price,e})),both=[...goods,...sell]
 if(arg.tab==='sell')P.deal=sell[0]?.id;const sel=both.find(q=>q.id===P.deal)||goods.find(q=>q.n&&!q.has)||goods[0]
 const buy=q=>{if(!q.n||q.has)return;if(!pay(w,q.price)){g.sound.fx('tap');P.word='You need '+(q.price-purse(s))+' more coins.';return again()}stock[q.id]--;o.coins=(o.coins||0)+q.price*.5;give(w,q.id);if(GOODS[q.id].wear||q.id==='cape')buildBody(wearRole(s),2);w.event('buy',q.id);P.word='“'+['A good choice.','Look after it.','Pleasure doing business.','You will not regret it.'][(purse(s)+q.price)%4]+'”';g.save();P.deal=q.id;again()}
 const part=q=>{q.e.take();earn(w,q.price);w.event('sell',q.name);P.word='“Here you are. '+q.price+(q.price>1?' coins':' coin')+'.”';g.save();again()}
 const pick=q=>()=>{P.deal=q.id;P.word=null;again()},broke=q=>purse(s)<q.price
 el('h4','',left,'For sale');const a=el('div','tiles',left);for(const q of goods)tile(P,a,{...q,on:q.has&&!!GOODS[q.id].one},{on:sel===q,pick:pick(q),go:()=>buy(q),price:q.has?null:q.price,dim:q.has||!q.n,dear:broke(q)});blanks(a,max(0,20-goods.length))
 const names={logs:'timber',meat:'meat',hides:'hides',fishes:'fish',carcass:'fresh game',iron:'weapons and armour',things:'household goods'}
 el('h4','',right,'Your bag');const b=el('div','tiles',right);for(const q of sell)tile(P,b,q,{on:sel===q,pick:pick(q),go:()=>part(q),price:q.price});for(const q of mine)tile(P,b,q,{pick:()=>{P.word='“'+(k.buys.length?'I only buy '+k.buys.map(b=>names[b]).join(', ').replace(/, ([^,]*)$/,' and $1')+'.':'I do not buy, I only sell.')+'”';again()},dim:true});blanks(b,max(0,20-sell.length-mine.length))
 card(P,mid,sel,[...(sel.e||sel.has?[]:compare(w,sel.id)),[sel.e?'Offers':'Price',sel.price+(sel.price>1?' coins':' coin')],[sel.e?'You have':'In stock',sel.n||'None']],row=>{
  if(sel.e)press(P,row,'Sell','use',()=>part(sel),'gold')
  else{const b=press(P,row,sel.has?'You have it':!sel.n?'Sold out':'Buy','pack',()=>buy(sel),'gold');b.disabled=sel.has||!sel.n;if(!b.disabled&&broke(sel))b.classList.add('dear')}
 })
 el('p','word',mid,P.word||(o.trust>1?'“For you, a better price.”':o.trust<0?'“Coins first. Then we talk.”':'“Have a look. New goods come in every morning.”'));P.word=null
 const foot=el('div','foot',mid);press(P,foot,'Back','arrow',()=>g.open('interact',{type:'npc',obj:o}))
 if(keep)[...P.root.querySelectorAll('.tiles')].forEach((e,i)=>e.scrollTop=keep[i]||0)
 g.dirty=true
}
// ---- a conversation. encounter() has written its lines into the page; they
// are sorted here into what is said, what you notice, and what you can answer.
export function layTalk(P,t){
 const g=P.g,o=t.obj,npc=t.type==='npc',root=P.root,all=[...root.children],speech=el('div','speech'),facts=el('div','facts'),choices=el('div','choices')
 for(const e of all){if(e.tagName==='BUTTON')choices.appendChild(e);else if(e.classList.contains('line'))e.remove();else if(e.tagName==='SMALL'||e.dataset?.memory)facts.appendChild(e);else speech.appendChild(e)}
 if(!speech.children.length&&facts.children.length){while(facts.children.length)speech.appendChild(facts.firstChild)}
 root.append(speech,choices);if(facts.children.length)speech.appendChild(facts)
 const leave=[...choices.children].find(b=>b.textContent==='Leave');if(leave){leave.classList.add('leave');choices.appendChild(leave)}
 if(npc&&!o.undead&&!o.abed){const p=el('span','bond',ui('panelOver')),n=round(o.trust||0);p.title='Trust';for(let i=0;i<5;i++)el('i',i<Math.abs(n)?n>0?'on':'bad':'',p)}
 if(npc&&o.role!=='wolf'){g.stand=speaker(g.w,o);g.stand.of=o}
 write(P,speech)
 const place=()=>ui('panel').style.setProperty('--said',speech.offsetHeight+'px');place();P.sizes?.disconnect();if(self.ResizeObserver){P.sizes=new ResizeObserver(place);P.sizes.observe(speech)}
}
// Words appear as they are spoken. A tap shows the rest at once.
function write(P,speech){
 const g=P.g,lines=[...speech.querySelectorAll('.quote')],stand=g.stand;clearInterval(P.pen);if(!lines.length||matchMedia('(prefers-reduced-motion: reduce)').matches||g.testFreeze){if(stand)stand.talk=lines.length?.4:0;return}
 const parts=lines.map(e=>{const s=e.textContent;e.textContent='';return {s,a:el('span','',e),b:el('span','unsaid',e,s)}});let n=0;const total=parts.reduce((q,p)=>q+p.s.length,0),began=performance.now()
 const show=()=>{let k=n;for(const p of parts){const c=max(0,min(p.s.length,k));p.a.textContent=p.s.slice(0,c);p.b.textContent=p.s.slice(c);k-=p.s.length}},end=()=>{n=total;show();clearInterval(P.pen);if(stand)stand.talk=0}
 P.pen=setInterval(()=>{if(g.panel!=='interact'||!speech.isConnected)return clearInterval(P.pen);n=(performance.now()-began)*.048|0;if(n>=total)end();else show()},33);speech.onclick=end;show()
}
