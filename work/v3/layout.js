import {JUDGE} from './gallows'
import {v,PI,max,min,sin,cos,abs,hypot,clamp,smooth,floor} from './core.js'
import {openGround,homes,onPlot} from './places.js'
import {outside,amber} from './beyond.js'
export const half=PI*.5
export const pass=[0,91],village=[.7,11.8]
export const firePit=v(4.12,.808,4.93)
export const kitchen=v(4.92,0,4.93)
export const counter=v(4.15,.83,6.95)
export const table=v(4.15,0,7.98)
export const seats=[{x:3.357,z:7.45,yaw:half},{x:4.943,z:7.45,yaw:-half},{x:3.357,z:8.53,yaw:half},{x:4.943,z:8.53,yaw:-half}]
export const site=v(-6.84,0,3.8)
export const rack=v(-4.63,0,7.96)
export const lodgeSteps=10
export const lodgeWork=v(-4.45,0,5.17)
export const grove=[[-4.75,12.48,1.13,0],[-8.84,11.31,1.18,1],[-12.62,12.94,1.23,0],[-3.84,23.95,1.09,0],[5.11,13.86,1.24,2],[8.8,14.42,1.32,1],[-5.13,70.5,1.24,0],[5.73,68.35,1.476,0],[-8.83,76.83,1.11,0],[8.9,76.66,1.02,0],[-4.517,62.18,.82,0],[7.8,58.3,1.29,0]]
export const hearth=v(8.42,.83,2.18)
// Actual positions of the near bench and worktop in the Ash & Stag.
// The inn is rotated a quarter turn (lane.js has its rooms). Its door is on the west wall.
export const supper={
 approach:v(8.3,0,5.352),seat:v(8.3,0,4.92),
 table:v(8.2,.821,4.506),server:v(7.395,0,4.674),
 station:v(11.53,0,1.6),counter:v(12.03,1.09,1.6),
 rest:v(10.4,0,5.75)
}
export const court=v(0,0,-98)
export const villageBuildings=[
 {id:'inn',x:10,z:2.5,angle:-half,type:'lion',title:'The Ash & Stag'},
 {id:'healer',x:-7.55,z:-5.2,angle:half,type:'cottage',title:'Infirmary'},
 {id:'college',x:6.91,z:-11.92,angle:-half,type:'hall',title:'College of Glass'},
 {id:'sky',x:8.7,z:-5.29,angle:-half,type:'tower',title:'Sky observatory',to:2},
 {id:'burial',x:-8.92,z:-13.97,angle:half,type:'tower',title:'Crypt of the Bell',to:1},
 {id:'royal',x:0,z:-83,angle:0,type:'castle',title:'The High Court'}
]
export const cloudBuildings=[
 {id:'exit',x:0,z:6,angle:PI,type:'tower',title:'Gate to the vale',to:0},
 {id:'hall',x:6.9,z:-4,angle:-half,type:'hall',title:'Wind shrine'},
 {id:'inn',x:-6,z:-9,angle:half,type:'cottage',title:'Cloudrest'},
 {id:'house',x:-7,z:2,angle:half,type:'tavern',title:'The lantern house'},
 {id:'college',x:0,z:-16,angle:0,type:'hall',title:'College of Glass'}
]
export const tombBuildings=[
 {id:'exit',x:0,z:6,angle:PI,type:'tower',title:'Gate to the vale',to:0},
 {id:'low',x:0,z:-30,angle:0,type:'tower',title:'The buried vault'}
]
export const settlements=[villageBuildings,tombBuildings,cloudBuildings]
export function trail(z){
 if(z>140)return trail0(z)+46*sin((z-140)*.0085)*smooth(140,330,z)+17*sin((z-140)*.021)*smooth(140,260,z)
 return trail0(z)
}
function trail0(z){
 if(z<-29)return smooth(-80,-57,z)*smooth(-29,-41,z)*sin(z*.226)*3.7
 if(z<=10)return 0
 if(z>55)return (1-smooth(55,64,z))*sin((z-43)*.195)*1.85+smooth(55,64,z)*smooth(89,73,z)*(.74*sin((z-89)*.358)+.273)
 return smooth(10,21,z)*sin((z-43)*.195)*1.85
}
export const river=x=>-24.25+sin(.222*x)*.94
export function activity(x,z){
 if(z>21||z< -18||abs(x)>13)return false
 return abs(x)<12.744&&z>-17&&z<=10.96||x< -3&&x>-14&&z>10.8&&z<20||x>3&&x<6&&z<14
}
export function clear(x,z,zone){
 let d=abs(x-trail(z))
 if(!zone&&(openGround(x,z)||hypot(x-JUDGE.x,z-JUDGE.z)<10.5))return true
 // The castle is meant to be seen: only a few trees stand on its hill.
 if(!zone&&x>-32&&x<33&&z<-46&&z>-82){const q=sin(floor(x/3.1)*127.1+floor(z/3.1)*311.7)*43758.5;if(q-floor(q)>.13||z<-60&&abs(x)<27&&z>-70)return true}
 if(zone)return zone==1||abs(x)<10&&z>-20&&z<11
 if(x<-100&&abs(z-gladePath(x))<3.4)return true
 if(x>11&&onEastRoad(x,z)<3.5||bare(x,z)||x>96&&shore(z)-x<6||abs(z-lighthouse.z)<9&&abs(x-lighthouse.x)<9||x>140&&x<160&&z<-18&&z>-58&&abs(x-150-(z+30)*-.12)<4)return true
 return d<3.34||z>=68&&z<99&&d<6.3+smooth(77,94,z)*4.21||abs(z-river(x))<3.48||(abs(x)<12.8&&z>=-18.5&&z<13.81)||abs(x)<15&&z>10&&z<21.4||
   (z>19&&z<48&&d<6.85)||(z<-55&&z>=-107&&abs(x)<max(13,23-smooth(-105,-57,z)*12))
}

