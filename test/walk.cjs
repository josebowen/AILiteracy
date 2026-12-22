const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const out=path.join(__dirname,'out');fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();let fail=0;const ok=(n,c,x='')=>{console.log(c?'PASS':'FAIL',n,x);if(!c)fail++};
for(const [nm,w,h] of [['desk',1600,900],['phone',390,844]]){const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push(m.text()));
 await p.goto('file://'+path.join(__dirname,'..','index.html'));await p.waitForTimeout(700);
 await p.screenshot({path:`${out}/${nm}-top.png`});await p.screenshot({path:`${out}/${nm}-full.png`,fullPage:true});
 ok(nm+' no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const D=await p.evaluate(()=>__demo.DATA.length);ok(nm+' count label',(await p.textContent('#count'))===`${D} of ${D}`,await p.textContent('#count'));
 ok(nm+' map marks',(await p.locator('#mapsvg .mk').count())===await p.evaluate(()=>__demo.DATA.filter(d=>!d.global).length));
 ok(nm+' matrix sums',await p.evaluate(()=>[...document.querySelectorAll('#matrix button')].reduce((a,x)=>a+ +x.textContent,0)===__demo.DATA.filter(d=>d.group!=='policy').length));
 for(let i=0;i<3;i++){await p.click(`[data-lock="${i}"]`)}ok(nm+' guesses reveal',(await p.locator('.res').count())===3,(await p.locator('.g p').allTextContents()).join(' / '));
 await p.click('#zooms button:nth-child(2)');await p.waitForTimeout(900);await p.locator('#map').screenshot({path:`${out}/${nm}-us.png`});
 await p.click('#zooms button:nth-child(4)');await p.waitForTimeout(900);await p.locator('#map').screenshot({path:`${out}/${nm}-asia.png`});await p.click('#zooms button:nth-child(1)');await p.waitForTimeout(800);
 await p.selectOption('#fRegion','Africa');ok(nm+' region filter',(await p.textContent('#count')).startsWith(String(await p.evaluate(()=>__demo.DATA.filter(d=>d.region==='Africa').length))+' of'));await p.click('#reset');
 await p.fill('#fText','cornell');await p.waitForTimeout(300);ok(nm+' search',(await p.locator('#list li').count())>=2,await p.textContent('#count'));await p.click('#reset');
 await p.locator('#timesvg .mk').first().click();ok(nm+' card opens',await p.evaluate(()=>document.querySelector('#card').open));await p.waitForTimeout(150);await p.screenshot({path:`${out}/${nm}-card.png`});await p.click('#card [data-close]');
 await p.click('#matrix button >> nth=1');const n=+(await p.locator('#matrix button[aria-pressed=true]').textContent());ok(nm+' matrix cell filters list',(await p.textContent('#count')).startsWith(n+' of'));await p.click('#reset');
 await p.locator('#topicchart .tr').nth(3).click();ok(nm+' topic filter',await p.evaluate(()=>!!__demo.F.topic));await p.click('#reset');
 await p.locator('#matchform input[value="some"]').check({force:true});ok(nm+' match list',(await p.locator('#matchout li').count())===6);await p.locator('#match').screenshot({path:`${out}/${nm}-match.png`});
 for(let i=0;i<3;i++)await p.locator('#list .add').nth(i).click();await p.click('#cmpBtn');ok(nm+' compare',(await p.locator('#cmp thead th').count())===4);await p.screenshot({path:`${out}/${nm}-cmp.png`});await p.click('#cmp [data-close]');await p.click('#cmpClear');
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#dl')]);const t=fs.readFileSync(await dl.path(),'utf8');ok(nm+' csv rows',t.split('\r\n').length===D+1);
 await p.click('#tabF');await p.waitForTimeout(400);ok(nm+' frameworks view',await p.evaluate(()=>!document.querySelector('#vF').hidden&&document.querySelector('#vP').hidden&&document.querySelectorAll('.fw').length===__demo.FW.length));ok(nm+' frameworks no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.screenshot({path:`${out}/${nm}-fw.png`,fullPage:true});await p.click('#fwKeys button:nth-child(3)');ok(nm+' audience filter',(await p.locator('.fw').count())<17);await p.click('#fwKeys button:nth-child(1)');await p.click('#fwTable [data-c="Society"]');ok(nm+' area sort',(await p.locator('#fwTable tbody tr:first-child i').count())>0);await p.click('#fwTable tbody a >> nth=5');await p.waitForTimeout(200);ok(nm+' jump to framework',await p.evaluate(()=>location.hash.startsWith('#fw-')&&!document.querySelector('#vF').hidden));
 await p.click('#tabP');await p.waitForTimeout(300);ok(nm+' back to programs',await p.evaluate(()=>!document.querySelector('#vP').hidden&&document.querySelectorAll('#mapsvg .mk').length>200));
 {const q=await b.newPage({viewport:{width:w,height:h}});await q.goto('file://'+path.join(__dirname,'..','index.html')+'#frameworks');await q.waitForTimeout(400);ok(nm+' deep link',await q.evaluate(()=>!document.querySelector('#vF').hidden));await q.click('#tabP');await q.waitForTimeout(600);ok(nm+' map draws after deep link',await q.evaluate(()=>document.querySelectorAll('#mapsvg .mk').length>200));await q.close()}
 await p.click('#aboutBtn');await p.screenshot({path:`${out}/${nm}-about.png`});await p.click('#about [data-close]');
 const vis=await p.evaluate(()=>document.body.innerText);ok(nm+' no long dashes on page',!/[\u2013\u2014]/.test(vis),(vis.match(/.{20}[\u2013\u2014].{20}/)||[''])[0]);
 ok(nm+' zero page errors',!errs.length,errs.join('|'));await p.close()}
await b.close();console.log(fail?fail+' FAILED':'ALL PASS');process.exit(fail?1:0)})();
