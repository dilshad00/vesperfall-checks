import {looks} from '../body'
const robe=new Set(['king','sage','wraith'])
for(const [r,s] of Object.entries(looks)){if(r.includes('_'))continue;const q=[s.female?'F':'M',s.outer||'',s.apron?'apron':'',s.hood?'hood':'',s.fur?'fur':'',s.helm?'helm':'',s.rolled?'rolled':'',s.fine?'fine':'',s.robe?'robe':'',s.long?'long':'',s.child?'child':'',s.kid?'kid':''].filter(Boolean).join(' ');console.log(r.padEnd(14),q.padEnd(26),'b'+s.build,'t#'+(s.tunic||0).toString(16),'v#'+(s.vest||0).toString(16),'l#'+(s.trouser||0).toString(16))}
