import {geoNaturalEarth1,geoPath} from 'd3-geo';import {select} from 'd3-selection';import {zoom,zoomIdentity} from 'd3-zoom';import 'd3-transition';import {feature} from 'topojson-client';
import world from 'world-atlas/countries-110m.json';import DATA from '../data/programs.json';import FW from '../data/frameworks.json';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const byId=new Map(DATA.map(d=>[d.id,d]));
const G={all:{n:'Required of all or entering students',s:'Required: all or entering',c:'#c8213f'},some:{n:'Required in one school, or for tool access',s:'Required: one school or tool access',c:'#1f6fc4'},plan:{n:'Planned',s:'Planned',c:'#c8213f'},opt:{n:'Optional',s:'Optional',c:'#8b95a0'},policy:{n:'Policy driver, not a student requirement',s:'Policy driver',c:'#14181d'}};
const ORDER=['all','some','plan','opt','policy'];
const REQ=d=>d.group==='all'||d.group==='some';
const CORE=DATA.filter(d=>d.group!=='policy');
const uniq=a=>[...new Set(a)];
function mark(g,x,y,r,extra=''){const c=G[g].c;
  if(g==='some')return `<rect ${extra} x="${x-r*.88}" y="${y-r*.88}" width="${r*1.76}" height="${r*1.76}" transform="rotate(45 ${x} ${y})" fill="${c}" stroke="#fff" stroke-width="1"/>`;
  if(g==='plan')return `<circle ${extra} cx="${x}" cy="${y}" r="${r-1}" fill="#fff" stroke="${c}" stroke-width="2"/>`;
  if(g==='policy')return `<rect ${extra} x="${x-r*.8}" y="${y-r*.8}" width="${r*1.6}" height="${r*1.6}" fill="${c}" stroke="#fff" stroke-width="1"/>`;
  return `<circle ${extra} cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="1"/>`}
const icon=g=>`<svg width="16" height="16" aria-hidden="true">${mark(g,8,8,6)}</svg>`;

/* headline */
const allStu=DATA.filter(d=>d.scope==='All students'),abroad=allStu.filter(d=>d.region!=='United States');
const countries=uniq(CORE.map(d=>d.country));
const cnt=k=>DATA.filter(d=>d.scope===k).length;
$('#lede').textContent=`Explore ${CORE.length} entries from ${countries.length} countries and territories: requirements, courses, certificates, minors, badges and plans. ${allStu.length} of them require AI literacy of every student, and ${abroad.length} of those are outside the United States. Another ${cnt('First-year or entering')} cover first-year or entering students, and ${cnt('National or regional policy')} are national or regional policies.`;

/* state */
const F={region:'',cat:'',topic:'',text:'',isnew:false,scope:'',veh:'',off:new Set()};
const text=new Map(DATA.map(d=>[d.id,[d.inst,d.prog,d.country,d.cur,d.who,d.format,d.note].join(' ').toLowerCase()]));
function pass(d,skip){return (skip==='off'||!F.off.has(d.group))&&(!F.region||(F.region==='*'?d.region!=='United States':d.region===F.region))&&(!F.cat||d.cat===F.cat)&&(!F.topic||d.topics.includes(F.topic)||skip==='topic')&&(!F.scope||d.scope===F.scope||skip==='scope')&&(!F.veh||d.veh===F.veh||skip==='veh')&&(!F.isnew||d.isnew)&&(!F.text||F.text.toLowerCase().split(/\s+/).every(w=>text.get(d.id).includes(w)))}
let shown=30;
function set(p){Object.assign(F,p);shown=30;sync();draw()}
function sync(){$('#fRegion').value=F.region;$('#fCat').value=F.cat;$('#fTopic').value=F.topic;if($('#fText').value!==F.text)$('#fText').value=F.text;$('#fNew').checked=F.isnew;document.querySelectorAll('#keys button').forEach(b=>b.setAttribute('aria-pressed',!F.off.has(b.dataset.g)))}
const REGIONS=['United States','Canada','Latin America','Europe','East Asia','Southeast Asia','South and Central Asia','Middle East','Africa','Oceania'];
const TOPICS=uniq(DATA.flatMap(d=>d.topics));
const CATS=['Required','Planned','Non-credit, students','Credit course or certificate','Credit microcredential','Minor or major','Educators','Graduate or professional','Vendor career credential','Policy driver'];
const opts=(a,l)=>`<option value="">${l}</option>`+a.map(x=>`<option>${esc(x)}</option>`).join('');
$('#fRegion').innerHTML=opts(REGIONS,'All regions').replace('</option>','</option><option value="*">Outside the United States</option>');$('#fCat').innerHTML=opts(CATS,'All types');$('#fTopic').innerHTML=opts([...TOPICS].sort(),'All topics');
$('#fRegion').onchange=e=>set({region:e.target.value});$('#fCat').onchange=e=>set({cat:e.target.value});$('#fTopic').onchange=e=>set({topic:e.target.value});$('#fNew').onchange=e=>set({isnew:e.target.checked});
let tt;$('#fText').oninput=e=>{clearTimeout(tt);tt=setTimeout(()=>set({text:e.target.value.trim()}),140)};
$('#reset').onclick=()=>set({region:'',cat:'',topic:'',text:'',isnew:false,scope:'',veh:'',off:new Set()});
$('#keys').innerHTML=ORDER.map(g=>`<button type="button" data-g="${g}" aria-pressed="true">${icon(g)}${G[g].s}</button>`).join('');
$('#keys').onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=new Set(F.off);o.has(b.dataset.g)?o.delete(b.dataset.g):o.add(b.dataset.g);set({off:o})};

