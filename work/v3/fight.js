import {v,at,clamp,smooth,sin,cos,Quaternion,Matrix4,PI} from './core'
// How a trained fighter moves. Every blow is one movement of the whole body, written down as a
// few moments: where the hips are, how pelvis, chest and head are turned, where both feet stand,
// where the hands are and which way the blade points. Between them everything runs on smooth
// curves that never overshoot. The same curves drive the picture, the step forward and the path of
// the steel through the air (blade.js), so a blow lands where and when one sees it land.
//   space: the body looks along +z, its right hand is at -x. Angles: yaw (left +), pitch (down +), roll
//   t: share of the length.  go: metres the body has travelled by then.  spin: turns of the whole body
const P=PI
const K=(t,o)=>({t,...o})
const READY={hip:[0,.87,0],pel:[-.32,.02,0],chest:[-.38,.1,0],head:[-.05,.06],R:[-.17,.11,-.24,-.55,.12],L:[.15,.11,.2,.08,0],hand:[-.27,1.04,.3],blade:[.1,.78,.6],off:[.3,1.08,.26],go:0,spin:0}
const fill=l=>{let p=READY;return l.map(k=>p={...p,...k})}
export const STANCE=fill([K(0,{}),K(1,{})])
// two: the left hand holds the hilt as well.
export const acts={
 slash:{len:.74,hit:[.3,.52],go:.95,keys:fill([
  K(0,{hand:[-.36,1.12,.18],blade:[-.2,.8,.35]}),
  K(.24,{hip:[-.05,.79,-.1],pel:[-.8,.05,0],chest:[-1.2,.14,.06],head:[-.05,.1],R:[-.21,.11,-.32,-.8,.05],L:[.13,.15,.16,.05,-.1],hand:[-.5,1.24,-.24],blade:[-.62,.34,-.72],off:[.06,1.24,.4],go:.12}),
  K(.4,{hip:[.02,.7,.2],pel:[.1,.08,0],chest:[.2,.3,-.1],head:[.02,.16],R:[-.23,.15,-.46,-.6,.5],L:[.17,.11,.56,.12,0],hand:[-.12,1.1,.66],blade:[-.06,.03,1],off:[.44,1.12,-.02],go:.8}),
  K(.55,{hip:[.06,.68,.25],pel:[.6,.1,.03],chest:[1.1,.34,-.1],head:[.12,.16],R:[-.22,.17,-.44,-.3,.65],hand:[.46,.98,.38],blade:[.93,-.16,-.3],off:[.5,1.02,-.3],go:.95}),
  K(.76,{hip:[.05,.72,.22],pel:[.55,.06,0],chest:[.95,.24,-.04],hand:[.42,1.02,.32],blade:[.86,.1,-.44],off:[.42,1.02,-.12]}),
  K(1,{...READY,go:.95})])},
 back:{len:.68,hit:[.28,.52],go:.85,keys:fill([
  K(0,{hand:[.3,1.16,.26],blade:[.8,.35,-.3],chest:[.5,.12,0]}),
  K(.22,{hip:[.04,.77,0],pel:[.7,.06,0],chest:[1.15,.16,-.06],head:[.1,.1],L:[.18,.11,.06,.5,0],R:[-.12,.17,.06,-.1,.1],hand:[.42,1.3,.06],blade:[.72,.5,-.5],off:[.26,1.08,.42],go:.15}),
  K(.38,{hip:[-.03,.7,.18],pel:[-.05,.1,0],chest:[-.1,.28,.1],head:[0,.14],L:[.2,.15,-.42,.55,.5],R:[-.17,.11,.54,-.12,0],hand:[-.16,1.16,.66],blade:[.05,.02,1],off:[.36,1.1,.1],go:.7}),
  K(.54,{hip:[-.07,.69,.22],pel:[-.6,.1,0],chest:[-1.05,.28,.1],head:[-.1,.14],L:[.2,.17,-.42,.35,.65],hand:[-.62,1.04,.12],blade:[-.9,-.1,-.42],off:[.2,1.14,.36],go:.85}),
  K(.76,{hip:[-.05,.74,.18],pel:[-.5,.06,0],chest:[-.85,.2,.05],hand:[-.52,1.06,.12],blade:[-.8,.2,-.5]}),
  K(1,{...READY,go:.85})])},
 // Once round on the front foot, the blade comes up out of the turn.
 rise:{len:.92,hit:[.42,.66],go:1.05,keys:fill([
  K(0,{hand:[-.5,1.0,.1],blade:[-.85,-.1,-.4],chest:[-.7,.16,0]}),
  K(.2,{hip:[-.02,.74,.04],pel:[-.5,.12,0],chest:[-.9,.24,.08],head:[-.5,.1],hand:[-.58,.92,-.06],blade:[-.8,-.35,-.45],off:[.16,1.16,.36],R:[-.18,.11,.2,-.7,0],L:[.18,.16,-.2,.2,.4],go:.12,spin:-.5}),
  K(.4,{hip:[0,.68,.08],pel:[-.35,.14,0],chest:[-.75,.28,.1],head:[-.7,.1],hand:[-.6,.86,.2],blade:[-.75,-.42,.45],off:[.42,1.1,.05],R:[-.16,.11,.1,-.2,0],L:[.2,.2,.14,.3,.2],go:.5,spin:-3.6}),
  K(.54,{hip:[0,.76,.18],pel:[-.1,.02,0],chest:[-.1,.06,.12],head:[0,.02],hand:[-.14,1.2,.68],blade:[.0,.12,1],off:[.42,1.14,-.05],R:[-.2,.15,-.4,-.5,.45],L:[.17,.11,.5,.1,0],go:.9,spin:-5.85}),
  K(.67,{hip:[0,.84,.2],pel:[-.4,-.04,0],chest:[-.75,-.14,.12],head:[-.05,-.12],hand:[-.42,1.72,.26],blade:[-.55,.78,.0],off:[.34,1.02,.12],go:1.05,spin:-2*P}),
  K(.82,{hip:[0,.86,.14],pel:[-.4,0,0],chest:[-.6,-.02,.04],head:[-.05,0],hand:[-.4,1.6,.2],blade:[-.4,.9,-.1]}),
  K(1,{...READY,go:1.05,spin:-2*P})])},
 // Both hands, over the head, and down with the whole weight.
 over:{len:1.02,hit:[.4,.58],go:1.25,two:[.1,.9],heavy:1,keys:fill([
  K(0,{hand:[-.3,1.2,.26],blade:[-.1,.95,.1]}),
  K(.3,{hip:[0,.9,-.1],pel:[-.25,-.08,0],chest:[-.3,-.34,0],head:[0,-.1],R:[-.18,.11,-.26,-.5,0],L:[.14,.26,.2,.05,-.3],hand:[-.1,1.88,-.08],blade:[.02,.3,-.95],off:[.1,1.8,0],go:.25}),
  K(.42,{hip:[0,.82,.12],pel:[-.1,.1,0],chest:[-.05,.12,0],head:[0,.1],L:[.17,.16,.62,.05,-.2],R:[-.2,.15,-.34,-.5,.4],hand:[-.07,1.72,.46],blade:[0,.74,.68],go:.9}),
  K(.52,{hip:[0,.6,.3],pel:[.02,.26,0],chest:[.04,.8,0],head:[0,.5],L:[.19,.11,.66,.08,0],R:[-.2,.18,-.44,-.5,.75],hand:[-.05,.88,.72],blade:[0,-.42,.9],go:1.25}),
  K(.74,{hip:[0,.58,.3],chest:[.05,.86,0],head:[0,.42],hand:[-.05,.8,.7],blade:[.02,-.46,.88]}),
  K(1,{...READY,go:1.25})])},
 // Out of a run: low, long, the point first.
 thrust:{len:.8,hit:[.24,.56],go:2.5,keys:fill([
  K(0,{hand:[-.36,1.1,.05],blade:[-.05,.1,1]}),
  K(.2,{hip:[-.04,.78,-.02],pel:[-.8,.12,0],chest:[-1.1,.2,0],head:[0,.1],hand:[-.42,1.12,-.3],blade:[.02,.03,1],off:[.12,1.22,.52],R:[-.18,.13,-.36,-.7,.3],L:[.13,.2,.3,.05,-.2],go:.5}),
  K(.38,{hip:[0,.6,.34],pel:[.1,.16,0],chest:[.55,.42,0],head:[0,.14],hand:[-.06,1.12,.84],blade:[.02,-.03,1],off:[.4,1.0,-.42],R:[-.2,.18,-.5,-.5,.8],L:[.16,.11,.74,.05,0],go:1.9}),
  K(.62,{hip:[0,.6,.34],hand:[-.06,1.1,.82],go:2.5}),
  K(1,{...READY,go:2.5})])},
 // The end of a fight: the point goes in, a foot sends the other off the blade.
 finish:{len:1.35,hit:[.2,.36],go:.75,heavy:1,keys:fill([
  K(0,{hand:[-.36,1.1,.05],blade:[-.05,.1,1]}),
  K(.17,{hip:[-.04,.78,-.05],pel:[-.8,.1,0],chest:[-1.1,.14,0],head:[0,.08],hand:[-.42,1.16,-.3],blade:[.04,.06,1],off:[.2,1.3,.55],L:[.13,.18,.26,.05,-.2],go:.1}),
  K(.28,{hip:[0,.66,.28],pel:[.1,.12,0],chest:[.45,.3,0],hand:[-.06,1.14,.78],blade:[.02,.02,1],off:[.16,1.35,.6],R:[-.2,.16,-.44,-.5,.6],L:[.16,.11,.6,.05,0],go:.75}),
  K(.5,{hip:[0,.7,.24],hand:[-.06,1.16,.74],chest:[.4,.26,.05],blade:[.02,.05,1]}),
  K(.6,{hip:[.05,.86,.1],pel:[-.1,-.12,.05],chest:[.1,-.12,.05],R:[-.08,.62,.3,0,-.5],L:[.12,.11,.22,.2,0],hand:[-.2,1.18,.5],off:[.42,1.1,.1]}),
  K(.67,{hip:[.05,.88,.18],pel:[-.1,-.2,.05],chest:[.0,-.3,.05],R:[-.06,.86,.86,0,-.9],hand:[-.34,1.2,.22],blade:[-.1,.4,.9]}),
  K(.8,{hip:[0,.86,.1],pel:[-.2,0,0],chest:[-.3,.06,0],R:[-.16,.2,.2,-.2,0],hand:[-.4,1.02,.2],blade:[-.3,.2,.9]}),
  K(1,{...READY,go:.75})])},
 // Side on, the sword back at the shoulder, the free arm to where it shall fly.
 aim:{len:1.6,hold:1,keys:fill([
  K(0,{hip:[-.03,.84,-.04],pel:[-.95,.02,0],chest:[-1.3,.06,.05],head:[0,.02],R:[-.2,.11,-.34,-1.2,0],L:[.1,.11,.26,.05,0],hand:[-.36,1.52,-.34],blade:[-.5,.16,-.85],off:[.1,1.44,.6]}),
  K(.5,{hip:[-.03,.835,-.04],hand:[-.36,1.535,-.35],off:[.1,1.45,.6]}),
  K(1,{hip:[-.03,.84,-.04],hand:[-.36,1.52,-.34],off:[.1,1.44,.6]})])},
 // Up over the head, a long stride, and the whole body goes after it.
 hurl:{len:1.12,go:1.15,let:.36,keys:fill([
  K(0,{hip:[-.03,.84,-.04],pel:[-.95,.02,0],chest:[-1.3,.06,.05],head:[0,.02],R:[-.2,.11,-.34,-1.2,0],L:[.1,.11,.26,.05,0],hand:[-.36,1.52,-.34],blade:[-.5,.16,-.85],off:[.1,1.44,.6]}),
  K(.2,{hip:[-.04,.88,-.12],pel:[-.8,-.06,0],chest:[-1.1,-.22,.1],L:[.12,.3,.3,.05,-.3],hand:[-.3,1.88,-.34],blade:[-.1,.2,-1],off:[.18,1.6,.52],go:.15}),
  K(.36,{hip:[.02,.74,.22],pel:[-.05,.14,0],chest:[.15,.3,-.05],head:[0,.1],L:[.17,.11,.64,.08,0],R:[-.2,.17,-.42,-.6,.6],hand:[-.14,1.68,.62],blade:[0,.55,.83],off:[.4,1.2,.02],go:.8}),
  K(.5,{hip:[.04,.56,.36],pel:[.35,.4,0],chest:[.75,1.12,-.05],head:[0,.72],R:[-.16,.24,-.56,-.3,1],hand:[.22,.62,.62],blade:[.5,-.6,.3],off:[.5,1.0,-.34],go:1.15}),
  K(.74,{hip:[.04,.58,.34],chest:[.7,1.02,-.05],head:[0,.6],hand:[.2,.66,.56]}),
  K(1,{...READY,go:1.15,hand:[-.3,.92,.12]})])},
 // Come back: the hand that threw it is held out for it, open.
 call:{len:1.4,hold:1,reach:1,keys:fill([
  K(0,{hip:[0,.87,.03],pel:[.15,.02,0],chest:[.34,.06,0],head:[-.03,.02],hand:[-.17,1.36,.64],off:[.34,1.0,.06],R:[-.16,.11,-.24,-.5,.1],L:[.15,.11,.24,.12,0]}),
  K(.5,{hip:[0,.865,.03],hand:[-.17,1.375,.65]}),K(1,{hip:[0,.87,.03],hand:[-.17,1.36,.64]})])},
 // It strikes the palm like a blow: the arm is thrown back, the shoulder after it, and the whole body
 // slides backward on braced feet until the weight is spent.
 grab:{len:1.0,let:.3,go:-1.05,keys:fill([
  K(0,{hip:[0,.86,.03],pel:[.1,.02,0],chest:[.25,.06,0],head:[-.03,.02],hand:[-.19,1.36,.58],blade:[-.1,.95,.25],off:[.34,1.04,.12]}),
  K(.07,{hip:[-.01,.84,-.08],pel:[-.25,-.06,.02],chest:[-.6,-.2,.1],head:[.05,.08],hand:[-.42,1.36,.06],blade:[-.35,.86,-.3],off:[.46,1.24,.3],R:[-.19,.13,-.3,-.8,.2],L:[.16,.17,.24,.08,-.25],go:-.2}),
  K(.2,{hip:[-.02,.74,-.14],pel:[-.5,.02,.03],chest:[-1.0,-.1,.12],head:[.08,.12],hand:[-.56,1.24,-.2],blade:[-.6,.7,-.45],off:[.5,1.16,.26],R:[-.23,.11,-.5,-.95,.05],L:[.17,.12,.3,.06,-.2],go:-.68}),
  K(.4,{hip:[-.01,.7,-.08],pel:[-.45,.14,0],chest:[-.8,.3,.04],head:[.02,.1],hand:[-.52,1.02,-.02],blade:[-.7,.35,-.3],off:[.42,1.04,.24],R:[-.23,.11,-.5,-.95,.05],L:[.17,.11,.34,.06,0],go:-.98}),
  K(.66,{hip:[0,.78,0],pel:[-.36,.08,0],chest:[-.5,.18,0],hand:[-.4,.99,.18],blade:[-.3,.55,.6],off:[.34,1.04,.24],go:-1.05}),
  K(1,{...READY,go:-1.05})])},
 // The pale hand: right, left, both.
 palmR:{len:.5,let:.4,go:.5,open:1,keys:fill([
  K(0,{hand:[-.36,1.1,.1],off:[.3,1.12,.3]}),
  K(.22,{hip:[-.04,.8,-.06],pel:[-.7,.04,0],chest:[-1.05,.08,.05],head:[0,.05],hand:[-.42,1.34,-.18],off:[.16,1.32,.46],R:[-.2,.11,-.3,-.7,0],L:[.14,.16,.24,.05,-.1],go:.08}),
  K(.42,{hip:[.02,.73,.2],pel:[.2,.08,0],chest:[.55,.2,-.06],head:[0,.08],hand:[-.06,1.4,.8],off:[.42,1.08,-.12],R:[-.21,.16,-.42,-.5,.55],L:[.16,.11,.52,.08,0],go:.45}),
  K(.66,{hip:[.02,.75,.18],hand:[-.08,1.36,.72],go:.5}),K(1,{...READY,go:.5})])},
 palmL:{len:.5,let:.4,go:.45,open:1,keys:fill([
  K(0,{hand:[-.1,1.28,.5],off:[.38,1.1,-.02],chest:[.4,.1,0]}),
  K(.22,{hip:[.04,.8,0],pel:[.6,.04,0],chest:[1.0,.08,-.05],head:[0,.05],hand:[-.14,1.3,.46],off:[.42,1.34,-.16],L:[.2,.11,-.02,.7,0],R:[-.14,.16,.16,-.05,-.1],go:.08}),
  K(.42,{hip:[-.02,.73,.2],pel:[-.2,.08,0],chest:[-.55,.2,.06],head:[0,.08],hand:[-.44,1.06,-.1],off:[.06,1.4,.8],L:[.21,.16,-.4,.5,.55],R:[-.16,.11,.52,-.08,0],go:.4}),
  K(.66,{hip:[-.02,.75,.18],off:[.08,1.36,.72],go:.45}),K(1,{...READY,go:.45})])},
 palms:{len:.72,let:.42,go:.7,open:1,heavy:1,keys:fill([
  K(0,{}),
  K(.24,{hip:[0,.72,-.12],pel:[0,.12,0],chest:[0,.26,0],head:[0,.05],hand:[-.42,.98,-.2],off:[.42,.98,-.2],R:[-.2,.11,-.26,-.4,0],L:[.18,.14,.2,.2,0],go:.05}),
  K(.42,{hip:[0,.74,.24],pel:[0,.04,0],chest:[0,.14,0],head:[0,.05],hand:[-.15,1.38,.78],off:[.15,1.38,.78],R:[-.21,.16,-.44,-.4,.6],L:[.18,.11,.54,.1,0],go:.6}),
  K(.7,{hip:[0,.76,.2],hand:[-.17,1.34,.7],off:[.17,1.34,.7],go:.7}),K(1,{...READY,go:.7})])},
 // The orb grows between the hands, low at the right hip.
 gather:{len:1.1,hold:1,open:1,keys:fill([
  K(0,{hip:[-.03,.8,-.06],pel:[-.9,.06,0],chest:[-1.15,.16,0],head:[-.1,.12],hand:[-.5,.9,-.04],off:[-.16,1.12,.24],R:[-.22,.11,-.32,-1.1,0],L:[.15,.11,.26,.05,0]}),
  K(.5,{hip:[-.03,.785,-.06],hand:[-.51,.89,-.05],off:[-.15,1.13,.25]}),
  K(1,{hip:[-.03,.8,-.06],hand:[-.5,.9,-.04],off:[-.16,1.12,.24]})])},
 loose:{len:.86,let:.26,go:.5,open:1,heavy:1,keys:fill([
  K(0,{hip:[-.03,.8,-.06],pel:[-.9,.06,0],chest:[-1.15,.16,0],head:[-.1,.12],hand:[-.5,.9,-.04],off:[-.16,1.12,.24],R:[-.22,.11,-.32,-1.1,0],L:[.15,.13,.26,.05,0]}),
  K(.1,{hip:[-.05,.78,-.12],chest:[-1.3,.14,0],hand:[-.52,.94,-.16],off:[-.2,1.12,.12]}),
  K(.28,{hip:[.02,.72,.24],pel:[.05,.1,0],chest:[.15,.22,0],head:[0,.08],hand:[-.12,1.34,.8],off:[.14,1.32,.76],R:[-.21,.17,-.46,-.6,.65],L:[.18,.11,.56,.08,0],go:.45}),
  K(.6,{hip:[.02,.75,.2],hand:[-.14,1.32,.74],off:[.16,1.3,.7],go:.5}),K(1,{...READY,go:.5})])}
,
 // ---- Ascendant (ascend.js). In the air the feet hang: one leg long, the other knee drawn up.
 skyhover:{len:3.4,hold:1,keys:fill([
  K(0,{hip:[0,.9,0],pel:[-.16,0,0],chest:[-.24,.0,.02],head:[.1,.06],R:[-.11,.03,-.17,-.2,.7],L:[.13,.4,.13,.12,.42],hand:[-.46,.98,.1],off:[.47,1.0,.08],blade:[0,.2,1]}),
  K(.25,{hip:[.01,.905,.01],chest:[-.2,-.03,0],R:[-.11,.01,-.2,-.2,.75],hand:[-.49,1.02,.06],off:[.49,1.03,.05]}),
  K(.5,{hip:[0,.9,.01],chest:[-.19,.05,-.02],L:[.13,.45,.17,.12,.35],hand:[-.47,1.03,.12],off:[.46,1.0,.13]}),
  K(.75,{hip:[-.01,.895,0],chest:[-.23,.03,.0],R:[-.11,.05,-.14,-.2,.65],hand:[-.45,.97,.14],off:[.47,.98,.1]}),
  K(1,{hip:[0,.9,0],chest:[-.24,.0,.02],R:[-.11,.03,-.17,-.2,.7],L:[.13,.4,.13,.12,.42],hand:[-.46,.98,.1],off:[.47,1.0,.08]})])},
 skyfly:{len:2.2,hold:1,keys:fill([
  K(0,{hip:[0,.94,0],pel:[0,-.04,0],chest:[.05,-.24,0],head:[0,-.66],R:[-.09,.06,-.12,-.1,1.2],L:[.1,.2,-.2,.12,1.35],hand:[-.62,1.06,-.16],off:[.62,1.06,-.16],blade:[0,-1,0]}),
  K(.3,{chest:[0,-.2,.03],R:[-.09,.0,-.16,-.1,1.25],L:[.1,.16,-.24,.12,1.4],hand:[-.65,1.1,-.12],off:[.61,1.03,-.19]}),
  K(.65,{chest:[-.05,-.23,-.03],R:[-.09,.05,-.1,-.1,1.15],L:[.1,.24,-.17,.12,1.3],hand:[-.6,1.03,-.2],off:[.65,1.1,-.13]}),
  K(1,{chest:[.05,-.24,0],R:[-.09,.06,-.12,-.1,1.2],L:[.1,.2,-.2,.12,1.35],hand:[-.62,1.06,-.16],off:[.62,1.06,-.16]})])},
 // Full speed: one fist ahead, the other at the hip, the body one long bow.
 skyrace:{len:1.4,hold:1,keys:fill([
  K(0,{hip:[0,.95,0],pel:[.12,-.04,0],chest:[.3,-.2,-.06],head:[-.16,-.68],R:[-.07,.0,-.1,-.06,1.3],L:[.09,.17,-.12,.1,1.3],hand:[-.15,1.98,.06],off:[.3,.94,-.02],blade:[0,1,0]}),
  K(.5,{chest:[.25,-.16,-.03],R:[-.07,-.02,-.14,-.06,1.35],L:[.09,.2,-.16,.1,1.35],hand:[-.14,1.99,.03],off:[.31,.96,-.04]}),K(1,{chest:[.3,-.2,-.06],R:[-.07,.0,-.1,-.06,1.3],L:[.09,.17,-.12,.1,1.3],hand:[-.15,1.98,.06],off:[.3,.94,-.02]})])},
 // Straight up, both arms long at the sides. Headlong down, arms swept back.
 skyrise:{len:1.8,hold:1,keys:fill([
  K(0,{hip:[0,.95,0],pel:[0,-.05,0],chest:[0,-.16,0],head:[0,-.34],R:[-.07,.0,-.06,-.1,1.2],L:[.09,.12,-.02,.1,1.1],hand:[-.33,.84,-.1],off:[.33,.84,-.1]}),K(.5,{chest:[.04,-.13,.02],L:[.09,.16,.0,.1,1.05],hand:[-.35,.87,-.08],off:[.34,.85,-.12]}),K(1,{chest:[0,-.16,0],L:[.09,.12,-.02,.1,1.1],hand:[-.33,.84,-.1],off:[.33,.84,-.1]})])},
 skydive:{len:1.2,hold:1,keys:fill([
  K(0,{hip:[0,.94,0],pel:[0,-.02,0],chest:[0,-.1,0],head:[0,-.5],R:[-.08,.08,-.1,-.08,1.25],L:[.09,.02,-.16,.1,1.3],hand:[-.42,.92,-.42],off:[.42,.92,-.42]}),K(.5,{hand:[-.44,.96,-.45],off:[.43,.94,-.4],R:[-.08,.05,-.14,-.08,1.3]}),K(1,{hand:[-.42,.92,-.42],off:[.42,.92,-.42],R:[-.08,.08,-.1,-.08,1.25]})])},
 // Out of full speed he throws himself upright against the air.
 skybrake:{len:.6,hold:1,open:1,keys:fill([
  K(0,{hip:[0,.84,-.1],pel:[.1,-.16,0],chest:[.16,-.3,.03],head:[0,.14],R:[-.16,.2,.26,-.2,-.2],L:[.15,.42,.36,.14,-.1],hand:[-.5,1.34,.34],off:[.52,1.3,.34]}),K(.5,{hand:[-.52,1.38,.3],off:[.54,1.33,.31]}),K(1,{hand:[-.5,1.34,.34],off:[.52,1.3,.34]})])},
 skyleap:{len:.4,keys:fill([
  K(0,{hip:[0,.56,-.1],pel:[0,.3,0],chest:[0,.62,0],head:[0,-.4],R:[-.2,.11,-.1,-.3,.1],L:[.2,.11,.1,.3,0],hand:[-.46,.66,-.32],off:[.46,.66,-.32]}),
  K(.25,{hip:[0,.5,-.1],chest:[0,.72,0],hand:[-.48,.62,-.4],off:[.48,.62,-.4]}),
  K(.6,{hip:[0,.96,.04],pel:[0,-.06,0],chest:[0,-.16,0],head:[0,-.5],R:[-.1,.02,-.1,-.1,1],L:[.11,.12,.02,.1,.9],hand:[-.38,.86,-.14],off:[.38,.86,-.14]}),
  K(1,{hip:[0,.94,0],chest:[0,-.1,0],hand:[-.4,.9,-.06],off:[.4,.9,-.06]})])},
 // Fist first, the other arm along the body.
 skystrike:{len:1,hold:1,keys:fill([
  K(0,{hip:[0,.94,0],pel:[.1,-.04,0],chest:[.25,-.14,0],head:[0,-.6],R:[-.08,.02,-.08,-.08,1.2],L:[.1,.2,.0,.1,1],hand:[-.14,1.95,.14],off:[.36,.9,-.2],blade:[0,1,0]}),K(1,{})])},
 // Somebody in his arms: one arm under the knees, one behind the back, the head looks down at them now and then.
 skycarry:{len:5,hold:1,open:1,cup:'cradle',keys:fill([
  K(0,{hip:[0,.91,-.05],pel:[0,-.05,0],chest:[0,-.13,0],head:[.16,.12],R:[-.11,.07,-.1,-.15,.55],L:[.13,.24,.06,.12,.5],hand:[-.37,1.05,.42],off:[.27,1.15,.47]}),K(.3,{hip:[0,.915,-.05],chest:[.02,-.11,0],head:[.3,.3],L:[.13,.28,.08,.12,.45]}),K(.6,{hip:[0,.905,-.05],head:[-.1,.02],R:[-.11,.04,-.13,-.15,.6]}),K(1,{hip:[0,.91,-.05],chest:[0,-.13,0],head:[.16,.12],R:[-.11,.07,-.1,-.15,.55],L:[.13,.24,.06,.12,.5]})])},
 // Down on bent knees, both arms under, and up with the weight. Setting down is the same, backwards.
 skyscoop:{len:.85,open:1,cup:'cradle',keys:fill([
  K(0,{hip:[0,.84,-.02],pel:[0,.1,0],chest:[0,.3,0],head:[0,.2],R:[-.19,.11,-.16,-.3,.1],L:[.19,.11,.16,.25,0],hand:[-.4,.94,.36],off:[.38,1.06,.38]}),
  K(.4,{hip:[0,.56,-.16],pel:[0,.3,0],chest:[0,.62,0],head:[.1,-.1],R:[-.2,.16,-.28,-.35,.6],L:[.2,.11,.22,.25,0],hand:[-.34,.62,.44],off:[.3,.82,.46]}),
  K(.72,{hip:[0,.76,-.1],pel:[0,.06,0],chest:[0,.12,0],hand:[-.37,.9,.44],off:[.28,1.02,.48]}),K(1,{hip:[0,.91,-.05],pel:[0,-.05,0],chest:[0,-.13,0],head:[.16,.12],hand:[-.37,1.05,.42],off:[.27,1.15,.47],R:[-.13,.1,-.1,-.15,.3],L:[.14,.12,.1,.12,.1]})])},
 // The one who is held, told from where he sits: leaning back, knees over an arm, the lower legs hang and sway,
 // one arm round the other's neck, the other in the lap, the head against the shoulder.
 cradled:{len:4.2,hold:1,open:1,cup:'rest',keys:fill([
  K(0,{hip:[0,.6,0],pel:[0,-.5,0],chest:[-.1,-.62,.05],head:[-.55,.42],R:[-.1,.42,.54,-.1,.5],L:[.09,.38,.56,.1,.62],hand:[-.36,1.02,.05],off:[.05,.84,.16]}),
  K(.35,{chest:[-.08,-.6,.05],head:[-.42,.36],R:[-.1,.4,.57,-.1,.56],L:[.09,.4,.53,.1,.55],off:[.06,.85,.17]}),K(.7,{head:[-.6,.5],R:[-.1,.43,.52,-.1,.48],L:[.09,.37,.57,.1,.66]}),
  K(1,{chest:[-.1,-.62,.05],head:[-.55,.42],R:[-.1,.42,.54,-.1,.5],L:[.09,.38,.56,.1,.62],off:[.05,.84,.16]})])},
 // Shots from the palms, right and left in turn: a short, hard push, the other hand is already back.
 skyR:{len:.36,let:.3,open:1,keys:fill([
  K(0,{hip:[0,.9,-.02],pel:[-.4,.02,0],chest:[-.7,.06,.03],head:[.1,.06],R:[-.11,.06,-.12,-.2,.6],L:[.13,.44,.16,.12,.4],hand:[-.36,1.24,-.02],off:[.16,1.34,.6]}),
  K(.3,{hip:[0,.9,.05],pel:[.1,.04,0],chest:[.5,.1,-.05],head:[0,.06],hand:[-.1,1.4,.76],off:[.34,1.18,.02]}),
  K(.5,{hand:[-.13,1.44,.62],chest:[.42,.06,-.04]}),K(1,{chest:[.3,.06,0],hand:[-.14,1.38,.6],off:[.34,1.2,.04]})])},
 skyL:{len:.36,let:.3,open:1,keys:fill([
  K(0,{hip:[0,.9,-.02],pel:[.4,.02,0],chest:[.7,.06,-.03],head:[-.1,.06],R:[-.11,.06,-.12,-.2,.6],L:[.13,.44,.16,.12,.4],off:[.36,1.24,-.02],hand:[-.16,1.34,.6]}),
  K(.3,{hip:[0,.9,.05],pel:[-.1,.04,0],chest:[-.5,.1,.05],head:[0,.06],off:[.1,1.4,.76],hand:[-.34,1.18,.02]}),
  K(.5,{off:[.13,1.44,.62],chest:[-.42,.06,.04]}),K(1,{chest:[-.3,.06,0],off:[.14,1.38,.6],hand:[-.34,1.2,.04]})])},
 // The light is gathered at the hip between both hands, then the arms go out and hold against it.
 skycharge:{len:.5,hold:1,open:1,cup:'hold',keys:fill([
  K(0,{hip:[-.06,.7,-.08],pel:[-.55,.12,0],chest:[-.98,.26,.05],head:[.06,.06],R:[-.3,.11,-.28,-.9,.1],L:[.27,.11,.36,.15,0],hand:[-.42,.98,-.06],off:[-.34,1.1,.06]}),K(.5,{hip:[-.062,.695,-.082],hand:[-.424,.976,-.064],off:[-.345,1.095,.055]}),K(1,{hip:[-.06,.7,-.08],hand:[-.42,.98,-.06],off:[-.34,1.1,.06]})])},
 skybeam:{len:.34,hold:1,open:1,cup:'push',keys:fill([
  K(0,{hip:[0,.68,.08],pel:[.02,.1,0],chest:[.05,.24,0],head:[0,.0],R:[-.27,.13,-.5,-.5,.45],L:[.22,.11,.5,.12,0],hand:[-.05,1.37,.74],off:[.05,1.25,.73]}),K(.5,{hip:[.006,.674,.07],chest:[.06,.25,.008],hand:[-.053,1.375,.73],off:[.047,1.255,.72]}),K(1,{hip:[0,.68,.08],chest:[.05,.24,0],hand:[-.05,1.37,.74],off:[.05,1.25,.73]})])},
 // Spent: the arms sink, he breathes out.
 skyease:{len:.7,open:1,keys:fill([
  K(0,{hip:[0,.7,.04],chest:[.05,.24,0],R:[-.24,.12,-.42,-.5,.35],L:[.2,.11,.42,.12,0],hand:[-.09,1.34,.66],off:[.09,1.28,.66]}),K(.3,{hip:[0,.78,-.02],chest:[0,.06,0],hand:[-.26,1.2,.52],off:[.26,1.18,.52]}),K(1,{hip:[0,.88,0],chest:[-.2,.03,0],R:[-.13,.06,-.14,-.2,.5],L:[.14,.3,.12,.12,.4],hand:[-.44,1.0,.14],off:[.45,1.0,.12]})])},
 // Fists: right, left, and one from below that lifts the other off the ground.
 skyp1:{len:.36,let:.36,keys:fill([
  K(0,{hip:[-.03,.86,-.05],pel:[-.6,.04,0],chest:[-1,.08,.04],head:[.1,.06],R:[-.11,.06,-.12,-.2,.6],L:[.13,.44,.16,.12,.4],hand:[-.42,1.28,-.16],off:[.16,1.36,.44]}),
  K(.36,{hip:[.03,.82,.2],pel:[.3,.1,0],chest:[.75,.22,-.08],head:[0,.1],R:[-.18,.2,-.36,-.4,.7],L:[.15,.2,.3,.1,.3],hand:[-.02,1.42,.84],off:[.36,1.2,-.1]}),
  K(.62,{hand:[-.04,1.38,.74]}),K(1,{chest:[.35,.1,0],hand:[-.2,1.24,.42],off:[.3,1.24,.2]})])},
 skyp2:{len:.36,let:.36,keys:fill([
  K(0,{hip:[.03,.86,-.03],pel:[.5,.04,0],chest:[1,.08,-.04],head:[-.1,.06],R:[-.12,.3,.12,-.1,.3],L:[.14,.08,-.16,.2,.6],off:[.42,1.28,-.16],hand:[-.16,1.36,.44]}),
  K(.36,{hip:[-.03,.82,.2],pel:[-.3,.1,0],chest:[-.75,.22,.08],head:[0,.1],L:[.18,.2,-.36,.4,.7],R:[-.15,.2,.3,-.1,.3],off:[.02,1.42,.84],hand:[-.36,1.2,-.1]}),
  K(.62,{off:[.04,1.38,.74]}),K(1,{chest:[-.35,.1,0],off:[.2,1.24,.42],hand:[-.3,1.24,.2]})])},
 skykick:{len:.66,let:.4,heavy:1,keys:fill([
  K(0,{hip:[-.03,.78,-.04],pel:[-.7,.14,0],chest:[-1.1,.34,.1],head:[.1,0],R:[-.18,.1,-.24,-.7,.1],L:[.16,.16,.2,.1,.1],hand:[-.5,.8,-.24],off:[.2,1.3,.44]}),
  K(.26,{hip:[-.03,.66,0],chest:[-1.15,.44,.1],hand:[-.5,.68,-.14]}),
  K(.42,{hip:[.03,.98,.16],pel:[.25,-.1,0],chest:[.5,-.24,-.1],head:[0,-.3],R:[-.12,.04,-.2,-.3,1],L:[.14,.5,.2,.1,.4],hand:[-.06,1.86,.5],off:[.42,1.06,-.16]}),
  K(.66,{hip:[.02,1.0,.1],hand:[-.1,1.94,.34]}),K(1,{hip:[0,.92,0],chest:[.1,0,0],head:[0,0],hand:[-.36,1.16,.2],off:[.4,1.04,.1]})])},
 skyburst:{len:.95,let:.3,open:1,heavy:1,keys:fill([
  K(0,{hip:[-.02,.84,-.06],pel:[-.6,.08,0],chest:[-.95,.2,0],head:[0,.08],R:[-.11,.06,-.12,-.2,.6],L:[.13,.44,.16,.12,.4],hand:[-.46,1.14,-.2],off:[.1,1.3,.42]}),
  K(.3,{hip:[.02,.86,.2],pel:[.1,.06,0],chest:[.5,.16,-.05],hand:[-.04,1.4,.84],off:[.36,1.14,0],R:[-.18,.16,-.38,-.4,.7]}),
  K(.48,{hip:[0,.92,.02],pel:[0,-.1,0],chest:[0,-.34,0],head:[0,-.26],hand:[-.66,1.5,.06],off:[.66,1.5,.06],R:[-.13,.05,-.12,-.3,.8]}),
  K(.75,{hand:[-.64,1.42,.04],off:[.64,1.42,.04]}),K(1,{chest:[-.1,0,0],head:[0,0],hand:[-.42,1.02,.14],off:[.42,1.02,.12]})])},
 // Down: one knee and one fist in the earth, or both feet wide, sliding.
 skyslam:{len:1.15,keys:fill([
  K(0,{hip:[-.02,.48,.06],pel:[-.1,.3,0],chest:[-.1,.86,0],head:[0,-.2],R:[-.17,.13,-.44,-.2,.95],L:[.2,.11,.32,.14,0],hand:[-.12,.24,.52],off:[.56,1.16,-.42]}),
  K(.5,{hip:[-.02,.49,.06],head:[0,-.5]}),K(.72,{hip:[0,.66,.02],chest:[-.1,.5,0],hand:[-.3,.6,.4],off:[.42,.96,.0]}),K(1,{...READY,hand:[-.34,.96,.2],off:[.34,.96,.2]})])},
 skyskid:{len:.95,keys:fill([
  K(0,{hip:[0,.6,-.14],pel:[.35,.14,0],chest:[.3,.42,0],head:[-.2,-.1],R:[-.34,.11,-.3,-.7,.1],L:[.32,.11,.34,.5,0],hand:[-.56,.72,-.16],off:[.52,.66,.3]}),
  K(.4,{hip:[0,.52,-.1],chest:[.25,.56,0],hand:[-.54,.6,-.04],off:[.5,.46,.32]}),K(.7,{hip:[0,.68,-.04],hand:[-.44,.84,.06]}),K(1,{...READY,hand:[-.34,.96,.2],off:[.34,.96,.2]})])}
}
export const lengthOf=name=>acts[name]?.len
// ------------------------------------------------------------- between the moments
// Slopes that keep every stretch monotone: a hand goes from here to there and never past it.
const VEC=['hip','pel','chest','hand','blade','off'],LEN=[3,3,3,3,3,3],ONE=['go','spin']
function slopes(T,Y){const n=T.length,d=[],m=new Array(n).fill(0);for(let i=0;i<n-1;i++)d.push((Y[i+1]-Y[i])/(T[i+1]-T[i]));for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0)continue;const a=T[i]-T[i-1],b=T[i+1]-T[i],w1=2*b+a,w2=b+2*a;m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])}return m}
const curves=new Map()
function curveOf(name){
 let c=curves.get(name);if(c)return c;const K=acts[name]?.keys||STANCE,T=K.map(k=>k.t),ch={},put=(id,Y)=>ch[id]={Y,m:slopes(T,Y)}
 VEC.forEach((q,j)=>{for(let i=0;i<LEN[j];i++)put(q+i,K.map(k=>k[q][i]))});for(let i=0;i<2;i++)put('head'+i,K.map(k=>k.head[i]));for(const f of ['R','L'])for(let i=0;i<5;i++)put(f+i,K.map(k=>k[f][i]));for(const q of ONE)put(q,K.map(k=>k[q]))
 curves.set(name,c={T,ch});return c
}
function value(c,id,u){const {T}=c,{Y,m}=c.ch[id];let i=0;while(i<T.length-2&&u>T[i+1])i++;const h=T[i+1]-T[i],s=clamp((u-T[i])/h),s2=s*s,s3=s2*s;return (2*s3-3*s2+1)*Y[i]+(s3-2*s2+s)*h*m[i]+(3*s2-2*s3)*Y[i+1]+(s3-s2)*h*m[i+1]}
export const travelled=(name,u)=>value(curveOf(name),'go',clamp(u))
export const spinning=(name,u)=>value(curveOf(name),'spin',clamp(u))
const Q=new Quaternion(),E=new Matrix4(),euler=(y,p,r)=>Q.setFromRotationMatrix(E.copy(at(v(),y,p,r)))
// The body at share u of an act: a row as moves.js gives it, both hands, and the blade.
export function stage(name,u,out={}){
 const c=curveOf(name),g=id=>value(c,id,clamp(u)),m=out.m??=new Float64Array(59),three=q=>v(g(q+0),g(q+1),g(q+2)),quat=(k,y,p,r)=>{const q=euler(y,p,r);m[k]=q.x;m[k+1]=q.y;m[k+2]=q.z;m[k+3]=q.w}
 m[0]=g('hip0');m[1]=g('hip1');m[2]=g('hip2');quat(3,g('pel0'),g('pel1'),g('pel2'));quat(7,g('chest0'),g('chest1'),g('chest2'));quat(11,g('head0'),g('head1'),0)
 for(const [f,k,side] of [['R',39,-1],['L',49,1]]){m[k]=g(f+0);m[k+1]=g(f+1);m[k+2]=g(f+2);const yaw=g(f+3);quat(k+3,yaw,g(f+4),0);const y=yaw*.7+side*.18;m[k+7]=sin(y);m[k+8]=.05;m[k+9]=cos(y)}
 out.hand=three('hand');out.off=three('off');out.blade=three('blade').normalize();out.spin=g('spin');out.go=g('go')
 const A=acts[name],two=A?.two?smooth(A.two[0],A.two[0]+.14,u)*(1-smooth(A.two[1]-.12,A.two[1],u)):0
 if(two>0)out.off.lerp(out.hand.clone().addScaledVector(out.blade,-.13),two)
 out.open=!!A?.open;out.cup=A?.cup||null;out.reach=!!A?.reach;out.two=two;return out
}
// ------------------------------------------------------------- a body that gives
// In flight nobody is a board. In a turn the whole of him follows the bow he flies: head and feet to the inner
// side, hips out, and it swings on a little when the turn is over. Climbing bends him back, diving folds him.
//   s={side,arch,sway,t}: side + to his left, arch + backwards, both about -1 to 1
const B0=new Quaternion(),B1=new Quaternion()
export function flexed(F,s){
 const m=F.m,{side:S,arch:A,sway:W=1,t}=s,add=(k,y,p,r)=>{B0.set(m[k],m[k+1],m[k+2],m[k+3]);B1.copy(euler(y,p,r));B0.multiply(B1);m[k]=B0.x;m[k+1]=B0.y;m[k+2]=B0.z;m[k+3]=B0.w},w=W*.05
 add(3,.22*S,.16*A,.2*S);add(7,.3*S+w*sin(t*2.3),-.34*A+w*.6*sin(t*1.7+1),-.42*S);add(11,.34*S,-.16*A,-.2*S);m[0]-=.07*S;m[2]+=.05*A
 for(const [k,e] of [[39,-1],[49,1]]){const lag=.03*W*sin(t*3.1+e*1.4);m[k]+=.34*S+lag*.5;m[k+1]+=.1*Math.abs(S)+.05*Math.max(0,A);m[k+2]-=.34*A-lag}
 for(const [h,e] of [[F.hand,-1],[F.off,1]]){h.x+=.1*S+.02*W*sin(t*2.7+e);h.y+=-.16*S*e;h.z-=.16*A+.02*W*sin(t*2.1+e*2)}
 return F
}
