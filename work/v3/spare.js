// Things that can wait. Land, grass and far woods are made while the traveller
// moves. Every kind of work has a small allowance of time in each picture; what
// costs more is paid off in the following ones, so that two heavy pieces never
// fall into the same moment. After a leap to another place everything is made at once.
const ALLOW=3,debts=new Map();let on=false,spent=0,X=1e9,Z=1e9
export function freshPicture(x,z){spent=0;on=Math.hypot(x-X,z-Z)<12;X=x;Z=z;if(!on)debts.clear();for(const [k,d] of debts)debts.set(k,Math.max(0,d-ALLOW))}
export const pictureDone=()=>{on=false}
// All kinds share one purse as well: two of them never pay in the same picture, unless one has waited long.
const PURSE=3.5,PATIENCE=10,waits=new Map()
export const may=who=>{if(!on)return true;if(debts.get(who)>0)return false;if(spent<PURSE||(waits.get(who)||0)>=PATIENCE){waits.set(who,0);return true}waits.set(who,(waits.get(who)||0)+1);return false}
// Work that can be put down and taken up again (a generator): a slice of it now. Gives the result once it is there.
export const sliced=()=>on
export function slice(who,work,ms=2.6){const t=performance.now();let r;do r=work.next();while(!r.done&&performance.now()-t<ms);const d=performance.now()-t;spent+=d;ledger.push([who,d]);debts.set(who,(debts.get(who)||0)+d);return r.done?r.value:undefined}
export function made(who,f){if(!on)return f();const t=performance.now(),r=f(),ms=performance.now()-t;spent+=ms;ledger.push([who,ms]);if(ledger.length>400)ledger.length=0;debts.set(who,Math.min(45,(debts.get(who)||0)+ms));return r}
export const ledger=[] // who made something and how long it took, for testing/bursts.js