export const glade={x:-74,z:4,yaw:Math.PI/2,pitch:0}
export function underCanopy(x,z){
 const vale=smooth(18.7,36,-x)*(1-smooth(33,68,abs(z-4)))*smooth(-196,-150,x)
 if(outside(x,z)<30)return vale
 return max(vale,amber(x,z)*smooth(30,80,outside(x,z)))
}
export function gladePath(x){return 4+sin((x+74)*.157)*.35+(x<-110?52*sin((x+110)*.0078)*smooth(-110,-300,x)+15*sin((x+110)*.023)*smooth(-110,-220,x):0)}

// The grass verge follows the street, five fences and the gaps between
// buildings. Keep thresholds, the timber yard and active workstations clear.
export function villageBed(x,z,zone=0){
 if(zone===1||z< -19||z>17||abs(x)>13.5)return 0
 if(zone===2)return abs(x)>1.83&&abs(x)<3.61&&abs(z+4)<12.4&&abs(z+9)>1.08&&abs(z+4)>1.09&&abs(z-2)>1.04?.77:0
 const edge=(a,b,c,d)=>min(smooth(a,a+.39,x),smooth(b,b-.39,x),smooth(c,c+.443,z),smooth(d,d-.443,z))
 const bank=max(
  edge(-5.5,-1.41,-2.17,1.767),edge(-5.18,-2.23,-4.326,-1.45),edge(-5.12,-2.51,-9.74,-6.02),
  edge(-7.41,-1.47,-11.75,-8.994),edge(-5.784,-1.937,-17.17,-15.091),
  edge(1.81,4.326,-10.967,-4.23),edge(3.77,6.21,-3.45,-1.65),edge(1.677,4.373,-15.113,-12.731),
  edge(2.954,6.21,-1.69,.887),edge(5.275,6.251,3.13,5.933),
  edge(1.621,2.634,4.02,9.65),edge(2.185,8.14,11.537,14.174),
  edge(5.793,10.861,8.61,12.64),edge(-11.76,-9.019,-1.857,9.65),
  edge(-5.127,-2.303,8.813,10.774),edge(-3.919,-2.164,10.27,12.697),
  edge(-3.837,-1.71,13.24,16.86),edge(-8.87,-6.329,6.384,8.706),
  edge(8.816,11.64,-17.32,-15.38))
 return bank*clamp(.816+.22*sin(x*3.96+z*1.352)+.15*cos(z*3.512-x*1.427))
}

