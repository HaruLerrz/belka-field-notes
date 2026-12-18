// Offline-only inspector. Never sends requests or copies HAR headers/cookies/raw bodies.
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const source=fs.readFileSync(path.join(__dirname,'chatgpt-usage-analytics-exporter.user.js'),'utf8');
const ctx={document:{body:null,addEventListener(){}},URL,console};
vm.runInNewContext(source.replace('  if (document.body) mount();','  globalThis.inspector={safeRequest,safeError,responseShape};\n  if (document.body) mount();'),ctx);
const {safeRequest,safeError,responseShape}=ctx.inspector;
function examine(input) {
  const isHar=Array.isArray(input?.log?.entries);
  const entries=isHar?input.log.entries:input?.responses;
  if(!Array.isArray(entries))throw Error('Expected PRIVATE_RAW JSON or Firefox HAR');
  const requests=[];let omitted=0, unknownEndpoints=0;
  for(const e of entries){
    const url=isHar?e.request?.url:e.path;
    if(typeof url!=='string'){omitted++;continue;}
    let u;try{u=new URL(url,'https://chatgpt.com');}catch(_){omitted++;continue;}
    if(u.origin!=='https://chatgpt.com'||!u.pathname.startsWith('/backend-api/')||!/(?:usage|analytics|quota|rate-limit|rate_limit)/i.test(u.pathname)){omitted++;continue;}
    const request=safeRequest(url);
    if(!request){omitted++;continue;}
    if(request.endpoint.startsWith('['))unknownEndpoints++;
    const status=isHar?e.response?.status:e.http_status;
    let body, body_status='unavailable';
    try{
      if(isHar){
        const c=e.response?.content;
        if(typeof c?.text==='string'){
          body=JSON.parse(c.encoding==='base64'?Buffer.from(c.text,'base64').toString('utf8'):c.text);body_status='json';
        }
      }else if(Object.hasOwn(e,'body')){body=e.body;body_status='json';}
      else if(typeof e.body_json_text==='string'){body=JSON.parse(e.body_json_text);body_status='json';}
    }catch(_){body_status='not_parseable_json';}
    requests.push({request,method:isHar?(e.request?.method==='GET'?'GET':'non_GET_redacted'):'GET',
      http_status:Number.isInteger(status)&&status>=0&&status<=599?status:null,body_status,
      error_diagnostic:status>=400?safeError(body):null,shape:responseShape(body)});
  }
  return {schema:'haruz.chatgpt-network-evidence.v1',input_kind:isHar?'har':'private_raw',matched_requests:requests.length,omitted_entries:omitted,unrecognized_endpoint_count:unknownEndpoints,requests,
    note:'僅保留固定欄位、參數、代碼與訊息模板；不含 HTTP 標頭、Cookie、帳號 ID 或原始本文。未知路徑、參數與文字遮罩；請本機人工核對是否為新端點。HAR 若沒有本文，不能判斷錯誤原因。'};
}
module.exports={examine};
if(require.main===module){
  try{
    if(process.argv.length!==4)throw Error('Usage: node inspect-evidence.js INPUT.json OUTPUT.json');
    if(path.resolve(process.argv[2])===path.resolve(process.argv[3]))throw Error('Output must differ from input');
    const report=examine(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
    fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log('Saved filtered diagnostic, '+report.matched_requests+' matching requests. Review before sharing.');
  }catch(e){console.error('Inspector failed: input must be readable JSON and output must not exist.');process.exitCode=1;}
}
