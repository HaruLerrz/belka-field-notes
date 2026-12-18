const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname,'chatgpt-usage-analytics-exporter.user.js'),'utf8');
function harness(fetchFn) {
  const script = src.replace('  if (document.body) mount();', `  globalThis.__test = {chooseRange,splitDates,dayAt,dayNumber,mergeChunk,coverage,clean,flatten,quotas,quotaSnapshot,csvFromReport,collect,setMode(mode,start,end){rangeSelect={value:mode};startInput={value:start};endInput={value:end};abortController=new AbortController();cancelled=false;}};\n  if (document.body) mount();`);
  const ctx={ location:{hostname:'chatgpt.com'}, document:{body:null, addEventListener(){},getElementById(){return null}},fetch:fetchFn, AbortController, Date, Intl, URL, Blob, setTimeout, clearTimeout, console};
  vm.runInNewContext(script, ctx);
  return ctx.__test;
}
async function test() {
  let fetchCalls = [];
  const res=(status,data)=>({ok:status===200,status,text:async()=>JSON.stringify(data)});
  const api=async(path)=>{
    fetchCalls.push(path);
    if (path.endsWith('/usage')) return res(200, {plan_type:'plus',rate_limit:{primary_window:{limit_window_seconds:18000,reset_at:1790000000,used_percent:20},unexpected_private:'dropme'}, access_token:'SHOULD_NOT_LEAK'});
    const u=new URL('https://chatgpt.com'+path);
    const a=u.searchParams.get('start_date');
    const b=u.searchParams.get('end_date');
    if (path.includes('daily-workspace-user-token-usage-breakdown')) return res(400,{error:'unsupported'});
    if (path.includes('daily-plugin-usage-metrics')) return res(503,{error:'unavailable'});
    if (path.includes('daily-skill-usage-metrics')) return res(200,{data:[]});
    const d={date:a,totals:{credits:3,turns:2,text_output_tokens:123},models:[{model:'gpt-6',credits:0}],access_token:'SECRET'};
    if (path.includes('daily-token-usage-breakdown')) return res(200,{data:[{date:a,models:[{model:'gpt-6',credits:70}]},{date:b,totals:{credits:999}}]});
    if (path.includes('daily-workspace-usage-counts')) return res(200,{data:[d]});
    return res(404,{});
  };
  const t=harness(api); t.setMode('recent');
  assert.equal(t.chooseRange(new Date('2026-12-17T03:00:00Z')).days,45);
  t.setMode('custom','2026-10-01','2026-11-30');
  const r=t.chooseRange(new Date('2026-12-17T03:00:00Z'));
  assert.equal(r.start,'2026-10-01'); assert.equal(r.exclusive,'2026-12-01'); assert.equal(r.days,61);
  const chunks=t.splitDates(r.start,r.exclusive);
  assert.equal(chunks.length,3);
  assert.equal(chunks[0].start,'2026-11-30');
  const report=await t.collect();
  assert.equal(report.daily_usage.length,3);
  assert.ok(Object.values(report.diagnostics.source_coverage).every(x=>x.exported_date_count_verified===true));
  assert.equal(report.daily_category_shares.length,3);
  assert.equal(report.daily_skill_activity.length,0);
  assert.equal(report.daily_model_tokens.length,0);
  assert.equal(report.diagnostics.source_coverage.category_shares.out_of_range_rows_filtered,3);
  assert.equal(report.diagnostics.source_coverage.counts.earliest_date,'2026-10-01');
  assert.equal(report.diagnostics.source_coverage.counts.latest_date,'2026-11-30');
  assert.equal(report.diagnostics.source_coverage.counts.dates_without_record_count,58);
  assert.equal(report.diagnostics.source_coverage.model_token_details.unattempted_chunks,3);
  assert.equal(report.quota_snapshot.filtered_original_fields.plan_type,'plus');
  assert.ok(!JSON.stringify(report).includes('SHOULD_NOT_LEAK'));
  assert.ok(!JSON.stringify(report).includes('SECRET'));
  assert.equal(report.diagnostics.partial_data,true);
  const csv=t.csvFromReport(report);
  assert.ok(csv.startsWith('\ufeff"date","source","dimension","category","metric","value"\r\n'));
  assert.equal(csv.split('\r\n').length,report.rows.length+2);
  assert.ok(report.rows.some(x=>x.source==='daily_usage'&&x.metric==='credits'&&x.value===3));
  assert.ok(report.rows.some(x=>x.source==='daily_category_shares'&&x.metric==='credits'&&x.value===70));
  assert.ok(!report.rows.some(x=>x.value===999));
  if (process.argv.includes('--write-fixtures')) {
    fs.writeFileSync(path.join(__dirname,'synthetic_report.json'),JSON.stringify(report,null,2)+'\n');
    fs.writeFileSync(path.join(__dirname,'synthetic_report.csv'),csv);
  }
  console.log('PASS target Oct-Nov 2026: 61 days, 3 chunks; fetched date endpoints validated');
  console.log('PASS sanitized raw quota snapshot, whitelist, preserved model percent vs absolute credits');
  console.log('PASS synthetic HTTP400, HTTP503, empty day source, exclusive upper-bound leak, gap diagnostics, CSV row count');
  const state={byDate:new Map(),requested_chunks:2,successful_chunks:0,success_segments:[],failed_segments:[],unattempted_segments:[],rows_returned:0,duplicate_rows:0,conflicting_rows:0,conflict_dates:[],invalid_date_rows:0,out_of_range_rows:0};
  const chunk={start:'2026-10-01',end_exclusive:'2026-10-03'};
  t.mergeChunk(state,chunk,{data:[{date:'2026-10-01',totals:{credits:5}},{date:'2026-10-03',totals:{credits:100}}]});
  t.mergeChunk(state,chunk,{data:[{date:'2026-10-01',totals:{credits:6}}]});
  assert.equal(state.byDate.size,1); assert.equal(state.duplicate_rows,1); assert.equal(state.conflicting_rows,1);
  assert.equal(state.out_of_range_rows,1);
  const c=t.coverage(state,'2026-10-01','2026-10-03');
  assert.equal(c.dates_without_record_count,1);
  console.log('PASS duplicate/conflict retention and out-of-range filtering');
  t.setMode('all'); const all=t.chooseRange(new Date('2026-12-17T06:00:00Z'));
  assert.equal(all.start,'2022-11-30'); assert.equal(all.last,'2026-12-17');
  assert.ok(t.splitDates(all.start,all.exclusive).length>=49);
  t.setMode('custom','2026-11-30','2026-10-01'); assert.throws(()=>t.chooseRange(new Date()),/起始日期/);
  t.setMode('custom','2026-02-30','2026-03-01'); assert.throws(()=>t.chooseRange(new Date()),/無效日期/);
  console.log('PASS all-history range generation and custom date validation');
  // 長區間 400，但縮成 15 天後成功；必須保留兩段資料。
  const splitter = harness(async (url) => {
    if (url.endsWith('/usage')) return res(200,{});
    if (url.includes('daily-workspace-user-token-usage-breakdown')) return res(400,{});
    const q = new URL('https://chatgpt.com'+url).searchParams;
    const days=(Date.parse(q.get('end_date'))-Date.parse(q.get('start_date')))/86400000;
    if (url.includes('daily-workspace-usage-counts') && days>15) return res(400,{});
    return res(200,{data:[{date:q.get('start_date'),totals:{credits:8}}]});
  });
  splitter.setMode('custom','2026-10-01','2026-10-30');
  const splitReport = await splitter.collect();
  assert.equal(splitReport.daily_usage.length,2);
  assert.equal(splitReport.diagnostics.source_coverage.counts.failed_chunks,0);
  assert.equal(splitReport.diagnostics.source_coverage.counts.successful_chunks,2);
  console.log('PASS automatic 30-day HTTP400 fallback into 15-day chunks');
  // quota 成功但所有每日來源拒絕，不能把「零」匯出成用量結論。
  const unavailable=harness(async(url)=>url.endsWith('/usage')?res(200,{}):res(400,{}));
  unavailable.setMode('custom','2026-10-01','2026-11-30');
  await assert.rejects(unavailable.collect(),/沒有任何每日來源成功取得/);
  console.log('PASS quota-only success refuses empty daily export');
  const permission=harness(async(url)=>{
    if(url.endsWith('/usage'))return res(200,{});
    if(url.includes('daily-workspace-usage-counts')) {
      const q=new URL('https://chatgpt.com'+url).searchParams;
      return res(200,{data:[{date:q.get('start_date'),totals:{credits:2}}]});
    }
    return res(403,{});
  });
  permission.setMode('custom','2026-10-01','2026-11-30');
  const permitted=await permission.collect();
  assert.equal(permitted.daily_usage.length,3);
  assert.equal(permitted.diagnostics.source_coverage.category_shares.unattempted_chunks,2);
  assert.ok(permitted.diagnostics.failed_sources.some(x=>x.includes('HTTP 403')));
  console.log('PASS HTTP403 partial source failure preserves successful counts');
  console.log('SUMMARY 10 scenario groups passed');
}
test().catch(e=>{console.error(e); process.exitCode=1});
