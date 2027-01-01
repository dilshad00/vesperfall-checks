// Place 5 was Bloom. Its work is done by Matter, on its Nature side.
// Inventory order matches the desktop number row and the touch panel.
export const armory=['Sword','Axe','Ember','Mend','Gale','Bloom','Grasp','Storm','Frost','Blast','Mortis','Raise','Shovel','Bow','Matter','Lasso','Pickaxe','Hoe','Sunfall','Pale hand','Ascendant']
export const GRASP=6,STORM=7,BLAST=9,CURSE=10,RAISE=11
export const SPADE=12,BOW=13,MATTER=14,LASSO=15,PICK=16,HOE=17,SUN=18,ASCEND=20
// Tools for two hands that need no focus and never wear out.
export const isTool=i=>i===SPADE||i===PICK||i===HOE
export const focusCost=[0,0,21,21,28,35,6,26,22,34,62,46,0,0,18,0,0,0,70,7,0]
export const spellModel=[null,null,'cinder','lumen','spiral','seedling','grasp','lumen','ice','cinder','seedling','lumen',null,null,'spiral',null,null,null,'cinder','lumen',null]
export const sparkModel=[null,null,'hit','ice','air','seed','air','ice','ice','hit','seed','ice',null,null,'air',null,null,null,'hit','ice',null]
export const learned=(s,i)=>i>=0&&i<armory.length&&i!==5&&(i<2||isTool(i)||i===LASSO||i===BOW&&!s.bowless||s.cheats?.spells||s.magic&&(i!==8||s.frost))
// Lessons and the end of the school's story change what a spell costs.
const steps=['new','fire','hands','frost','shards','ritual','duel','choice','done']
export const past=(s,step)=>steps.indexOf(s.school?.step||'new')>steps.indexOf(step)
// The three ways of raising the dead cost more the more they give back.
export const costOf=(s,i)=>Math.round((i===RAISE?[46,30,84][s.raise||0]:focusCost[i]||0)*(i===6&&past(s,'hands')?.5:1)*(s.school?.end==='freed'?.75:1))
export const strength=(s,k)=>(k==='fire'&&past(s,'fire')?1.3:1)*(s.school?.end==='bound'?1.25:1)*(1+.03*Math.min(30,s.slain||0))*(1+.25*(s.burning||0)**.6)*((s.bloodUntil||0)>(s.day||0)*24+(s.clock??9.5)?1.35:1)
