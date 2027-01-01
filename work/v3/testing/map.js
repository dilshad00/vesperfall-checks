// The painted map tells the truth: names, arrow and picture share one formula.
import {strict as assert} from 'node:assert'
import '../world'
import {onMap,onChart,CHART} from '../book'
import {trips} from '../pages'
import {hypot} from '../core'
for(const [n,x,z] of CHART){const [X,Y]=onMap(x,z);assert.ok(X>.02&&X<.98&&Y>.02&&Y<.98,n+' is off the page');const t=trips.find(t=>t[0]===n);if(t&&n!=='High Court')assert.ok(hypot(t[1]-x,t[2]-z)<(n==='Mothlight Wood'?60:32),n+' lies '+hypot(t[1]-x,t[2]-z).toFixed(0)+' m from where one travels')}
// East is right, south is down, higher ground is further up, and a metre is the same everywhere.
const a=onMap(0,0,0),b=onMap(10,0,0),c=onMap(100,0,0),d=onMap(110,0,0),e=onMap(0,10,0),f=onMap(0,0,10);assert.ok(b[0]>a[0]&&e[1]>a[1]&&f[1]<a[1]);assert.ok(Math.abs(b[0]-a[0]-d[0]+c[0])<1e-9)
assert.ok(!onChart(0,0).far&&onChart(0,300).far&&onChart(-400,0).far);console.log('PASS map:',CHART.length,'places')
