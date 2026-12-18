'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {examine}=require('./inspect-evidence');
const src=fs.readFileSync(__dirname+'/chatgpt-usage-analytics-exporter.user.js','utf8');
const model='daily-workspace-user-token-usage-breakdown';
const secret='PRIVATE_ACCOUNT_AND_TOKEN_123';
const res=(status,data)=>({ok:status===200,status,text:async()=>JSON.stringify(data)});
function harness(modelApi,otherApi){
  const calls=[];
  const ctx={document:{body:null,addEventListener(){},getElementById(){return null}},location:{hostname:'chatgpt.com'},URL,AbortController,Date,Intl,console,setTimeout,clearTimeout,
    fetch:async p=>{calls.push(p);const u=new URL(p,'https://chatgpt.com');if(p.includes(model))return modelApi(u);if(p.endsWith('/usage'))return res(200,{});if(otherApi)return otherApi(u);return res(200,{data:[]});}};
  vm.runInNewContext(src.replace('  if (document.body) mount();','  globalThis.t={collect,set(){rangeSelect={value:"custom"};startInput={value:"2026-10-01"};endInput={value:"2026-11-30"};abortController=new AbortController();}};\n  if (document.body) mount();'),ctx);
  ctx.t.set();return {calls,...ctx.t};
}
(async()=>{
  const unknown=harness(()=>res(400,{error:{code:secret,message:'Error for '+secret,account_id:secret}}));
  let r=await unknown.collect(),c=r.diagnostics.source_coverage.model_token_details;
  assert.equal(unknown.calls.filter(p=>p.includes(model)).length,1);
  assert.equal(c.source_status,'probe_failed_unverified');assert.equal(c.confirmed_unsupported,false);assert.equal(c.unattempted_chunks,3);
  assert.ok(!JSON.stringify(r).includes(secret));assert.equal(c.probe_results[0].error_diagnostic.unrecognized_code_redacted,true);
  // 2026-12-18 實機確認的固定訊息；不可誤判全平台不支援，不複製帳戶欄位。
  const workspace=harness(()=>res(400,{detail:'No active workspace found for the current account.',account_id:secret}));
  r=await workspace.collect();c=r.diagnostics.source_coverage.model_token_details;
  assert.equal(c.source_status,'workspace_unavailable_current_account');
  assert.equal(c.confirmed_unsupported,false);assert.equal(c.probe_results[0].failure_reason,'no_active_workspace');
  assert.equal(c.probe_results[0].error_diagnostic.error_code,null);
  assert.equal(c.probe_results[0].error_diagnostic.no_active_workspace,true);
  assert.equal(c.probe_results[0].error_diagnostic.error_message,'No active workspace found for the current account.');
  assert.equal(workspace.calls.filter(p=>p.includes(model)).length,1);assert.equal(c.unattempted_chunks,3);
  assert.ok(!JSON.stringify(r).includes(secret));
  const audited=examine({responses:[{path:'/backend-api/wham/usage/'+model,http_status:400,body:{detail:'No active workspace found for the current account.',account_id:secret}}]});
  assert.equal(audited.requests[0].error_diagnostic.no_active_workspace,true);assert.ok(!JSON.stringify(audited).includes(secret));
  const workspaceAndParam=harness(()=>res(400,{detail:'No active workspace found for the current account.',error:{code:'unknown_parameter',param:'group_by'}}));
  r=await workspaceAndParam.collect();assert.equal(workspaceAndParam.calls.filter(p=>p.includes(model)).length,1);
  assert.equal(r.diagnostics.source_coverage.model_token_details.source_status,'workspace_unavailable_current_account');
  const recovered=harness(u=>u.searchParams.has('group_by')?res(400,{error:{code:'unknown_parameter',param:'group_by',message:'Unknown parameter: group_by'}}):res(200,{data:[{date:u.searchParams.get('start_date'),models:[{model:'gpt-test',reasoning_effort:'high',input_tokens:12,output_tokens:4}]}]}));
  r=await recovered.collect();c=r.diagnostics.source_coverage.model_token_details;
  assert.equal(c.source_status,'model_token_records_observed');assert.equal(c.model_token_evidence.model_token_rows,3);
  assert.equal(c.probe_results.length,2);assert.equal(recovered.calls.filter(p=>p.includes(model)).length,4);
  assert.equal(r.daily_model_tokens.length,3);assert.ok(r.rows.some(x=>x.source==='daily_model_tokens'&&x.metric==='input_tokens'&&x.value===12));
  const unsupported=harness(()=>res(400,{error:{code:'endpoint_not_supported',message:'Unavailable '+secret}}));
  r=await unsupported.collect();c=r.diagnostics.source_coverage.model_token_details;assert.equal(c.confirmed_unsupported,true);
  const forbidden=harness(()=>res(403,{error:{code:'endpoint_not_supported',param:'group_by'}}));
  r=await forbidden.collect();c=r.diagnostics.source_coverage.model_token_details;assert.equal(c.source_status,'access_denied');assert.equal(forbidden.calls.filter(p=>p.includes(model)).length,1);
  const empty=harness(()=>res(200,{data:[]}));
  r=await empty.collect();c=r.diagnostics.source_coverage.model_token_details;assert.equal(c.empty_segments.length,3);assert.equal(c.source_status,'success_no_in_range_records');
  const shape=harness(()=>res(200,{unexpected:[]}));
  r=await shape.collect();c=r.diagnostics.source_coverage.model_token_details;assert.equal(c.probe_results[0].failure_reason,'unexpected_response_shape');assert.equal(c.probe_results[0].http_status,200);
  const dateOnly=harness(u=>res(200,{data:[{date:u.searchParams.get('start_date'),totals:{input_tokens:1},models:[{model:'gpt-test',credits:10}]}]}));
  r=await dateOnly.collect();c=r.diagnostics.source_coverage.model_token_details;assert.equal(c.source_status,'success_without_confirmed_model_token_metrics');
  let n=0;
  const segment=harness(u=>++n===1?res(200,{data:[]}):res(400,{}));
  r=await segment.collect();c=r.diagnostics.source_coverage.model_token_details;assert.equal(c.failed_chunks,1);assert.equal(c.unattempted_chunks,1);assert.equal(n,2);
  const h=examine({log:{entries:[{request:{url:'https://chatgpt.com/backend-api/wham/usage/'+model+'?group_by=day&account_id='+secret,headers:[{name:'Authorization',value:secret}],method:'GET'},response:{status:400,content:{text:JSON.stringify({error:{code:'unknown_parameter',param:'group_by',message:'Unknown parameter: group_by',account_id:secret}})}}},{request:{url:'https://chatgpt.com/backend-api/usage/'+secret,method:'GET'},response:{status:200,content:{text:'{}'}}}]}});
  assert.equal(h.matched_requests,2);assert.equal(h.unrecognized_endpoint_count,1);assert.ok(h.requests[0].error_diagnostic.group_by_rejected);assert.ok(!JSON.stringify(h).includes(secret));
  const raw=examine({responses:[{path:'/backend-api/wham/usage/'+model,http_status:400,body:{error:{message:secret}}}]});assert.equal(raw.matched_requests,1);assert.ok(!JSON.stringify(raw).includes(secret));
  // 26,000 單層資料列只需走訪一次；重複掃描會誤觸 50,000 個物件的上限。
  const records=Array.from({length:26000},()=>({date:'2026-12-18',model:'gpt-test',input_tokens:1}));
  const big=examine({responses:[{path:'/backend-api/wham/usage/'+model,http_status:200,body:{data:records,metadata:{reasoning_effort:'high'}}}]}).requests[0].shape;
  assert.equal(big.data_rows,26000);assert.equal(big.dated_rows,26000);assert.equal(big.model_token_rows,26000);
  assert.equal(big.scan_truncated,false);assert.equal(big.reasoning_dimension_seen,true);
  assert.ok(big.known_fields.includes('data'));assert.ok(big.token_metric_names.includes('input_tokens'));
  const oversized=examine({responses:[{path:'/backend-api/wham/usage/'+model,http_status:200,body:{data:Array.from({length:50001},()=>({date:'2026-12-18',model:'gpt-test',input_tokens:1}))}}]}).requests[0].shape;
  assert.equal(oversized.scan_truncated,true);
  console.log('PASS single-pass response shape preserves metadata and detects the actual scan ceiling');
  console.log('PASS bounded compatibility, generic 400, explicit unsupported, permission denial, confirmed parameter rejection, successful model records, empty vs malformed, segment failure, redaction, offline HAR/raw');
})().catch(e=>{console.error(e);process.exitCode=1});
