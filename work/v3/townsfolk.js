// The people of the castle and of Goldleaf Lane: who they are, how they look,
// where they work and sleep, and what they have to say. Plain data, no imports.
const PI=Math.PI,half=PI/2
// id, name, role, x, z, yaw, zone, town
export const newcomers=[
 ['merlec','Merlec','mage',9.4,-90,PI,0],
 ['quillon','Quillon','conjurer',-1.4,-98.2,PI,0],
 ['fennel','Fennel','messenger',-.6,-91.6,PI,0],
 ['garth','Garth','worker',-8,-73.4,0,0],
 ['ilse','Ilse','maid',-8.4,-91.2,0,0],
 ['dob','Dob','bondsman',9,-73,0,0],
 ['mira','Mira','bondswoman',-6.4,-90.6,0,0],
 ['ingram','Ingram','soldier',.2,-74.6,0,0],
 ['rurik','Rurik','soldier',-2.8,-76.4,0,0],
 ['alden','Alden','soldier',2.8,-76.4,0,0],
 ['brandt','Brandt','soldier',5.4,-74.6,-half,0],
 ['cedric','Cedric','soldier',5.4,-72,-half,0],
 ['brannoc','Brannoc','blacksmith',-86,11.4,-half,0,'lane'],
 ['colm','Colm','apprentice',-84.6,17.6,0,0,'lane'],
 ['hollis','Hollis','butcher',-85,21.4,half,0,'lane'],
 ['berta','Berta','butcherwife',-85.4,27.6,half,0,'lane'],
 ['lisbet','Lisbet','tailor',-84.8,36,half,0,'lane'],
 ['osgood','Osgood','grocer',-79.2,17,-half,0,'lane'],
 ['aldous','Aldous','priest',-83.2,41.4,PI,0,'lane'],
 ['jonas','Jonas','pauper',-79.6,26.6,-half,0,'lane']
]
export const newBeds={merlec:'royal',quillon:'royal',fennel:'royal',garth:'royal',ilse:'royal',dob:'royal',mira:'royal',ingram:'royal',rurik:'royal',alden:'royal',brandt:'royal',cedric:'royal',brannoc:'smithy',colm:'gold4',hollis:'gold1',berta:'gold1',lisbet:'gold2',osgood:'gold3',aldous:'chapel',jonas:'gold5'}
export const newLooks={
 mage:{skin:0xd9a684,hair:0xe4e0e6,eyes:0x7fb8ff,tunic:0x24346e,vest:0x1a2450,trouser:0x1f2c60,beard:'long',build:.96,seed:703,style:'long',age:1,hood:0x2c4088,nose:1.14,fine:1},
 conjurer:{skin:0xc98a64,hair:0x2a1a20,eyes:0x5fae7a,tunic:0xd8a02c,vest:0x7a2468,trouser:0x2f6a6a,beard:'short',build:.94,seed:709,style:'swept',locks:'parted',fine:1},
 messenger:{skin:0xe6ae8a,hair:0xb06a34,eyes:0x5f86a0,tunic:0x7a2028,vest:0xc89a3c,trouser:0x4a3a34,build:.92,seed:719,style:'tied',freckles:1},
 worker:{skin:0xb87c56,hair:0x4a3020,eyes:0x5a4a2c,tunic:0x9a8a6a,vest:0x5a4632,trouser:0x4a463e,beard:'full',build:1.14,seed:727,style:'short',rolled:1,jaw:1.06},
 maid:{skin:0xf0bc9a,hair:0x8a5a34,eyes:0x5a8a70,tunic:0x5a6a8a,vest:0x3c4866,trouser:0x44506e,female:1,build:.85,seed:733,style:'bun',apron:0xf0e8d6},
 bondsman:{skin:0x7a5238,hair:0x1c1512,eyes:0x3a281a,tunic:0x8a7a5e,vest:0x6a5a44,trouser:0x574c3c,build:1.02,seed:739,style:'short',stubble:1,rolled:1},
 bondswoman:{skin:0xc08a66,hair:0x3a2620,eyes:0x4a6a5a,tunic:0x9a8a6c,vest:0x74644c,trouser:0x6a5c48,female:1,build:.84,seed:743,style:'loose',rolled:1},
 blacksmith:{skin:0xb8744e,hair:0x2a1c18,eyes:0x4a5a6a,tunic:0x6a4a34,vest:0x3a2620,trouser:0x35302e,beard:'full',build:1.18,seed:751,style:'tied',jaw:1.1,rolled:1,apron:0x5a3a26},
 apprentice:{skin:0xefb890,hair:0xd0843c,eyes:0x5a8a9a,tunic:0xa89a78,vest:0x5a4030,trouser:0x4a4440,build:.94,seed:757,style:'curly',freckles:1,rolled:1,apron:0x6a4a30},
 butcher:{skin:0xe8a07e,hair:0x6a3a24,eyes:0x5a6a7a,tunic:0xd8ccb4,vest:0x7a3028,trouser:0x4a4048,beard:'short',build:1.17,seed:761,style:'buzz',locks:'buzz',jaw:1.1,rolled:1,apron:0xd8c4b4},
 butcherwife:{skin:0xefb898,hair:0xc89a5a,eyes:0x5a7aa0,tunic:0x8a3a3a,vest:0x5a2a2c,trouser:0x5f3034,female:1,build:.92,seed:769,style:'braid',apron:0xe8dcc8,rolled:1},
 tailor:{skin:0x8a5a40,hair:0x1f1614,eyes:0x4a3626,tunic:0x3a7a74,vest:0xb88a3c,trouser:0x2c5c5a,female:1,build:.86,seed:773,style:'bun',fine:1},
 grocer:{skin:0xdba27e,hair:0xa8a098,eyes:0x5a7a50,tunic:0x5a7a3c,vest:0x8a6a34,trouser:0x4a4434,beard:'full',build:1.12,seed:787,style:'short',age:1,apron:0xdcd0a8},
 priest:{skin:0xe2b090,hair:0xc4bcb0,eyes:0x6a7a90,tunic:0xe4dcc8,vest:0xb8a070,trouser:0xd8ceb4,build:.97,seed:797,style:'fringe',age:1,hood:0xc9b98e},
 pauper:{skin:0xb98a68,hair:0x6a5a48,eyes:0x5a6a70,tunic:0x7a6e58,vest:0x5a4e3e,trouser:0x4e463a,beard:'short',build:.9,seed:809,style:'long',stubble:1}
}
export const newTitles={mage:'Court mage',conjurer:'The king’s conjurer',messenger:'Royal messenger',worker:'Castle worker',maid:'Maid of the castle',bondsman:'Bound to the crown for debt',bondswoman:'Bound to the crown for debt',blacksmith:'Smith of Goldleaf Lane',apprentice:'Smith’s apprentice',butcher:'Butcher',butcherwife:'Keeps the butcher’s table',tailor:'Tailor',grocer:'Grocer',priest:'Keeper of the chapel',pauper:'Day labourer'}
// Rounds: x, z, facing, what the body does, what it is called, seconds, name of the place.
export const newPosts={
 merlec:[[9.4,-90,PI,'scry','Looking into the glass sphere',34,'the library'],[9.4,-88.9,0,'read','Searching for a spell',18,'the shelves'],[-5.6,-74.4,half,'practise','Practising in the yard',20,'the yard'],[-1.6,-99.4,PI,'idle','Advising the king',14,'the throne']],
 quillon:[[-1.4,-98.2,PI,'juggle','Juggling before the throne',36,'the throne'],[1.6,-90.6,0,'lute','Playing a slow tune',34,'the hall'],[-1.8,-73.2,0,'juggle','Entertaining the watch',24,'the gate']],
 fennel:[[-.6,-91.6,PI,'idle','Waiting for a letter',9,'the throne'],[1.7,-77,0,'read','Reading the address',5,'the gate'],[-1.6,9.6,half,'read','Crying the king’s news',12,'Bellwick'],[-82.6,20.4,half,'read','Crying the king’s news',12,'Goldleaf Lane']],
 garth:[[-8,-73.4,0,'split','Splitting firewood for the kitchen',28,'the yard'],[-7.2,-90.2,0,'shoulder','Carrying firewood to the kitchen',3],[-10,-76.6,half,'plane','Planing a new door',24,'the yard']],
 ilse:[[-8.4,-91.2,0,'pails','Carrying water',3],[-7.2,-96.4,half,'sweep','Sweeping the dining hall',18,'the dining hall'],[2.4,-89.6,PI,'sweep','Sweeping the great hall',20,'the great hall'],[7.6,-101.4,half,'scrub','Washing the king’s linen',18,'the king’s chamber']],
 dob:[[9,-73,0,'shoulder','Hauling sacks from the road',3],[-7.8,-90.8,PI,'shoulder','Hauling sacks to the kitchen',3],[9.6,-76.8,PI,'delve','Digging a drain',26,'the yard'],[11.2,-73.6,-half,'idle','Resting his back',8,'the wall']],
 mira:[[-6.4,-90.6,0,'scrub','Scrubbing pots',26,'the kitchen'],[1.6,-86.6,PI,'sweep','Sweeping the gate',16,'the gate'],[7.4,-75,0,'pails','Fetching water',3],[-7.4,-97.8,-half,'wipe','Wiping down the tables',14,'the dining hall']],
 ingram:[[.2,-73.4,.6,'idle','Watching the drill',22,'the yard'],[0,-84.4,0,'idle','Inspecting the gate',12,'the gate'],[-2,-66,0,'idle','Looking down the road',16,'the bridge head']],
 rurik:[[-2.8,-76.4,0,'sentry','Guarding the gate',60,'the gate'],[-11,-71.6,-half,'sentry','Watching the west road',34,'the wall']],
 alden:[[2.8,-76.4,0,'sentry','Guarding the gate',52,'the gate'],[12.4,-71.4,half,'sentry','Watching the waterfall',34,'the wall']],
 brandt:[[5.4,-74.6,-half,'drill','Drilling with the spear',40,'the yard'],[4.6,-71,0,'idle','Catching his breath',10,'the yard']],
 cedric:[[5.4,-72,-half,'drill','Drilling with the spear',44,'the yard'],[-1.2,-92.6,PI,'sentry','Guarding the king',34,'the great hall']],
 brannoc:[[-86,11.4,-half,'smith','Forging a sword',40,'the anvil'],[-85.6,8.6,PI,'smith','Beating out a ploughshare',30,'the yard'],[-84.4,10,half,'idle','Wiping the sweat off',9,'the lane']],
 colm:[[-84.6,17.6,0,'split','Splitting wood for the forge',24,'the yard'],[-85.4,16.6,0,'pails','Fetching water for the forge',3],[-84.6,8,half,'sweep','Sweeping up the scale',14,'the yard']],
 hollis:[[-85,21.4,half,'cleave','Cutting meat',44,'his table'],[-84.8,24.4,half,'idle','Waiting for customers',12,'his door']],
 berta:[[-85.4,27.6,half,'scrub','Washing aprons',20,'the yard'],[-84.4,25.8,half,'sweep','Sweeping the step',12,'the step'],[-83,26.4,half,'gather','Going for herbs',4]],
 lisbet:[[-84.8,36,half,'sew','Sewing a coat',40,'her door'],[-84.6,31.2,half,'read','Counting yards of cloth',12,'her door']],
 osgood:[[-79.2,17,-half,'idle','Selling fruit and flour',30,'his stall'],[-78.8,14.4,-half,'write','Adding up the day',18,'his desk'],[-80.2,9.4,PI,'shoulder','Bringing in flour',3]],
 aldous:[[-83.2,41.4,PI,'idle','Greeting whoever comes by',16,'the chapel'],[-84.8,39.6,0,'read','Reading the old prayers',18,'the chapel'],[-81.4,40.6,.4,'sweep','Sweeping leaves from the steps',18,'the chapel']],
 jonas:[[-79.6,26.6,-half,'split','Splitting wood for others',26,'the lane'],[-80.2,36.6,0,'shoulder','Carrying sacks for a copper',3],[-78.8,29.4,-half,'whittle','Carving toys to sell',22,'his step'],[-79.8,24.2,half,'idle','Looking for work',10,'the lane']]
}
// How fast somebody goes about it, and what they carry on the way.
export const paces={messenger:2.7},onTheWay={messenger:'errand'}
export const voices={
 merlec:['“The sphere shows what was, what is, and very often my own nose.”','“Fire, frost, light. All of it is only asking politely, and meaning it.”'],
 quillon:['“Five balls is art. Six is pride. Seven is how I lost my last position.”','“The king laughs with one side of his mouth. I live for the other side.”'],
 fennel:['“Bellwick by noon, the lane by dusk, and nobody ever writes good news.”','“Out of my way, friend. This one has the red seal.”'],
 garth:['“A castle eats wood like a dragon. I should know, I feed it.”'],
 ilse:['“Mind the floor. No, the other floor. Oh, never mind.”'],
 dob:['“I owed the crown nine silver. Four years I have carried stones for it. I still owe nine.”','“They do not lock us in. Where would we go, with the seal on our names?”'],
 mira:['“My father’s debt. I was seven when he signed. Do you know how many pots a castle has?”'],
 ingram:['“A soldier who drills is a soldier who comes home. Again, you two! Knees!”'],
 rurik:['“State your business. Ah, it is you. Go on, then.”'],alden:['“Nothing gets through this gate but weather and messengers.”'],
 brandt:['“Step, thrust, back. My dreams go step, thrust, back.”'],cedric:['“Ingram says my elbow is a disgrace to the crown.”'],
 brannoc:['“Hot iron waits for nobody. Talk while I hit.”','“I make them sharp. What you do with them is between you and the watch.”'],
 colm:['“Brannoc says one more year of sweeping and I may hold the hammer. He said that last year.”'],
 hollis:['“If it had legs this morning, I can make it supper by night.”'],
 berta:['“He cuts, I count. That is why we still have a roof.”'],
 lisbet:['“Turn round. Hm. Who dressed you, a scarecrow?”'],
 osgood:['“Apples from the farm, flour from the mill, gossip from the well. The last is free.”'],
 aldous:['“People come to ask for the dead. I tell them to look after the living while they are at it.”'],
 jonas:['“Any work? I can carry, chop, dig. The roof leaks and the children eat like wolves. Well. I have no children. But the roof does leak.”']
}