/* tooltip + card */
const tip=$('#tip');
function tipOn(root){root.addEventListener('pointermove',e=>{const m=e.target.closest('[data-id]');if(!m||e.pointerType==='touch'){tip.hidden=true;return}const d=byId.get(m.dataset.id);tip.innerHTML=`<b>${esc(d.inst)}</b>${esc(d.prog)}<br>${esc(G[d.group].n)}${d.year?`, ${d.year}`:''}`;tip.hidden=false;const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(innerWidth-w-8,e.clientX+14))+'px';tip.style.top=(e.clientY+h+24>innerHeight?e.clientY-h-12:e.clientY+16)+'px'});root.addEventListener('pointerleave',()=>tip.hidden=true)}
const link=s=>esc(s).replace(/https?:\/\/[^\s;,)]+[^\s;,.)]/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/,'').split('/')[0]}</a>`);
const SRC={Official:'Institution or government page',News:'News report','Third party':'Third-party page'};
function open(id){const d=byId.get(id);tip.hidden=true;const row=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:'';
  $('#card').innerHTML=`<div class="dh"><div><h2 id="cardH" tabindex="-1">${esc(d.inst)}</h2></div><button type="button" data-close>Close</button></div><div class="db"><h3 style="margin:0 0 10px">${esc(d.prog)}</h3><div class="badge">${icon(d.group)}${esc(G[d.group].n)}</div><dl>${row('Who it covers',esc(d.who))}${row('Country',esc(d.country))}${row('Start',esc(d.date))}${row('Format',esc(d.format))}${row('Length',esc(d.length))}${row('What it covers',esc(d.cur))}${row('Badge',esc(d.badge))}${row('Certificate',esc(d.cert))}${row('Note',link(d.note))}${row('Source type',SRC[d.src])}</dl><div class="acts"><a class="src" href="${esc(d.url)}" target="_blank" rel="noopener">Open the source</a><button type="button" class="add" data-add="${d.id}" aria-pressed="${cmp.includes(d.id)}">${cmp.includes(d.id)?'In comparison':'Add to comparison'}</button></div></div>`;
  $('#card').showModal();$('#cardH').focus()}
document.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-close]')||t.tagName==='DIALOG'){t.closest('dialog').close();return}
  const a=t.closest('[data-add]');if(a){toggle(a.dataset.add);return}const m=t.closest('[data-id]');if(m)open(m.dataset.id)});

/* compare */
let cmp=[];
function toggle(id){if(cmp.includes(id))cmp=cmp.filter(x=>x!==id);else{if(cmp.length===4)cmp.shift();cmp.push(id)}
  document.querySelectorAll('[data-add]').forEach(b=>{const on=cmp.includes(b.dataset.add);b.setAttribute('aria-pressed',on);b.textContent=b.closest('#card')?(on?'In comparison':'Add to comparison'):(on?'Added':'Compare')});
  $('#tray').hidden=!cmp.length;$('#trayText').textContent=`${cmp.length} of 4 picked`;$('#cmpBtn').disabled=cmp.length<2}
$('#cmpClear').onclick=()=>{cmp.slice().forEach(toggle)};
$('#cmpBtn').onclick=()=>{const ds=cmp.map(i=>byId.get(i)),R=[['Program',d=>esc(d.prog)],['Who it covers',d=>`<span class="badge">${icon(d.group)}${esc(G[d.group].s)}</span><br>${esc(d.who)}`],['Country',d=>esc(d.country)],['Start',d=>esc(d.date)],['Format',d=>esc(d.format)],['Length',d=>esc(d.length)||'Not stated'],['What it covers',d=>esc(d.cur)],['Badge',d=>esc(d.badge)],['Certificate',d=>esc(d.cert)],['Source',d=>`<a href="${esc(d.url)}" target="_blank" rel="noopener">${SRC[d.src]}</a>`]];
  $('#cmp').innerHTML=`<div class="dh"><h2 id="cmpH" tabindex="-1">Side by side</h2><button type="button" data-close>Close</button></div><div class="db"><div class="scroll"><table><thead><tr><th></th>${ds.map(d=>`<th scope="col">${esc(d.inst)}</th>`).join('')}</tr></thead><tbody>${R.map(([k,f])=>`<tr><th scope="row">${k}</th>${ds.map(d=>`<td>${f(d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;$('#cmp').showModal();$('#cmpH').focus()};

/* map */
const svg=select('#mapsvg'),land=feature(world,world.objects.countries);land.features=land.features.filter(f=>f.id!=='010');
const gLand=svg.append('g'),gM=svg.append('g');let W=0,H=0,proj,T=zoomIdentity;
const zm=zoom().scaleExtent([1,40]).filter(e=>e.type==='wheel'?(e.ctrlKey||T.k>1.01):!e.button&&(e.type!=='touchstart'||e.touches.length>1||T.k>1.01)).on('zoom',e=>{T=e.transform;gLand.attr('transform',T).attr('stroke-width',.6/T.k);marks()}).on('end',()=>$('#mapsvg').style.touchAction=T.k>1.01?'none':'pan-y');
const Z={World:null,'United States':[-125,25,-66,49.5],Europe:[-11,36,36,62],'East Asia':[98,20,146,46],'Asia and the Gulf':[44,-9,128,54],Africa:[-19,-35,52,33]};
$('#zooms').innerHTML=Object.keys(Z).map((k,i)=>`<button type="button" aria-pressed="${!i}">${k}</button>`).join('');let zk='World';
function go(k,fast){zk=k;document.querySelectorAll('#zooms button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===k));const b=Z[k];let t=zoomIdentity;if(b){const pts=[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]],[(b[0]+b[2])/2,b[1]],[(b[0]+b[2])/2,b[3]]].map(proj),x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),s=.95*Math.min(W/(x1-x0),H/(y1-y0));t=zoomIdentity.translate(W/2-s*(x0+x1)/2,H/2-s*(y0+y1)/2).scale(s)}(fast||still?svg:svg.transition().duration(650)).call(zm.transform,t)}
$('#zooms').onclick=e=>e.target.closest('button')&&go(e.target.textContent);$('#zin').onclick=()=>svg.transition().duration(200).call(zm.scaleBy,1.7);$('#zout').onclick=()=>svg.transition().duration(200).call(zm.scaleBy,1/1.7);
function size(){const b=$('#mapsvg').getBoundingClientRect();if(!b.width)return;W=b.width;H=b.height;proj=geoNaturalEarth1().fitExtent([[4,4],[W-4,H+H*.06]],land);const p=geoPath(proj);svg.attr('viewBox',`0 0 ${W} ${H}`);zm.translateExtent([[-40,-40],[W+40,H+40]]);gLand.selectAll('path').data(land.features).join('path').attr('class','land').attr('d',p);go(zk,true)}
const drawOrder={opt:0,policy:1,plan:2,some:3,all:4};
function marks(){const r=W<600?(T.k>2?5.5:3.8):(T.k>2?7:5),pl=[],grid=new Map(),cell=r*2;
  const ds=DATA.filter(d=>pass(d)&&!d.global).sort((a,b)=>drawOrder[b.group]-drawOrder[a.group]);
  /* greedy fan out: the most binding entries keep the true position */
  const gap=T.k>2?r*1.95:r*1.15;
  const hit=(x,y)=>{const i=Math.floor(x/cell),j=Math.floor(y/cell);for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const q of grid.get(a+','+b)||[])if((q[0]-x)**2+(q[1]-y)**2<gap*gap)return true;return false};
  for(const d of ds){const [px,py]=T.apply(proj([d.lon,d.lat]));if(px<-40||py<-40||px>W+40||py>H+40)continue;let x=px,y=py,n=0;while(hit(x,y)&&n<140){n++;const a=n*2.39996,q=gap*.62*Math.sqrt(n);x=px+q*Math.cos(a);y=py+q*Math.sin(a)}const k=Math.floor(x/cell)+','+Math.floor(y/cell);grid.has(k)||grid.set(k,[]);grid.get(k).push([x,y]);pl.push([d,x,y])}
  gM.node().innerHTML=pl.reverse().map(([d,x,y])=>mark(d.group,+x.toFixed(1),+y.toFixed(1),r,`class="mk" data-id="${d.id}"`)).join('')}
svg.call(zm).on('dblclick.zoom',null);tipOn($('#mapsvg'));

/* guesses */
const desc=CORE.filter(d=>d.described),pct=(a,b)=>Math.round(100*a/b),reqAll=DATA.filter(d=>d.group==='all'&&d.scope!=='National or regional policy');
const Q=[
 {q:'What share of described programs mention bias or fairness?',n:desc.filter(d=>d.topics.includes('Bias and fairness')).length,of:desc.length,w:'entries with a curriculum description'},
 {q:'What share mention the environmental cost of AI?',n:desc.filter(d=>d.topics.includes('Environmental cost')).length,of:desc.length,w:'entries with a curriculum description'},
 {q:'Of the institutions that require it of all or entering students, what share use a stand-alone course?',n:reqAll.filter(d=>d.veh==='Stand-alone course').length,of:reqAll.length,w:'institution-level requirements'}];
$('#guesses').innerHTML=Q.map((q,i)=>`<div class="g"><label for="g${i}">${q.q}</label><div class="r"><input type="range" id="g${i}" min="0" max="100" value="50"><output id="o${i}" for="g${i}">50%</output><button type="button" data-lock="${i}">Lock in</button></div><div id="r${i}" aria-live="polite"></div></div>`).join('');
$('#guesses').oninput=e=>{$('#o'+e.target.id.slice(1)).textContent=e.target.value+'%'};
$('#guesses').onclick=e=>{const b=e.target.closest('[data-lock]');if(!b)return;const i=+b.dataset.lock,q=Q[i],g=+$('#g'+i).value,a=pct(q.n,q.of),al=v=>v>65?`right:${100-v}%`:`left:${v}%`;$('#g'+i).disabled=true;b.disabled=true;b.textContent='Locked';
  $('#r'+i).innerHTML=`<div class="res"><div class="bar"></div><i style="width:${a}%"></i><div class="pin" style="left:${g}%"></div><span class="act" style="${al(a)}">Data: ${a}%</span><span class="you" style="${al(g)}">Your guess: ${g}%</span></div><p>${q.n} of ${q.of} ${q.w}. ${g===a?'Your guess matches.':`Your guess was ${Math.abs(g-a)} points ${g>a?'high':'low'}.`}</p>`};

/* timeline */
function timeline(){const el=$('#timesvg'),w=Math.max(640,el.parentNode.clientWidth),ys=[];for(let y=2015;y<=2028;y++)ys.push(y);
  const ds=DATA.filter(d=>(REQ(d)||d.group==='plan')&&d.cat!=='Vendor career credential'&&pass(d)),yr=ds.filter(d=>d.year);
  const L=w<800?8:128,cw=(w-L)/ys.length,st=Math.min(17,Math.max(11,(cw-14)/5)),per=Math.max(3,Math.floor((cw-10)/st)),r=st/2-1.2;
  const col=(us,y)=>yr.filter(d=>(d.region==='United States')===us&&d.year===y).sort((a,b)=>drawOrder[b.group]-drawOrder[a.group]);
  const mx=us=>Math.max(2,...ys.map(y=>Math.ceil(col(us,y).length/per)));const up=mx(true)*st+30,dn=mx(false)*st+30,h=up+dn+34;let s='';
  ys.forEach((y,i)=>{const x=L+i*cw;if(i%2)s+=`<rect x="${x}" y="0" width="${cw}" height="${h}" fill="#f5f7f9"/>`;s+=`<text x="${x+cw/2}" y="${up+22}" text-anchor="middle" font-size="14" font-weight="600" fill="#14181d">${y}</text>`;
    [true,false].forEach(us=>{const c=col(us,y),x0=x+(cw-Math.min(per,c.length)*st)/2+st/2;c.forEach((d,j)=>{const a=j%per,b=Math.floor(j/per),cy=us?up-st/2-b*st:up+34+st/2+b*st;s+=mark(d.group,+(x0+a*st).toFixed(1),+cy.toFixed(1),r,`class="mk" data-id="${d.id}"`)});if(c.length)s+=`<text x="${x+cw/2}" y="${us?up-Math.ceil(c.length/per)*st-7:up+34+Math.ceil(c.length/per)*st+16}" text-anchor="middle" font-size="13" fill="#56606b">${c.length}</text>`})});
  s+=`<line x1="${L}" x2="${w}" y1="${up+2}" y2="${up+2}" stroke="#14181d"/><line x1="${L}" x2="${w}" y1="${up+32}" y2="${up+32}" stroke="#14181d"/>`;
  s+=w<800?`<text x="12" y="16" font-size="13" font-weight="600">United States</text><text x="12" y="${h-6}" font-size="13" font-weight="600">Outside the United States</text>`:`<text x="0" y="${up-8}" font-size="14" font-weight="600">United States</text><text x="0" y="${up+50}" font-size="14" font-weight="600">Outside the</text><text x="0" y="${up+67}" font-size="14" font-weight="600">United States</text>`;
  el.setAttribute('viewBox',`0 0 ${w} ${h}`);el.style.height=h+'px';el.style.minWidth=Math.min(w,760)+'px';el.innerHTML=s;
  $('#tCap').textContent=`${yr.length} entries with a start year. ${ds.length-yr.length} more give no start year and are not drawn.`;
  const n26=yr.filter(d=>d.year===2026&&REQ(d)).length,req=yr.filter(REQ).length;$('#tSub').textContent=req?`${n26} of the ${req} dated requirements in this view start in 2026. Each mark is one entry.`:'No dated requirements in this view.'}
tipOn($('#timesvg'));

/* matrix + vehicles */
const SC=['National or regional policy','All students','First-year or entering','One school or college','Access-gated','Planned','Optional'],SL=['National or regional policy','All students','First-year or entering','One school or college','Needed for the AI tool','Planned','Optional'];
const ramp=n=>n>40?['#0f4a96','#fff']:n>15?['#2370cd','#fff']:n>7?['#84b9f3','#14181d']:n>3?['#b6d5f8','#14181d']:['#dcebfc','#14181d'];
function matrix(){const ds=DATA.filter(d=>pass(d,'scope'));$('#matrix').innerHTML=`<thead><tr><th scope="col">Region</th>${SL.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${REGIONS.map(r=>`<tr><th scope="row">${r}</th>${SC.map((s,i)=>{const n=ds.filter(d=>d.region===r&&d.scope===s).length;if(!n)return '<td><span>0</span></td>';const [b,c]=ramp(n),on=F.scope===s&&F.region===r;return `<td><button type="button" style="background:${b};color:${c}${on?';outline:3px solid #14181d':''}" aria-pressed="${on}" data-r="${r}" data-s="${s}" aria-label="${r}, ${SL[i]}: ${n}">${n}</button></td>`}).join('')}</tr>`).join('')}</tbody>`}
$('#matrix').onclick=e=>{const b=e.target.closest('button');if(!b)return;const on=F.scope===b.dataset.s&&F.region===b.dataset.r;set(on?{scope:'',region:''}:{scope:b.dataset.s,region:b.dataset.r})};
const VEHS=['Stand-alone course','Inside an existing course or program','Online module or short course','Workshops or live sessions','Certificate, minor or course set','Policy: delivery left to institutions'];
function vehicles(){const ds=DATA.filter(d=>d.group!=='policy'&&pass(d,'veh')),rows=VEHS.map(v=>{const a=ds.filter(d=>d.veh===v);return{v,q:a.filter(REQ).length,o:a.filter(d=>!REQ(d)).length}}),mx=Math.max(1,...rows.map(r=>r.q+r.o));
  $('#vehicles').innerHTML=`<div class="legend"><span><i style="background:#c8213f"></i>Required</span><span><i style="background:#8b95a0"></i>Optional or planned</span></div>`+rows.map(r=>`<button type="button" class="vrow" data-v="${r.v}" aria-pressed="${F.veh===r.v}" ${F.veh===r.v?'style="background:#dfe8f2"':''}><b>${r.v}</b><span class="vb">${r.q?`<i style="width:${68*r.q/mx}%;background:#c8213f"></i>`:''}${r.o?`<i style="width:${68*r.o/mx}%;background:#8b95a0"></i>`:''}<em>${r.q} required, ${r.o} other</em></span></button>`).join('')}
$('#vehicles').onclick=e=>{const b=e.target.closest('[data-v]');if(b)set({veh:F.veh===b.dataset.v?'':b.dataset.v})};

/* topics */
function topics(){const ds=DATA.filter(d=>d.described&&d.group!=='policy'&&pass(d,'topic')),A=ds.filter(REQ),B=ds.filter(d=>!REQ(d));const f=(S,t)=>S.length?100*S.filter(d=>d.topics.includes(t)).length/S.length:0;
  const rows=TOPICS.map(t=>({t,a:f(A,t),b:f(B,t),n:f(ds,t)})).sort((x,y)=>y.n-x.n);const mx=Math.max(10,...rows.flatMap(r=>[r.a,r.b]))*1.12;
  $('#topSub').textContent=`Share of entries whose description mentions each topic: ${A.length} required, ${B.length} optional or planned.`;
  $('#topicchart').innerHTML=`<div class="legend"><span><i style="background:#c8213f"></i>Required</span><span><i style="background:#8b95a0"></i>Optional or planned</span></div>`+rows.map(r=>{const x=v=>100*v/mx,lo=Math.min(r.a,r.b),hi=Math.max(r.a,r.b),near=hi-lo<mx*.012;const lab=(v,o,c)=>v===hi?`<small style="left:calc(${x(v)}% + 13px);font-weight:600">${Math.round(v)}%</small>`:near?'':x(v)<4?'':`<small style="right:calc(${100-x(v)}% + 13px)">${Math.round(v)}%</small>`;
    return `<button type="button" class="tr" data-t="${r.t}" aria-pressed="${F.topic===r.t}" aria-label="${r.t}: ${Math.round(r.a)}% of required, ${Math.round(r.b)}% of optional or planned"><b>${r.t}</b><span class="tp"><span class="ax"></span><span class="ln" style="left:${x(lo)}%;width:${x(hi-lo)}%"></span>${B.length?`<span class="d" style="left:${x(r.b)}%;background:#8b95a0"></span>`:''}${A.length?`<span class="d" style="left:${x(r.a)}%;background:#c8213f"></span>`:''}${lab(r.a)}${r.a===r.b?'':lab(r.b)}</span></button>`}).join('')}
$('#topicchart').onclick=e=>{const b=e.target.closest('[data-t]');if(b)set({topic:F.topic===b.dataset.t?'':b.dataset.t})};

/* match finder */
const MW=[['all','All or entering students',d=>d.group==='all'],['some','One school or college',d=>d.scope==='One school or college'],['gate','Anyone who wants the AI tool',d=>d.scope==='Access-gated'],['opt','Volunteers',d=>d.group==='opt'&&!['Educators','Graduate or professional'].includes(d.cat)]];
const EFF=['2 hours or less','2 to 12 hours','About one course','Several courses'];const MT=['Ethics','Checking AI output','Prompting','Bias and fairness','Academic integrity','Privacy and data protection','Environmental cost','Use in the discipline or job'];
const M={who:'all',veh:VEHS[1],eff:EFF[0],top:new Set(['Ethics','Checking AI output'])};
const fs=(n,l,a,t='radio')=>`<fieldset><legend>${l}</legend><div class="opts">${a.map(([v,x])=>`<label><input type="${t}" name="${n}" value="${esc(v)}" ${t==='radio'?(M[n]===v?'checked':''):(M.top.has(v)?'checked':'')}><span>${esc(x)}</span></label>`).join('')}</div></fieldset>`;
$('#matchform').innerHTML=fs('who','Who would take it',MW.map(x=>[x[0],x[1]]))+fs('veh','How you would deliver it',VEHS.slice(0,5).map(v=>[v,v]))+fs('eff','Time you could ask for',EFF.map(v=>[v,v]))+fs('top','What it must cover',MT.map(v=>[v,v]),'checkbox');
function match(){const P=CORE.filter(d=>d.group!=='plan'&&d.scope!=='National or regional policy'&&d.cat!=='Vendor career credential');const w=MW.find(x=>x[0]===M.who),top=[...M.top];
  const R=P.map(d=>{const c=[[w[1],w[2](d),3],[M.veh,d.veh===M.veh,2],[M.eff,d.eff===M.eff,2],...top.map(t=>[t,d.topics.includes(t),1])];return{d,c,s:c.reduce((a,x)=>a+(x[1]?x[2]:0),0)}}).sort((a,b)=>b.s-a.s||(b.d.src==='Official')-(a.d.src==='Official')||a.d.inst.localeCompare(b.d.inst)).slice(0,6);
  $('#matchout').innerHTML=R.map(({d,c})=>`<li><button type="button" data-id="${d.id}">${esc(d.inst)}</button><p>${esc(d.prog)} (${esc(d.country)})</p><p class="hits">${c.filter(x=>x[1]).length} of ${c.length} choices: ${c.filter(x=>x[1]).map(x=>esc(x[0])).join('; ')}${c.some(x=>!x[1])?`. <s>Not matched: ${c.filter(x=>!x[1]).map(x=>esc(x[0])).join('; ')}${d.eff==='Not stated or varies'?'. Its length is not stated':''}</s>`:''}</p></li>`).join('')}
$('#matchform').onchange=e=>{const t=e.target;if(t.name==='top')t.checked?M.top.add(t.value):M.top.delete(t.value);else M[t.name]=t.value;match()};$('#matchform').onsubmit=e=>e.preventDefault();

/* list */
const scopeRank=Object.fromEntries(['All students','National or regional policy','First-year or entering','One school or college','Access-gated','Planned','Optional','Policy driver'].map((s,i)=>[s,i]));let cur=[];
function list(){const k=$('#sort').value,ci=(a,b)=>a.inst.localeCompare(b.inst);cur=DATA.filter(d=>pass(d)).sort((a,b)=>k==='inst'?ci(a,b):k==='country'?a.country.localeCompare(b.country)||ci(a,b):k==='year'?(b.year||0)-(a.year||0)||ci(a,b):scopeRank[a.scope]-scopeRank[b.scope]||ci(a,b));
  $('#count').textContent=`${cur.length} of ${DATA.length}`;
  $('#list').innerHTML=cur.length?cur.slice(0,shown).map(d=>`<li>${icon(d.group)}<div><button type="button" class="nm" data-id="${d.id}">${esc(d.inst)}</button>${d.isnew?'<span class="new">New</span>':''}<small>${esc(d.country)}</small></div><div>${esc(d.prog)}<small>${esc(d.who)}</small></div><div>${esc(d.date)}<small>${esc(d.length)||'Length not stated'}</small></div><button type="button" class="add" data-add="${d.id}" aria-pressed="${cmp.includes(d.id)}" aria-label="Compare ${esc(d.inst)}">${cmp.includes(d.id)?'Added':'Compare'}</button></li>`).join(''):'<li class="none">No entries match. Reset the filters or try another word.</li>';
  $('#more').hidden=cur.length<=shown;$('#more').textContent=`Show more (${cur.length-shown} left)`}
$('#more').onclick=()=>{shown+=60;list()};$('#sort').onchange=list;
$('#dl').onclick=()=>{const c=[['Institution','inst'],['Program','prog'],['Country','country'],['Scope','scope'],['Type','cat'],['Who it covers','who'],['Start','date'],['Format','format'],['Length','length'],['Curriculum','cur'],['Badge','badge'],['Certificate','cert'],['Note','note'],['Source type','src'],['Source URL','url']],q=v=>`"${String(v??'').replace(/"/g,'""')}"`;const b=new Blob(['\ufeff'+[c.map(x=>q(x[0])),...cur.map(d=>c.map(x=>q(d[x[1]])))].map(r=>r.join(',')).join('\r\n')],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ai-literacy-atlas-selection.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};

/* about */
const nS=s=>DATA.filter(d=>d.src===s).length;
$('#about').innerHTML=`<div class="dh"><h2 id="abH" tabindex="-1">Sources and method</h2><button type="button" data-close>Close</button></div><div class="db">
<h3>What is in the atlas</h3><p>AI literacy programs at colleges and universities, aimed at students outside computer science or at faculty. Each entry links to its source. Rows are entries, not institutions: a national policy is one entry, and some institutions appear more than once.</p>
<h3>How it was built</h3><p>The survey began in June 2026 and was updated in August and December 2026. The December update searched by world region and by type of institution, and opened the source pages. It added ${DATA.filter(d=>d.isnew&&d.group!=='policy').length} entries. AI tools did the searching and coding.</p>
<p>In December, the source pages were read again for 18 of the 27 older required entries and 20 of the 26 older student entries. The older educator, graduate, microcredential and vendor entries were not read again.</p>
<h3>What it does not show</h3><ul><li>It is not a census. Programs without a public web page are missing, and searches found more English-language pages than others.</li><li>The United States was searched in more depth than any other country, so counts by country are not rates.</li><li>"Required" is what the source says. It does not show how many students finish or what they learn.</li></ul>
<h3>Who is covered</h3><ul><li><b>All students:</b> one institution or system requires it of every undergraduate or every student.</li><li><b>First-year or entering:</b> required of one entering group.</li><li><b>National or regional policy:</b> a government directs institutions to require or offer it.</li><li><b>One school or college:</b> for example, a law or business school.</li><li><b>Needed for the AI tool:</b> training is compulsory only for people who want the institution's AI tool.</li></ul>
<h3>Sources</h3><p>${nS('Official')} entries link to an institution or government page, ${nS('News')} to a news report and ${nS('Third party')} to a third-party page. Entries based on news or third-party pages are less certain.</p>
<h3>What was coded</h3><p>Topics come from a keyword search of short curriculum descriptions, so they undercount. Delivery, time and start year were coded by hand from the source wording. Map positions are approximate.</p>
<h3>Map</h3><p>Country outlines from Natural Earth through the world-atlas package. Boundaries are a drawing aid and take no position on disputes.</p>
<h3>Frameworks</h3><p>${FW.length} frameworks, each opened at its source. The list favors frameworks written for higher education. The areas in the comparison table were coded from each framework's own headings.</p><h3>Corrections</h3><p>Open an issue at <a href="https://github.com/josebowen/AILiteracy/issues" target="_blank" rel="noopener">github.com/josebowen/AILiteracy</a> with a link to the source.</p><p>No tracking. Nothing you do here leaves your browser.</p></div>`;
const ab=()=>{$('#about').showModal();$('#abH').focus()};$('#aboutBtn').onclick=ab;$('#aboutBtn2').onclick=ab;

/* frameworks */
const FC=[['Understand','How AI works'],['Use','Using AI'],['Evaluate','Evaluating output'],['Create','Creating with AI'],['Ethics','Ethics'],['Society','Society and bias'],['Teach','Teaching']],FA=['All',...uniq(FW.map(f=>f.a))];let fa='All',fs2='';
$('#ledeF').textContent=`${FW.length} frameworks from universities, associations, governments and researchers. See which areas each one names, then open the original.`;
$('#tabF').textContent=`Frameworks (${FW.length})`;
$('#fwKeys').innerHTML=FA.map(a=>`<button type="button" data-a="${a}">${a}</button>`).join('');
$('#fwKeys').onclick=e=>{const b=e.target.closest('button');if(b){fa=b.dataset.a;fw()}};
function fw(){document.querySelectorAll('#fwKeys button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a===fa));
  const L=FW.map((f,i)=>({...f,i})).filter(f=>fa==='All'||f.a===fa),S=fs2?[...L].sort((a,b)=>b.c.includes(fs2)-a.c.includes(fs2)||a.i-b.i):L;
  $('#fwTable').innerHTML=`<thead><tr><th scope="col">Framework</th>${FC.map(([k,n])=>`<th scope="col" ${fs2===k?'aria-sort="descending"':''}><button type="button" data-c="${k}" aria-pressed="${fs2===k}">${n}</button></th>`).join('')}</tr></thead><tbody>${S.map(f=>`<tr><th scope="row"><a href="#fw-${f.i}">${esc(f.n)}</a><small>${esc(f.o.replace(/ \([^)]*\)/g,''))}</small></th>${f.c.length?FC.map(([k,n])=>`<td>${f.c.includes(k)?`<i role="img" aria-label="Names ${n.toLowerCase()}"></i>`:''}</td>`).join(''):`<td colspan="${FC.length}" class="nl">Headings are behind a login</td>`}</tr>`).join('')}</tbody>`;
  $('#fwList').innerHTML=L.map(f=>`<article class="fw" id="fw-${f.i}"><div><h3><a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.n)}</a></h3><p class="by">${esc(f.o)}, ${esc(f.y)}. For: ${esc(f.a.toLowerCase())}.</p>${f.u2?`<p><a href="${esc(f.u2[1])}" target="_blank" rel="noopener">${esc(f.u2[0])}</a></p>`:''}</div><div><p class="k">${esc(f.k)}</p>${f.p.length?`<ul>${f.p.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}<p>${esc(f.t)}</p></div></article>`).join('')}
$('#fwTable').onclick=e=>{const b=e.target.closest('[data-c]');if(b){fs2=fs2===b.dataset.c?'':b.dataset.c;fw()}};fw();
/* views */
function route(first){const h=location.hash.slice(1),f=h==='frameworks'||h.startsWith('fw-');const was=$('#vF').hidden;
  $('#vF').hidden=$('#heroF').hidden=!f;$('#vP').hidden=$('#heroP').hidden=f;if(cmp.length)$('#tray').hidden=f;
  f?($('#tabF').setAttribute('aria-current','page'),$('#tabP').removeAttribute('aria-current')):($('#tabP').setAttribute('aria-current','page'),$('#tabF').removeAttribute('aria-current'));
  document.title=(f?'Frameworks: ':'')+'Higher Ed AI Literacy Atlas';
  if(!f&&!W){size();draw()}if(!f&&(was!==f)&&!first)timeline();
  const t=h&&h!=='top'&&h!=='frameworks'&&document.getElementById(h);if(t)t.scrollIntoView();else if(!first||f)scrollTo(0,0)}
addEventListener('hashchange',()=>route());

function draw(){marks();timeline();matrix();vehicles();topics();list()}
size();draw();match();sync();{const t=$('#timesvg').parentNode;t.scrollLeft=t.scrollWidth}route(true);let rt,lw=innerWidth;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(innerWidth!==lw){lw=innerWidth;size();timeline()}},150)});
window.__demo={DATA,FW,F,set,open,go,toggle,pass,Q,pct};
