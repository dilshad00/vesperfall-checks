// Turns the CC0 Quaternius animation libraries into art/moves.bin, measured
// for our own skeleton. Run: node convert-moves.mjs "<folder with UAL1.glb and UAL2.glb>"
import fs from 'node:fs'
import path from 'node:path'
import {Matrix4,Vector3,Quaternion} from 'three'
const dir=process.argv[2],V=(x=0,y=0,z=0)=>new Vector3(x,y,z),FPS=24,SCALE=12000,THIGH=.432,CALF=.424,ANKLE=.11
// name in the game: [file, clip, loops]
const want={idle:[1,'Idle_Loop',1],talk:[1,'Idle_Talking_Loop',1],fold:[2,'Idle_FoldArms_Loop',1],no:[2,'Idle_No_Loop',1],yes:[2,'Yes',1],rail:[2,'Idle_Rail_Loop',1],walk:[1,'Walk_Loop',1],formal:[1,'Walk_Formal_Loop',1],jog:[1,'Jog_Fwd_Loop',1],sprint:[1,'Sprint_Loop',1],carry:[2,'Walk_Carry_Loop',1],crouch:[1,'Crouch_Idle_Loop',1],sneak:[1,'Crouch_Fwd_Loop',1],
 jump:[1,'Jump_Loop',1],land:[1,'Jump_Land',0],roll:[1,'Roll',0],slide:[2,'Slide_Loop',1],swim:[1,'Swim_Fwd_Loop',1],tread:[1,'Swim_Idle_Loop',1],
 kneel:[1,'Fixing_Kneeling',1],harvest:[2,'Farm_Harvest',1],plant:[2,'Farm_PlantSeed',1],water:[2,'Farm_Watering',1],eat:[2,'Consume',0],castIn:[1,'Spell_Simple_Enter',0],cast:[1,'Spell_Simple_Idle_Loop',1],shoot:[1,'Spell_Simple_Shoot',0],pick:[1,'PickUp_Table',0],use:[1,'Interact',0],push:[1,'Push_Loop',1],
 sit:[1,'Sitting_Idle_Loop',1],sitTalk:[1,'Sitting_Talking_Loop',1],guard:[1,'Sword_Idle',1],cutA:[2,'Sword_Regular_A',0],cutB:[2,'Sword_Regular_B',0],cutC:[2,'Sword_Regular_C',0],swing:[1,'Sword_Attack',0],shield:[2,'Idle_Shield_Loop',1],hitChest:[1,'Hit_Chest',0],hitHead:[1,'Hit_Head',0],knock:[2,'Hit_Knockback',0],shamble:[2,'Zombie_Walk_Fwd_Loop',1],dance:[1,'Dance_Loop',1],torch:[1,'Idle_Torch_Loop',1],
 chopTree:[2,'TreeChopping_Loop',1],throwIt:[2,'OverhandThrow',0],lantern:[2,'Idle_Lantern_Loop',1],call:[2,'Idle_Rail_Call',1],leap:[1,'Jump_Start',0],sitDown:[1,'Sitting_Enter',0],sitUp:[1,'Sitting_Exit',0],rise:[2,'LayToIdle',0],parry:[2,'Sword_Block',0],backA:[2,'Sword_Regular_A_Rec',0],backB:[2,'Sword_Regular_B_Rec',0],undead:[2,'Zombie_Idle_Loop',1],claw:[2,'Zombie_Scratch',0],jab:[1,'Punch_Jab',0],cross:[1,'Punch_Cross',0],open:[2,'Chest_Open',0],stagger:[2,'Idle_Shield_Break',0],drive:[1,'Driving_Loop',1],vault:[2,'ClimbUp_1m_RM',0]}
