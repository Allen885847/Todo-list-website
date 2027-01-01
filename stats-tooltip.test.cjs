const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Node {
 constructor(){this.children=[];this.attrs={};this.events={};this.hidden=false;this.style={};this.clientWidth=375;this.classList={add(){},remove(){}};}
 getAttribute(k){return this.attrs[k]}setAttribute(k,v){this.attrs[k]=String(v)} removeAttribute(k){delete this.attrs[k]}
 append(...nodes){this.children.push(...nodes)} replaceChildren(){this.children=[]}
 focus(){this.focused=true}
 addEventListener(k,fn){this.events[k]=fn} contains(node){return this===node||this.children.some(n=>n.contains(node))}
 getBoundingClientRect(){return this.rect||{left:0,top:0,width:150,height:30}}
}
const dialog=new Node(),button=new Node(),info=new Node(),panel=new Node(),svg=new Node(),infoPanel=new Node();infoPanel.hidden=true;info.setAttribute('aria-expanded','false');
panel.rect={left:100,top:100,width:375,height:400};svg.parentElement=panel;
dialog.querySelectorAll=()=>[];
const extras={};dialog.querySelector=()=>new Node();
const document={querySelector:s=>({'#stats-dialog':dialog,'#open-stats':button,'#stats-info-toggle':info,'#stats-info':infoPanel,'#stats-finish-chart':svg}[s] || (extras[s]??=Object.assign(new Node(),{hidden:true}))),createElement:()=>new Node(),createElementNS:()=>new Node()};
const window={TodoCompletionHistory:require('./completion-history'),clearTimeout,setTimeout,matchMedia:()=>({matches:false}),addEventListener(){}};
extras['#stats-finish-editor']=Object.assign(new Node(),{hidden:true,showModal(){this.open=true}});
const source=fs.readFileSync('stats-panel.js','utf8').replace(/\}\)\(\);\s*$/, 'window.testChart=chart;})();');
vm.runInNewContext(source,{window,document,Date,Math,Set,prepareDialogOpening(){},closeDialogAnimated(){}});
const rows=[{day:'2026-11-04',finish:{day:'2026-11-04',minutes:1276,zone:'Asia/Shanghai'}}];
window.testChart(svg,rows,'finish');
const target=svg.children.find(n=>n.attrs.class==='stats-finish-target stats-mark'),tooltip=panel.children[0];
assert(target,'Recorded finish time must have an interactive target');
assert.equal(target.children[0].attrs.ry,'14','Touch target must be larger than visible dot');
target.rect={left:465,top:250,width:8,height:8};
target.events.pointerenter({pointerType:'mouse'});
assert.equal(tooltip.textContent,'Nov 4 · 9:16 PM');assert.equal(tooltip.hidden,false);
assert.equal(tooltip.style.left,'221px','Tooltip stays inside chart near the right edge');
assert.equal(target.attrs['aria-describedby'],'stats-finish-tooltip');
target.events.pointerleave({pointerType:'mouse'});assert.equal(tooltip.hidden,true);
target.events.pointerenter({pointerType:'touch'});assert.equal(tooltip.hidden,true);
target.events.click();assert.equal(extras['#stats-finish-editor'].open,true,'Tap opens the finish editor directly');assert.equal(extras['#stats-finish-edit-date'].value,'2026-11-04');assert.equal(extras['#stats-finish-edit-time'].value,'21:16:00');assert(tooltip.hidden);
dialog.events.pointerdown({target:new Node()});assert.equal(tooltip.hidden,true);
target.events.focus();assert.equal(tooltip.hidden,false);
let prevented=false;dialog.events.keydown({key:'Escape',preventDefault(){prevented=true},stopPropagation(){}});assert(prevented);assert.equal(tooltip.hidden,true);
target.events.focus();target.events.blur();assert.equal(tooltip.hidden,true);
target.events.focus();window.testChart(svg,rows,'finish');assert.equal(tooltip.hidden,true,'Re-render must clear stale tooltip');
window.testChart(svg,[{day:'2026-11-04',finish:null}],'finish');assert(!svg.children.some(n=>n.attrs.class==='stats-finish-target stats-mark'),'Missing history must not create a point or invent time');
for (const [minutes,expected] of [[0,'12:00 AM'],[720,'12:00 PM']]) {
 window.testChart(svg,[{day:'2026-11-04',finish:{day:'2026-11-04',minutes,zone:'Asia/Shanghai'}}],'finish');
 svg.children.find(n=>n.attrs.class==='stats-finish-target stats-mark').events.focus();assert.equal(tooltip.textContent,`Nov 4 · ${expected}`);
}
svg.clientHeight = 420;
const finishRow = minutes => ({day:'2026-11-04',finish:{day:'2026-11-04',minutes,zone:'Asia/Shanghai'}});
const axisLabels = () => svg.children.filter(n=>n.attrs.class==='stats-axis-label' && n.attrs['text-anchor']==='end');
const gridlines = () => svg.children.filter(n=>n.attrs.class==='stats-gridline');
const pointYs = () => svg.children.filter(n=>n.attrs.class==='stats-finish-target stats-mark').map(n=>Number(n.children[1].attrs.cy));
window.testChart(svg,[finishRow(22*60+24),finishRow(0),finishRow(60)],'finish');
assert.deepEqual(axisLabels().map(n=>n.textContent),['6 PM','7 PM','8 PM','9 PM','10 PM','11 PM','12 AM (+1)','1 AM (+1)','2 AM (+1)','3 AM (+1)']);
assert.equal(gridlines().filter(n=>n.attrs['stroke-dasharray']).length,1);
const gridY = gridlines().map(n=>Number(n.attrs.y1));
for(let i=1;i<gridY.length;i++) assert(Math.abs((gridY[i-1]-gridY[i])-40)<1e-8,'Hourly spacing must be uniform');
const eveningYs = pointYs();
assert(eveningYs[0]>eveningYs[1] && eveningYs[1]>eveningYs[2],'After-midnight points must remain above evening points');
window.testChart(svg,[finishRow(7*60+35),finishRow(22*60)],'finish');
assert.equal(axisLabels()[0].textContent,'7 AM','Axis expands to include earlier finish times');
assert.equal(pointYs().length,2,'Earlier finish times are never clipped');
svg.clientHeight = 220;
window.testChart(svg,[finishRow(7*60+35),finishRow(22*60)],'finish');
assert.equal(axisLabels()[0].textContent,'6 AM','Compact charts use uniform three-hour ticks when the range expands');
assert.equal(axisLabels().at(-1).textContent,'3 AM (+1)');
console.log('Finish tooltip passed: recorded local time, hover, tap, focus, dismissal, boundary placement and missing history.');
