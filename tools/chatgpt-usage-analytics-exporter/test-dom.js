const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const src=fs.readFileSync(__dirname+'/chatgpt-usage-analytics-exporter.user.js','utf8');
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.attrs={};this.events={};this.textContent='';this.value='';this.disabled=false;this.parent=null;}
 append(...items){items.forEach(x=>this.appendChild(x));}
 appendChild(x){x.parent=this;this.children.push(x);if(this.tagName==='select'&&this.children.length===1)this.value=x.value;return x;}
 addEventListener(n,cb){this.events[n]=cb;}
 setAttribute(k,v){this.attrs[k]=v;}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this);}
 async click(){await this.events.click?.();}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tagName===tag?[x]:[]),...x.querySelectorAll(tag)]);}
}
const doc={body:new Element('body'),createElement:tag=>new Element(tag),getElementById(id){return this.body.querySelectorAll('div').find(x=>x.id===id)||null}};
const requests=[], downloads=[]; let confirmation=false, holdNext=false, releaseFetch;
const realURL=URL; class MockURL extends realURL { static createObjectURL(blob){downloads.push(blob);return 'blob:mock';} static revokeObjectURL(){} }
const ctx={document:doc,location:{hostname:'chatgpt.com'},Date,Intl,AbortController,setTimeout:(cb,ms)=>ms===15000?0:setTimeout(cb,ms),clearTimeout,URL:MockURL,Blob,console,window:{confirm:()=>confirmation},fetch:async path=>{
 requests.push(path);
 if(holdNext){holdNext=false;await new Promise(resolve=>{releaseFetch=resolve;});}
 if(path.endsWith('/usage')) return {ok:true,status:200,text:async()=> '{}'};
 if(path.includes('daily-workspace-user-token-usage-breakdown')) return {ok:false,status:400,text:async()=> '{}'};
 const q=new URL('https://chatgpt.com'+path).searchParams;
 return {ok:true,status:200,text:async()=>JSON.stringify({data:[{date:q.get('start_date'),totals:{credits:7}}]})};
}};
vm.runInNewContext(src,ctx);
(async()=>{
 const panel=doc.getElementById('haruz-usage-exporter');assert.ok(panel);
 const select=panel.querySelectorAll('select')[0];assert.equal(select.value,'recent');
 const inputs=panel.querySelectorAll('input');assert.equal(inputs.length,2);
 assert.deepEqual(select.children.map(x=>x.value),['recent','custom','all']);
 assert.equal(select.children[0].textContent,'最近 45 天');
 const end=new Date();const start=new Date(end);start.setDate(start.getDate()-44);
 const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 assert.equal(inputs[0].value,day(start));assert.equal(inputs[1].value,day(end));
 const body=doc.getElementById('haruz-usage-exporter-body');assert.ok(body);
 const [toggle,...btns]=panel.querySelectorAll('button');assert.equal(btns.length,5);assert.equal(btns[0].textContent,'全分類 JSON');
 assert.equal(toggle.textContent,'−');assert.equal(toggle.attrs['aria-label'],'最小化用量匯出');assert.equal(toggle.attrs['aria-expanded'],'true');
 assert.equal(toggle.attrs['aria-controls'],body.id);assert.equal(body.style.display,'block');
 assert.equal(requests.length,0); await toggle.click(); assert.equal(body.style.display,'none');
 assert.equal(toggle.textContent,'+');assert.equal(toggle.attrs['aria-label'],'展開用量匯出');assert.equal(toggle.attrs['aria-expanded'],'false');
 await toggle.click(); assert.equal(body.style.display,'block');assert.equal(requests.length,0);
 select.value='custom';select.events.change();
 inputs[0].value='2026-10-01';inputs[1].value='2026-11-30';
 // 匯出 JSON：驗證 UI 互動，會使用 Blob mock，不需要實際下載。
 await toggle.click();await toggle.click();assert.equal(select.value,'custom');
 assert.equal(inputs[0].value,'2026-10-01');assert.equal(inputs[1].value,'2026-11-30');
 holdNext=true;const pending=btns[0].click();
 assert.equal(toggle.disabled,false);assert.equal(btns[0].disabled,true);assert.equal(btns[4].disabled,false);
 assert.equal(typeof releaseFetch,'function');
 const inFlight=requests.length;await toggle.click();assert.equal(body.style.display,'none');
 assert.equal(toggle.textContent,'+');assert.ok(panel.querySelectorAll('div').some(x=>x.textContent==='讀取中'&&x.style.display==='block'));assert.equal(requests.length,inFlight);
 await toggle.click();assert.equal(btns[4].disabled,false);assert.equal(body.style.display,'block');
 await toggle.click();releaseFetch();await pending;
 assert.equal(body.style.display,'none');assert.equal(toggle.textContent,'+');assert.equal(toggle.attrs['aria-label'],'展開用量匯出');
 assert.ok(toggle.title.includes('完成'));assert.equal(btns[0].disabled,false);await toggle.click();
 assert.equal(body.style.display,'block');assert.equal(select.value,'custom');
 assert.equal(inputs[0].value,'2026-10-01');assert.equal(inputs[1].value,'2026-11-30');
 assert.ok(requests.some(u=>u.includes('start_date=2026-10-01')));
 assert.ok(requests.some(u=>u.includes('end_date=2026-12-01')));
 assert.equal(btns[4].disabled,true);
 const status=panel.querySelectorAll('div').find(x=>x.attrs.role==='status');
 assert.ok(status.textContent.includes('完成'));
 const before=requests.length; assert.equal(btns[3].disabled,true);
 await btns[2].click();assert.equal(requests.length,before);
 confirmation=true;await btns[2].click();assert.ok(requests.length>before);
 const raw=JSON.parse(await downloads[downloads.length-1].text());assert.equal(raw.schema,'haruz.chatgpt-usage-raw.v1');assert.equal(raw.requested_range.days,61);assert.equal(btns[3].disabled,false);
 await toggle.click();await toggle.click();assert.equal(btns[3].disabled,false);
 const after=requests.length;await btns[3].click();assert.equal(requests.length,after);
 const diagnostic=JSON.parse(await downloads[downloads.length-1].text());assert.equal(diagnostic.schema,'haruz.chatgpt-usage-field-diagnostic.v1');assert.ok(!diagnostic.responses.some(x=>'body' in x));
 // Cancellation remains operable after a minimize/restore cycle.
 holdNext=true; const priorDownloads=downloads.length; const cancelling=btns[0].click();
 await toggle.click();await toggle.click();assert.equal(btns[4].disabled,false);
 await btns[4].click();releaseFetch();await cancelling;
 assert.equal(downloads.length,priorDownloads);assert.equal(btns[0].disabled,false);
 assert.equal(btns[4].disabled,true);assert.equal(toggle.disabled,false);assert.ok(status.textContent.includes('已取消'));
 console.log('PASS minimize/restore while idle and busy, no extra requests, preserved dates, cancellation, completion and diagnostic unlock');
 console.log('PASS private raw confirmation, download, and one-click field diagnostic without further requests');
 console.log('PASS DOM-like simulation: panel mounted, original JSON/CSV buttons preserved, range selected, date inputs, cancel button, fetch path, completion status.');
})().catch(e=>{console.error(e);process.exitCode=1});