// ---- the eastern shore. Water level matches the river that feeds it.
export const SEA=-.76
export const shore=z=>170+9*sin(z*.045)+4*sin(z*.13+1)
export const coast=x=>smooth(96,126,x)
export const headland=z=>smooth(-35,-54,z)
export const eastRoad=x=>{
 const wander=-9+5.4*sin((x-20)*.045),leave=smooth(14,34,x),arrive=smooth(104,127,x)
 return (-17.7+(wander+17.7)*leave)*(1-arrive)+4*arrive
}
export const roadHeight=x=>.1+smooth(16,40,x)*(1.25+1.1*sin(x*.071))*(1-smooth(100,124,x))+1.05*smooth(100,124,x)
const inside=(q,a,b,e)=>smooth(a,a+e,q)*(1-smooth(b-e,b,q))
export const portGround=(x,z)=>inside(x,121,175,6)*inside(z,-15.5,35,5)
export const onEastRoad=(x,z)=>x>11&&x<130?abs(z-eastRoad(x)):99
// Places without grass, trees or undergrowth: sand, streets and yards.
export const bare=(x,z)=>x>104&&(shore(z)-x<14+3*sin(z*.31)&&headland(z)<.4||shore(z)-x<3||portGround(x,z)>.42)
export const bridges=[0,84,150]
const pier=(z,half,length,y=.62)=>({x0:shore(z)-9.5,x1:shore(z)-9.5+length,z0:z-half,z1:z+half,y})
export const docks=[pier(4,1.45,31),pier(17.5,1.15,23)]
docks.push({x0:docks[0].x1-3.2,x1:docks[0].x1,z0:-3.4,z1:11.4,y:.62})
export const dockAt=(x,z)=>{
 if(x>75.9&&x<82.7&&z>-56.9&&z<-55.1)return 2.95
 if(x<150)return null
 for(const d of docks)if(x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1)return d.y
 return null
}
export const brazier=v(151.2,.92,.55)
export const lighthouse={x:158,z:-58}
export const saltmere=[
 {id:'quay',x:138,z:10.4,angle:PI,type:'quay',title:'The Drowned Bell'},
 {id:'salt1',x:131,z:-2.4,angle:0,type:'sea0',title:'Net-mender’s house'},
 {id:'salt2',x:138.6,z:-2.7,angle:0,type:'sea1',title:'Fisher’s house'},
 {id:'salt3',x:146.2,z:-2.5,angle:0,type:'sea2',title:'Harbour office'},
 {id:'salt4',x:146.6,z:10.6,angle:PI,type:'sea1',title:'Smokehouse'},
 {id:'salt5',x:130.4,z:10.8,angle:PI,type:'sea2',title:'Sailmaker’s house'},
 {id:'light',x:158,z:-58,angle:0,type:'lamp',title:'The Gull Light'}
]
settlements[0]=[...villageBuildings,...saltmere,...homes]

// Where feet, walls or tide keep plants away. Yards and dunes stay green.
export const trodden=(x,z)=>{
 if(x<104)return onPlot(x,z)||abs(x-JUDGE.x-.6)<4.6&&abs(z-JUDGE.z)<4.4
 const c=shore(z)-x
 if(c<(headland(z)>.4?2.5:7.5+2.2*sin(z*.37)))return true
 if(x>125&&x<164&&abs(z-4)<2.75||x>149&&x<163.5&&z>-3.6&&z<9.4||abs(x-150)<1.7&&z<-2&&z>-19)return true
 return saltmere.some(b=>abs(x-b.x)<(b.type==='quay'?3.9:2.95)&&abs(z-b.z)<2.75)
}