const plain=n=>n.replace('DEF-','').replace('hips','pelvis').replace('spine.00','spine_0').replace(/^neck$/,'neck_01').replace(/^head$/,'Head').replace('upper_arm','upperarm').replace('forearm','lowerarm').replace('shin','calf').replace(/^f_/,'').replace(/\.(\d\d)/,'_$1').replace(/\.L$/,'_l').replace(/\.R$/,'_r')
function load(file){
 const b=fs.readFileSync(path.join(dir,file)),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(20+n+8),sizes={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}
 const read=i=>{const a=g.accessors[i],w=g.bufferViews[a.bufferView],c=sizes[a.type],o=new Float32Array(a.count*c),at=(w.byteOffset||0)+(a.byteOffset||0),s=w.byteStride||c*4;if(a.componentType!==5126)throw Error('type');for(let k=0;k<a.count;k++)for(let j=0;j<c;j++)o[k*c+j]=bin.readFloatLE(at+k*s+j*4);return o}
 const parent=new Map();g.nodes.forEach((q,i)=>q.children?.forEach(c=>parent.set(c,i)))
 const skin=g.skins[0],ib=read(skin.inverseBindMatrices),bind={},id={};skin.joints.forEach((j,k)=>{const m=plain(g.nodes[j].name);id[m]=j;bind[m]=new Matrix4().fromArray(ib.slice(k*16,k*16+16)).invert()})
 return {g,read,parent,bind,id}
}
const libs={1:load('UAL1.glb'),2:load('UAL2.glb')},pos=m=>V().setFromMatrixPosition(m),rot=m=>{const q=new Quaternion();m.decompose(V(),q,V());return q}
const index={},chunks=[];let offset=0
for(const [name,[file,clip,loop]] of Object.entries(want)){
 const {g,read,parent,bind,id}=libs[file],an=g.animations.find(a=>a.name===clip);if(!an)throw Error('No '+clip)
 const tracks=new Map();let T=0;for(const c of an.channels){const s=an.samplers[c.sampler],t=read(s.input),v=read(s.output);T=Math.max(T,t[t.length-1]);const k=tracks.get(c.target.node)||{};k[c.target.path]={t,v,step:s.interpolation==='STEP'};tracks.set(c.target.node,k)}
 const at=(k,t,n)=>{const {t:q,v}=k;let i=0;while(i<q.length-2&&q[i+1]<t)i++;const u=q.length<2?0:Math.max(0,Math.min(1,(t-q[i])/(q[i+1]-q[i]||1))),a=v.subarray(i*n,i*n+n),b=q.length<2?a:v.subarray((i+1)*n,(i+1)*n+n);return n===4?new Quaternion(...a).slerp(new Quaternion(...b),u):V(...a).lerp(V(...b),u)}
 const world=(j,t,memo)=>{if(memo.has(j))return memo.get(j);const n=g.nodes[j],k=tracks.get(j)||{},p=k.translation?at(k.translation,t,3):V(...(n.translation||[0,0,0])),q=k.rotation?at(k.rotation,t,4):new Quaternion(...(n.rotation||[0,0,0,1])),m=new Matrix4().compose(p,q,V(...(n.scale||[1,1,1])));if(parent.has(j))m.premultiply(world(parent.get(j),t,memo));memo.set(j,m);return m}
 const R=n=>pos(bind[n]),leg=(THIGH+CALF)/(R('thigh_l').distanceTo(R('calf_l'))+R('calf_l').distanceTo(R('foot_l'))),low=R('foot_l').y,N=Math.max(2,Math.round(T*FPS)+(loop?0:1)),out=[],ank=[[],[]]
 for(let f=0;f<N;f++){
  const memo=new Map(),t=loop?f/N*T:f/(N-1)*T,W=n=>world(id[n],t,memo),P=n=>pos(W(n)),D=n=>rot(W(n)).multiply(rot(bind[n]).invert()),fit=p=>V(p.x*leg,ANKLE+(p.y-low)*leg,p.z*leg)
  const hip=fit(P('thigh_l').add(P('thigh_r')).multiplyScalar(.5)),row=[...hip.toArray(),...D('pelvis').toArray()]
  // The chest turns with the upper spine, but stands where the neck really is.
  const chest=D('spine_03'),up0=R('neck_01').sub(R('pelvis')).normalize(),up=P('neck_01').sub(P('pelvis')).normalize();chest.premultiply(new Quaternion().setFromUnitVectors(up0.applyQuaternion(chest),up));row.push(...chest.toArray(),...D('Head').toArray())
  for(const [s,n] of [[-1,'_r'],[1,'_l']]){const S=P('upperarm'+n),E=P('lowerarm'+n),H=P('hand'+n),h=D('hand'+n);row.push(...E.clone().sub(S).normalize().toArray(),...H.clone().sub(E).normalize().toArray(),...V(s,0,0).applyQuaternion(h).toArray(),...V(0,-1,.5).applyQuaternion(h).toArray())}
  ;[['_r'],['_l']].forEach(([n],i)=>{const A=fit(P('foot'+n)),K=P('calf'+n),mid=P('thigh'+n).add(P('foot'+n)).multiplyScalar(.5),knee=K.sub(mid).normalize();ank[i].push(A.clone());row.push(...A.toArray(),...D('foot'+n).toArray(),...knee.toArray())})
  out.push(...row)
 }
 // Where in the cycle does the right foot reach furthest forward, and how much
 // ground does one cycle cover while a foot stands still?
 const meta={at:offset,n:N,t:+T.toFixed(4),loop};if(['walk','formal','jog','sprint','carry','sneak','shamble'].includes(name)){
  // The first frame in which the right foot has come down in front.
  const y=ank[0].map(p=>p.y),lowest=Math.min(...y);let k=ank[0].reduce((m,p,i,l)=>p.z>l[m].z?i:m,0);for(let i=0;i<N&&y[k%N]>lowest+.04;i++)k++;meta.front=(k%N)/N;let sum=0,c=0;for(const L of ank){const lo=Math.min(...L.map(p=>p.y));for(let i=0;i<N;i++){const a=L[i],b=L[(i+1)%N];if(a.y<lo+.022&&b.y<lo+.022&&b.z<a.z){sum+=(a.z-b.z)*N;c++}}}meta.far={jog:5.1,sprint:5.7}[name]||+(sum/c).toFixed(3)}
 index[name]=meta;const q=Int16Array.from(out,x=>Math.round(Math.max(-2.7,Math.min(2.7,x))*SCALE));chunks.push(Buffer.from(q.buffer));offset+=q.length;console.log(name.padEnd(9),N,'frames',T.toFixed(2)+'s',meta.far?'cycle '+meta.far+' m, '+(meta.far/T).toFixed(2)+' m/s':'','hip',(out[1]).toFixed(2))
}
const head=Buffer.from(JSON.stringify({row:59,scale:SCALE,clips:index})),size=Buffer.alloc(4),pad=Buffer.alloc((4-(4+head.length)%4)%4);size.writeUInt32LE(head.length);fs.writeFileSync('../art/moves.bin',Buffer.concat([size,head,pad,...chunks]));console.log('moves.bin',fs.statSync('../art/moves.bin').size)
