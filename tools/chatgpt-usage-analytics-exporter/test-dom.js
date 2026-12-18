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
const requests=[], downloads=[]; let confirmation=false;
const realURL=URL; class MockURL extends realURL { static createObjectURL(blob){downloads.push(blob);return 'blob:mock';} static revokeObjectURL(){} }
const ctx={document:doc,location:{hostname:'chatgpt.com'},Date,Intl,AbortController,setTimeout:(cb,ms)=>ms===15000?0:setTimeout(cb,ms),clearTimeout,URL:MockURL,Blob,console,window:{confirm:()=>confirmation},fetch:async path=>{
 requests.push(path);
 if(path.endsWith('/usage')) return {ok:true,json:async()=>({})};
 if(path.includes('daily-workspace-user-token-usage-breakdown')) return {ok:false,status:400};
 const q=new URL('https://chatgpt.com'+path).searchParams;
 return {ok:true,json:async()=>({data:[{date:q.get('start_date'),totals:{credits:7}}]})};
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
 const btns=panel.querySelectorAll('button');assert.equal(btns.length,5);assert.equal(btns[0].textContent,'全分類 JSON');
 select.value='custom';select.events.change();
 inputs[0].value='2026-10-01';inputs[1].value='2026-11-30';
 // 匯出 JSON：驗證 UI 互動，會使用 Blob mock，不需要實際下載。
 await btns[0].click();
 assert.ok(requests.some(u=>u.includes('start_date=2026-10-01')));
 assert.ok(requests.some(u=>u.includes('end_date=2026-12-01')));
 assert.equal(btns[4].disabled,true);
 const status=panel.querySelectorAll('div').find(x=>x.attrs.role==='status');
 assert.ok(status.textContent.includes('完成'));
 const before=requests.length; assert.equal(btns[3].disabled,true);
 await btns[2].click();assert.equal(requests.length,before);
 confirmation=true;await btns[2].click();assert.ok(requests.length>before);
 const raw=JSON.parse(await downloads[downloads.length-1].text());assert.equal(raw.schema,'haruz.chatgpt-usage-raw.v1');assert.equal(raw.requested_range.days,61);assert.equal(btns[3].disabled,false);
 const after=requests.length;await btns[3].click();assert.equal(requests.length,after);
 const diagnostic=JSON.parse(await downloads[downloads.length-1].text());assert.equal(diagnostic.schema,'haruz.chatgpt-usage-field-diagnostic.v1');assert.ok(!diagnostic.responses.some(x=>'body' in x));
 console.log('PASS private raw confirmation, download, and one-click field diagnostic without further requests');
 console.log('PASS DOM-like simulation: panel mounted, original JSON/CSV buttons preserved, range selected, date inputs, cancel button, fetch path, completion status.');
})().catch(e=>{console.error(e);process.exitCode=1});
