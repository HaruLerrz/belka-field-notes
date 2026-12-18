// ==UserScript==
// @name         ChatGPT Usage Analytics Exporter（繁體中文）
// @namespace    https://haruz.art/
// @version      1.3.5
// @description  依自訂日期或全部歷史匯出 ChatGPT 用量分析、Token、Credits、工具活動及額度資訊（JSON/CSV）。
// @author       Haruz & ChatGPT
// @match        https://chatgpt.com/settings/usage*
// @match        https://chatgpt.com/codex/cloud/settings/analytics*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // 僅在按下匯出時發出同源請求；一般匯出依欄位白名單整理。
  const DAYS = 45;
  const HISTORY_START = '2022-11-30'; // ChatGPT 對外推出日；僅作全歷史查詢起點。
  const CHUNK_DAYS = 30; // 分批降低 API 長範圍查詢不相容風險。
  const PREFIX = '/backend-api/wham';
  const MAX_ROWS = 500000;
  const MAX_DEPTH = 8;
  const METRIC_NAMES = new Set([
    'credits', 'estimated_credits', 'on_demand_credits', 'used_credits',
    'turns', 'threads', 'messages', 'users', 'count', 'total', 'value',
    'percent', 'percentage', 'share', 'rate', 'balance', 'remaining', 'used', 'limit',
    'uncached_text_input_tokens', 'cached_text_input_tokens', 'text_output_tokens',
    'text_total_tokens', 'input_tokens', 'output_tokens', 'total_tokens',
    'reasoning_tokens', 'cached_input_tokens', 'uncached_input_tokens',
    'premium_tokens', 'usage', 'token_count', 'turn_count',
  ]);
  const DIMENSIONS = new Set([
    'model', 'model_id', 'client', 'client_id', 'feature', 'mode', 'surface',
    'product_surface', 'reasoning_effort', 'reasoning', 'effort', 'speed',
    'thread_source', 'turn_trigger', 'source', 'token_type', 'category',
    'plugin', 'plugin_name', 'skill', 'skill_name', 'tool', 'tool_name',
    'date', 'start_date', 'end_date',
  ]);
  const CONTAINERS = new Set([
    'data', 'totals', 'clients', 'models', 'groups', 'dimensions', 'attribution',
    'product_surface_usage_values', 'model_usage_values', 'client_usage_values',
    'reasoning_effort_usage_values', 'speed_usage_values', 'mode_usage_values',
    'premium_usage_values', 'feature_usage_values', 'thread_source_usage_values',
    'turn_trigger_usage_values', 'tokens', 'metrics', 'breakdown', 'breakdowns',
  ]);
  const PROHIBITED = /auth|token[._-]?id|access[._-]?token|bearer|session|cookie|secret|password|\bemail\b|\bphone\b|account|organization|profile|conversation|thread[._-]?id|message[._-]?id|user[._-]?id|prompt|content|title|url|ip[._-]?address/i;
  const dateRE = /^\d{4}-\d{2}-\d{2}$/;
  const mapKeyRE = /^[\p{L}\p{N}_.: /+\-]{1,100}$/u;

  const pad2 = (n) => String(n).padStart(2, '0');
  const localDay = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const stamp = (d) => `${localDay(d)}_${pad2(d.getHours())}-${pad2(d.getMinutes())}-${pad2(d.getSeconds())}`;
  function shiftDay(d, count) {
    const n = new Date(d);
    n.setDate(n.getDate() + count);
    return n;
  }
  function numericField(key) {
    return METRIC_NAMES.has(key) || /(?:_tokens|_credits|_counts|_percent|_percentage|_total|_turns|_usage|_micros|_count)$/.test(key);
  }
  function nestedField(key) {
    return CONTAINERS.has(key) || /(?:_usage_values|_by_surface|_by_model|_by_client|_by_reasoning|_by_effort|_by_speed|_by_feature|_by_mode|_by_source|_breakdown|_breakdowns)$/.test(key);
  }
  function validString(key, str) {
    if (!DIMENSIONS.has(key) || typeof str !== 'string' || str.length > 160) return false;
    return key === 'date' || key === 'start_date' || key === 'end_date' ? dateRE.test(str) : true;
  }
  function clean(value, depth = 0, inNumericMap = false) {
    if (depth > MAX_DEPTH || value === null || typeof value !== 'object') return undefined;
    if (Array.isArray(value)) {
      return value.slice(0, MAX_ROWS).map((item) => clean(item, depth + 1, false)).filter((x) => x !== undefined);
    }
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (PROHIBITED.test(key)) continue;
      if (typeof item === 'number' && Number.isFinite(item)) {
        if (numericField(key) || (inNumericMap && mapKeyRE.test(key))) result[key] = item;
      } else if (validString(key, item)) {
        result[key] = item;
      } else if (item && typeof item === 'object' && nestedField(key)) {
        const child = clean(item, depth + 1, !Array.isArray(item));
        if (child !== undefined) result[key] = child;
      } else if (inNumericMap && item && typeof item === 'object' && mapKeyRE.test(key)) {
        const child = clean(item, depth + 1, true);
        if (child !== undefined) result[key] = child;
      }
    }
    return result;
  }
  function quotas(source) {
    const windows = [];
    const seen = new WeakSet();
    const fields = ['limit_window_seconds', 'reset_at', 'used_percent', 'remaining_percent', 'limit', 'used', 'remaining'];
    function visit(node, path, depth) {
      if (!node || typeof node !== 'object' || depth > 7 || seen.has(node)) return;
      seen.add(node);
      if (!Array.isArray(node) && Number.isFinite(node.limit_window_seconds) && Number.isFinite(node.reset_at)) {
        const w = { path };
        for (const field of fields) if (Number.isFinite(node[field])) w[field] = node[field];
        if (Number.isFinite(w.reset_at) && Number.isFinite(new Date(w.reset_at * 1000).getTime())) w.reset_at_iso = new Date(w.reset_at * 1000).toISOString();
        windows.push(w);
      }
      for (const [key, child] of Object.entries(node)) {
        if (PROHIBITED.test(key)) continue;
        if (/^\d+$/.test(key) || /rate|limit|primary|secondary|weekly|window|additional|codex|spark|usage/i.test(key)) {
          visit(child, `${path}.${key}`, depth + 1);
        }
      }
    }
    visit(source?.rate_limit || {}, 'rate_limit', 0);
    visit(source?.additional_rate_limits || {}, 'additional_rate_limits', 0);
    return windows;
  }
  function flatten(report) {
    const rows = [];
    const sources = [
      ['daily_usage', report.daily_usage],
      ['daily_model_tokens', report.daily_model_tokens],
      ['daily_category_shares', report.daily_category_shares],
      ['daily_plugin_activity', report.daily_plugin_activity],
      ['daily_skill_activity', report.daily_skill_activity],
    ];
    function add(source, date, path, category, metric, value) {
      if (rows.length < MAX_ROWS && typeof value === 'number' && Number.isFinite(value)) {
        rows.push({ date, source, dimension: path, category: category || '(all)', metric, value });
      }
    }
    function traverse(obj, ctx, depth = 0) {
      if (depth > MAX_DEPTH || rows.length >= MAX_ROWS || !obj || typeof obj !== 'object') return;
      if (Array.isArray(obj)) {
        for (const [i, item] of obj.entries()) {
          if (typeof item !== 'object' || item === null) continue;
          const categoryParts = [];
          for (const name of DIMENSIONS) {
            if (name !== 'date' && name !== 'start_date' && name !== 'end_date' && typeof item[name] === 'string') {
              categoryParts.push(`${name}=${item[name]}`);
            }
          }
          if (item.dimensions && typeof item.dimensions === 'object') {
            for (const [key, value] of Object.entries(item.dimensions)) {
              if (typeof value === 'string') categoryParts.push(`${key}=${value}`);
            }
          }
          traverse(item, { ...ctx, category: categoryParts.join(' | ') || `${ctx.category || ctx.path}[${i}]` }, depth + 1);
        }
        return;
      }
      for (const [key, value] of Object.entries(obj)) {
        if (key === 'date') continue;
        if (typeof value === 'number') {
          if (ctx.numericMap && !numericField(key)) add(ctx.source, ctx.date, ctx.path, key, 'value', value);
          else add(ctx.source, ctx.date, ctx.path, ctx.category, key, value);
        } else if (value && typeof value === 'object' && key !== 'dimensions') {
          traverse(value, { ...ctx, path: ctx.path ? `${ctx.path}.${key}` : key, numericMap: nestedField(key) && !Array.isArray(value) }, depth + 1);
        }
      }
    }
    for (const [source, days] of sources) {
      for (const day of days) traverse(day, { date: day.date, source, path: '', category: '', numericMap: false });
    }
    return rows;
  }
  function getToken() {
    const raw = document.getElementById('client-bootstrap')?.textContent || '';
    return raw.match(/[\w-]{30,}\.[\w-]{30,}\.[\w-]{30,}/)?.[0] || null;
  }

  // 新增：原樣保留 API 中可安全公開的「方案／額度／重設」欄位名稱與數值，
  // 同時沿用敏感欄位阻擋。這是經過白名單的原始值快照，不是完整未遮罩 HTTP 回應。
  function quotaSnapshot(source) {
    const STRING_KEYS = new Set([
      'plan', 'plan_type', 'plan_name', 'subscription_plan', 'subscription_tier',
      'tier', 'product', 'status', 'reset_type', 'rate_limit_type', 'model',
      'subscription_status', 'billing_period',
    ]);
    const SCALAR_KEYS = new Set([
      'limit_window_seconds', 'reset_at', 'used_percent', 'remaining_percent',
      'limit', 'used', 'remaining', 'balance', 'credits', 'used_credits',
      'available_credits', 'total_credits', 'remaining_credits', 'credit_balance',
      'window_seconds', 'expires_at', 'granted_at', 'starts_at', 'ends_at',
      'is_limited', 'enabled', 'allowed', 'has_limit', 'is_unlimited',
    ]);
    const STRUCTURE = /^(?:rate_limit|additional_rate_limits|.*_rate_limit|.*_limits?|.*_windows?|.*_usage|.*_quota|.*_credits|.*_plan|primary|secondary|weekly|monthly|codex|spark|usage|quotas|limits|windows|subscription)$/i;
    const seen = new WeakSet();
    function visit(node, depth) {
      if (!node || typeof node !== 'object' || depth > 8 || seen.has(node)) return undefined;
      seen.add(node);
      if (Array.isArray(node)) return node.slice(0, 1000).map((child) => visit(child, depth + 1)).filter((x) => x !== undefined);
      const safe = {};
      for (const [key, value] of Object.entries(node)) {
        if (PROHIBITED.test(key)) continue;
        if (SCALAR_KEYS.has(key) && ((typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean')) safe[key] = value;
        else if (STRING_KEYS.has(key) && typeof value === 'string' && value.length <= 80 && /^[\p{L}\p{N} _.:/+-]+$/u.test(value)) safe[key] = value;
        else if (value && typeof value === 'object' && (STRUCTURE.test(key) || /^\d+$/.test(key))) {
          const child = visit(value, depth + 1);
          if (child !== undefined) safe[key] = child;
        }
      }
      return Object.keys(safe).length ? safe : undefined;
    }
    return visit(source, 0) || {};
  }

  const DAY_MS = 86400000;
  function dayNumber(day) {
    if (!dateRE.test(day)) throw new Error(`日期格式錯誤：${day}`);
    const n = Date.parse(`${day}T00:00:00Z`);
    if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== day) throw new Error(`無效日期：${day}`);
    return n / DAY_MS;
  }
  const dayAt = (n) => new Date(n * DAY_MS).toISOString().slice(0, 10);
  function splitDates(start, exclusiveEnd) {
    const result = [];
    for (let n = dayNumber(start), end = dayNumber(exclusiveEnd); n < end; n += CHUNK_DAYS) {
      result.push({ start: dayAt(n), end_exclusive: dayAt(Math.min(end, n + CHUNK_DAYS)) });
    }
    // 從最近的月份開始查詢，先確保近期資料有結果。
    return result.reverse();
  }
  function within(day, chunk) { return day >= chunk.start && day < chunk.end_exclusive; }
  function mergeChunk(state, chunk, result) {
    if (!Array.isArray(result?.data)) throw new Error('BAD_SHAPE（缺少 data 陣列，不能視作零用量）');
    state.successful_chunks++;
    state.success_segments.push(chunk);
    if (result.data.length === 0) (state.empty_segments ??= []).push(chunk);
    else if (!result.data.some(row => dateRE.test(row?.date || '') && within(row.date, chunk))) {
      (state.no_in_range_segments ??= []).push(chunk);
    }
    for (const rawDay of result.data) {
      if (!dateRE.test(rawDay?.date || '')) { state.invalid_date_rows++; continue; }
      if (!within(rawDay.date, chunk)) { state.out_of_range_rows++; continue; }
      state.rows_returned++;
      const cleanDay = { date: rawDay.date, ...clean(rawDay) };
      if (state.byDate.has(rawDay.date)) {
        state.duplicate_rows++;
        if (JSON.stringify(state.byDate.get(rawDay.date)) !== JSON.stringify(cleanDay)) {
          state.conflicting_rows++;
          if (state.conflict_dates.length < 30) state.conflict_dates.push(rawDay.date);
        }
      } else state.byDate.set(rawDay.date, cleanDay);
    }
  }
  function coverage(state, start, exclusiveEnd) {
    const dates = Array.from(state.byDate.keys()).sort();
    let missing = 0;
    const sample = [];
    for (let n = dayNumber(start), end = dayNumber(exclusiveEnd); n < end; ++n) {
      const day = dayAt(n);
      if (!state.byDate.has(day)) {
        missing++;
        if (sample.length < 30) sample.push(day);
      }
    }
    return {
      requested_days: dayNumber(exclusiveEnd) - dayNumber(start),
      requested_chunks: state.requested_chunks,
      successful_chunks: state.successful_chunks,
      failed_chunks: state.failed_segments.length,
      unattempted_chunks: state.unattempted_segments.length,
      returned_rows_before_dedup: state.rows_returned,
      distinct_dates: dates.length,
      exported_date_count_verified: null, // 產生完整報告後，與實際匯出陣列核對。
      earliest_date: dates[0] || null,
      latest_date: dates[dates.length - 1] || null,
      duplicate_rows: state.duplicate_rows,
      conflicting_rows: state.conflicting_rows,
      conflict_dates_sample: state.conflict_dates,
      invalid_date_rows: state.invalid_date_rows,
      out_of_range_rows_filtered: state.out_of_range_rows,
      dates_without_record_count: missing,
      dates_without_record_sample: sample,
      successful_segments: state.success_segments,
      failed_segments: state.failed_segments,
      empty_segments: state.empty_segments || [],
      no_in_range_segments: state.no_in_range_segments || [],
      probe_results: state.probe_results || [],
      source_status: state.source_status || (state.successful_chunks ? 'queried' : 'not_obtained'),
      confirmed_unsupported: state.source_status === 'explicitly_unsupported',
      model_token_evidence: state.model_token_evidence || null,
      unattempted_segments: state.unattempted_segments,
      interpretation: '缺少當日紀錄不等於當日零用量；失敗和未查詢的區間另列。',
    };
  }
  function buildQuery(name, chunk) {
    const dates = `start_date=${chunk.start}&end_date=${chunk.end_exclusive}&group_by=day`;
    switch (name) {
      case 'counts': return `${PREFIX}/analytics/daily-workspace-usage-counts?${dates}`;
      case 'model_token_details': return `${PREFIX}/usage/daily-workspace-user-token-usage-breakdown?${dates}`;
      case 'category_shares': return `${PREFIX}/usage/daily-token-usage-breakdown?${dates}&units=percent`;
      case 'plugin_activity': return `${PREFIX}/analytics/daily-plugin-usage-metrics?${dates}&workspace_user=true&top_plugin_limit=100`;
      case 'skill_activity': return `${PREFIX}/analytics/daily-skill-usage-metrics?${dates}&workspace_user=true&top_skill_limit=100`;
      default: throw new Error(`未知來源：${name}`);
    }
  }

  let abortController = null;
  let cancelled = false;
  function pause(ms) {
    return new Promise((resolve, reject) => {
      const signal = abortController?.signal;
      if (signal?.aborted) return reject(new Error('已取消'));
      const timeout = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      function onAbort() { clearTimeout(timeout); reject(new Error('已取消')); }
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }
  // 原始模式僅保存既有同源 GET 的 JSON 回應；不保存請求／回應標頭或登入權杖。
  // 一般匯出仍使用原本的欄位白名單。
  let rawCapture = null;
  const auditGroups = {
    subscription: /(?:plan|subscription|tier|membership|entitlement|billing)/i,
    plan_change: /(?:upgrade|downgrade|plan_change|subscription_change|transition)/i,
    quota_window: /(?:quota|allowance|window|rate_limit|period)/i,
    quota_limit: /(?:limit|allowance|capacity|cap|quota|maximum)/i,
    remaining: /(?:remaining|balance|available|left)/i,
    proportion: /(?:percent|ratio|fraction|share|utilization)/i,
    used: /(?:used|consumed|credits|utilization)/i,
    reset: /(?:reset|renew|replenish|refresh)/i,
    temporal: /(?:date|timestamp|effective|_at$|_time$|period|start|end|expires)/i,
    event: /(?:event|history|historical|change|transition)/i,
    model: /(?:model|reasoning|effort|speed)/i,
    token_metrics: /(?:tokens?|input|output)/i,
    shared_allowance: /(?:shared|codex|chatgpt|credits?|usage|allowance|budget)/i,
  };
  function normalizedKey(key) { return key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase(); }
  function auditRaw(entries) {
    // 診斷僅列候選欄位路徑與型別；不複製值，也不推論事件或歷史方案。
    const findings = new Map();
    for (const entry of entries) {
      if (!Object.hasOwn(entry, 'body')) continue;
      const source = entry.path.split('?')[0];
      const scope = source === `${PREFIX}/usage` ? 'current_snapshot_endpoint' : 'dated_query_endpoint';
      const stack = [{ value: entry.body, path: '$' }];
      while (stack.length) {
        const {value, path} = stack.pop();
        if (!value || typeof value !== 'object') continue;
        if (Array.isArray(value)) {
          for (const child of value) stack.push({value: child, path: `${path}[]`});
          continue;
        }
        for (const [key, child] of Object.entries(value)) {
          const k = normalizedKey(key);
          const next = `${path}[${JSON.stringify(key)}]`;
          const groups = Object.entries(auditGroups).filter(([, re]) => re.test(k)).map(([name]) => name);
          if (groups.length) {
            const id = JSON.stringify([source,next]);
            if (!findings.has(id)) findings.set(id, {source, scope, path:next, normalized_key:k, groups, occurrences:0, successful_occurrences:0, null_occurrences:0, empty_array_occurrences:0, nonempty_array_occurrences:0, value_types:[], response_indices:[]});
            const f = findings.get(id);
            f.occurrences++;
            if (entry.ok) f.successful_occurrences++;
            if (child === null) f.null_occurrences++;
            if (Array.isArray(child)) f[child.length ? 'nonempty_array_occurrences' : 'empty_array_occurrences']++;
            const type = child === null ? 'null' : Array.isArray(child) ? 'array' : typeof child;
            if (!f.value_types.includes(type)) f.value_types.push(type);
            if (f.response_indices[f.response_indices.length-1] !== entry.index) f.response_indices.push(entry.index);
          }
          if (child && typeof child === 'object') stack.push({value:child,path:next});
        }
      }
    }
    const fields = Array.from(findings.values());
    const summary = {};
    for (const e of entries) {
      const source = e.path.split('?')[0];
      const scope = source === `${PREFIX}/usage` ? 'current_snapshot_endpoint' : 'dated_query_endpoint';
      const row = summary[source] || (summary[source] = {scope, response_count:0, http_success_count:0, json_success_count:0, json_error_count:0, matched_field_paths:0, groups:{}});
      row.response_count++;
      if (e.ok) row.http_success_count++;
      if (Object.hasOwn(e, 'body')) row[e.ok ? 'json_success_count' : 'json_error_count']++;
    }
    for (const f of fields) {
      const row = summary[f.source];
      row.matched_field_paths++;
      for (const g of f.groups) {
        const n = row.groups[g] || (row.groups[g] = {paths:0, occurrences:0, successful_occurrences:0, nonempty_array_occurrences:0});
        n.paths++; n.occurrences += f.occurrences; n.successful_occurrences += f.successful_occurrences; n.nonempty_array_occurrences += f.nonempty_array_occurrences;
      }
    }
    return {
      interpretation: '候選欄位名稱比對；可能誤判或漏判，需查閱原始值及時間語意。查詢日期不等於方案生效日期；當前窗口不得回填歷史。',
      historical_subscription_status: 'unverified', historical_quota_status: 'unverified',
      response_count: entries.length, http_success_response_count: entries.filter(e=>e.ok).length, successful_json_response_count: entries.filter(e=>e.ok&&Object.hasOwn(e,'body')).length,
      summary, fields,
    };
  }
  function rawEnvelope(capture, report, error = null) {
    return {
      schema: 'haruz.chatgpt-usage-raw.v1',
      privacy: 'PRIVATE: 未經欄位篩選的 API JSON 回應，可能含帳戶識別或敏感資料。僅本機保存，勿直接上傳。',
      requested_range: capture.range,
      exported_at_iso: new Date().toISOString(),
      collection_status: error ? 'interrupted_or_failed' : report?.diagnostics?.partial_data ? 'completed_with_partial_data' : 'completed',
      collection_error: error,
      raw_body_semantics: 'body 為未篩選的解析後 JSON；body_json_text 為可取得的原始 JSON 文字。非 JSON 內容不保存。',
      current_quota_semantics: '無日期參數的 /usage 為當前快照；如其中另有明確歷史事件，須獨立驗證。',
      responses: capture.entries,
      field_audit: auditRaw(capture.entries),
      filtered_report_semantics: 'filtered_report 的欄位白名單、資料清理與隱私說明只適用該子物件；responses 保留未篩選原始 JSON。',
      filtered_report: report,
      source_coverage_when_failed: report || !capture.sourceCoverage ? null : Object.fromEntries(Object.entries(capture.sourceCoverage).map(([name,c])=>[name,{...c,exported_date_count_verified:null}])),
    };
  }
  // 診斷摘要僅允許固定名稱、狀態碼、日期範圍及計數；不含任意原始鍵路徑或原始欄位值。
  const DIAGNOSTIC_KEYS = new Set(`plan plan_type plan_name plan_id subscription subscription_plan subscription_tier subscription_status subscription_history plan_history plan_changes plan_change_events subscription_events subscription_changes subscription_change_events tier membership entitlement entitlements billing_period billing_history upgrade upgrade_at upgrade_event upgrade_events downgrade downgrade_at downgrade_events old_plan new_plan previous_plan current_plan effective_date effective_at date timestamp start_date end_date start_at end_at starts_at ends_at started_at ended_at expires_at created_at updated_at period_start period_end window_start window_end quota quotas quota_limit quota_limits quota_history quota_windows quota_window allowance allowances rate_limit rate_limits rate_limit_history additional_rate_limits primary_window secondary_window limit_window_seconds window_seconds limit limit_value total_limit usage_limit maximum capacity remaining remaining_percent remaining_percentage remaining_ratio remaining_credits available_credits available balance used used_percent used_percentage used_credits credits total_credits used_ratio percent percentage reset reset_at reset_after_seconds reset_events reset_history reset_type resets renewal renew_at events event_type history historical_data historical_usage status model model_id models model_usage_values reasoning reasoning_effort reasoning_effort_usage_values effort speed speed_usage_values client client_usage_values product_surface product_surface_usage_values token_count input_tokens output_tokens total_tokens reasoning_tokens cached_input_tokens uncached_input_tokens cached_text_input_tokens uncached_text_input_tokens text_output_tokens text_total_tokens premium_tokens shared_usage shared_limit shared_allowance shared_quota codex_usage chatgpt_usage usage_budget credits_balance usage_values data totals dimensions metrics breakdown`.split(' '));
  function diagnosticFromRaw(raw) {
    const named = new Map();
    for (const f of raw.field_audit.fields) {
      if (!DIAGNOSTIC_KEYS.has(f.normalized_key)) continue;
      const key = `${f.source}|${f.normalized_key}`;
      if (!named.has(key)) named.set(key, {source:f.source, scope:f.scope, field:f.normalized_key, occurrences:0, successful_occurrences:0, null_occurrences:0, empty_array_occurrences:0, nonempty_array_occurrences:0, value_types:[], response_indices:[]});
      const r = named.get(key);
      for (const k of ['occurrences','successful_occurrences','null_occurrences','empty_array_occurrences','nonempty_array_occurrences']) r[k] += f[k];
      r.value_types = [...new Set([...r.value_types,...f.value_types])];
      r.response_indices = [...new Set([...r.response_indices,...f.response_indices])].sort((a,b)=>a-b);
    }
    const coverage = {};
    for (const [source,c] of Object.entries(raw.filtered_report?.diagnostics?.source_coverage || raw.source_coverage_when_failed || {})) {
      coverage[source] = Object.fromEntries(['requested_days','requested_chunks','successful_chunks','failed_chunks','unattempted_chunks','returned_rows_before_dedup','distinct_dates','earliest_date','latest_date','duplicate_rows','conflicting_rows','invalid_date_rows','out_of_range_rows_filtered','dates_without_record_count'].map(k=>[k,c[k]]));
    }
    return {
      schema:'haruz.chatgpt-usage-field-diagnostic.v1',
      exported_at_iso:raw.exported_at_iso, requested_range:raw.requested_range, collection_status:raw.collection_status, collection_error:raw.collection_error,
      interpretation:raw.field_audit.interpretation,
      historical_subscription_status:'unverified', historical_quota_status:'unverified',
      responses:raw.responses.map(({index,path,attempt,received_at_iso,http_status,ok,body_status,phase,error_diagnostic,shape})=>({index,path,attempt,received_at_iso,http_status,ok,body_status,phase,error_diagnostic,shape})),
      request_diagnostics:raw.filtered_report?.diagnostics?.request_diagnostics || [],
      source_outcomes:Object.fromEntries(Object.entries(raw.filtered_report?.diagnostics?.source_coverage || raw.source_coverage_when_failed || {}).map(([k,v])=>[k,{source_status:v.source_status,confirmed_unsupported:v.confirmed_unsupported,probe_results:v.probe_results,failed_segments:v.failed_segments,unattempted_segments:v.unattempted_segments,empty_segments:v.empty_segments,no_in_range_segments:v.no_in_range_segments,model_token_evidence:v.model_token_evidence}])),
      summary:raw.field_audit.summary, known_field_matches:Array.from(named.values()), daily_coverage:coverage,
      note:'僅固定欄位名稱、請求範圍與統計；未知欄位候選的完整名稱及原始值請留在私人 JSON 內核對。',
    };
  }
  // 固定端點、參數值與錯誤模板；任意伺服器文字可能包含識別碼，絕不原樣放入分享診斷。
  const SAFE_CODES = new Set(['bad_request','invalid_request','invalid_request_error','unknown_parameter','unsupported_parameter','unrecognized_parameter','invalid_parameter','extra_forbidden','endpoint_not_supported','feature_not_supported','unsupported_endpoint','permission_denied','forbidden','unauthorized','rate_limit_exceeded','not_found','validation_error','invalid_date_range','missing_parameter','missing','value_error']);
  const UNSUPPORTED_CODES = new Set(['endpoint_not_supported','feature_not_supported','unsupported_endpoint']);
  const KNOWN_PATHS = new Set([PREFIX+'/usage', ...['counts','model_token_details','category_shares','plugin_activity','skill_activity'].map(n=>buildQuery(n,{start:'2026-01-01',end_exclusive:'2026-01-02'}).split('?')[0])]);
  function safeRequest(path) {
    let u; try {u=new URL(path,'https://chatgpt.com');} catch (_) {return null;}
    if (u.origin !== 'https://chatgpt.com' || u.username || u.password) return null;
    const params = {}; let redacted_parameter_count=0;
    for (const [k,v] of u.searchParams) {
      const permitted = (['start_date','end_date'].includes(k) && dateRE.test(v)) ||
        (k==='group_by' && v==='day') || (k==='units' && v==='percent') ||
        (k==='workspace_user' && v==='true') || (['top_plugin_limit','top_skill_limit'].includes(k)&&v==='100');
      if (permitted) params[k]=v; else redacted_parameter_count++;
    }
    return {endpoint:KNOWN_PATHS.has(u.pathname)?u.pathname:'[unrecognized endpoint redacted]',parameters:params,redacted_parameter_count};
  }
  function safeError(body) {
    const candidates=[body?.error,body?.detail,body].flatMap(x=>Array.isArray(x)?x.slice(0,20):[x]).filter(x=>x!=null);
    let code=null, code_redacted=false, message_present=false, group_by_rejected=false, no_active_workspace=false;
    const messages=new Set();
    const explicitCodes=new Set(['unknown_parameter','unsupported_parameter','unrecognized_parameter','extra_forbidden']);
    for (const x of candidates) {
      const val=typeof x==='object'?(x.code??x.type):null;
      if (typeof val==='string') {if(SAFE_CODES.has(val)) {if(!code||UNSUPPORTED_CODES.has(val))code=val;} else code_redacted=true;}
      const param=typeof x==='object'?(x.param??x.parameter):null;
      const loc=typeof x==='object'?x.loc:null;
      const isGroup=param==='group_by'||(Array.isArray(loc)&&loc.length===2&&loc[0]==='query'&&loc[1]==='group_by');
      const msg=typeof x==='string'?x:(x.message??x.msg);
      if (typeof msg==='string' && msg.length) {
        message_present=true;
        // 只辨認完整固定句型，不轉載任何自由文字或被回顯的參數值。
        if (msg.trim()==='No active workspace found for the current account.') {
          no_active_workspace=true; messages.add('No active workspace found for the current account.');
        } else if (/^(?:unknown|unrecognized|unsupported|unexpected) (?:query )?parameter[: ]+['"]?group_by['"]?\.?$/i.test(msg.trim()) ||
          (isGroup && val==='extra_forbidden' && /^extra inputs are not permitted\.?$/i.test(msg.trim()))) {
          group_by_rejected=true; messages.add('伺服器明示 group_by 為不接受的參數。');
        } else if (/^(?:bad request|invalid request|validation error|forbidden|unauthorized|not found|rate limit exceeded)\.?$/i.test(msg.trim())) {
          messages.add(msg.trim().replace(/\.$/,'').toLowerCase());
        } else messages.add('[未辨識的錯誤訊息已遮罩；完整本文僅見私人原始 JSON]');
      }
      if (isGroup && explicitCodes.has(val)) group_by_rejected=true;
    }
    if (group_by_rejected) messages.add('結構化代碼或固定訊息明示 group_by 不接受。');
    return {error_code:code,unrecognized_code_redacted:code_redacted,message_present,error_message:[...messages].join('；')||null,group_by_rejected,no_active_workspace,explicitly_unsupported:UNSUPPORTED_CODES.has(code)};
  }
  const TOKEN_FIELDS = new Set([...METRIC_NAMES].filter(k=>k.endsWith('_tokens')||k==='token_count'));
  function responseShape(body) {
    const data=body?.data;
    const result={data_is_array:Array.isArray(data),data_rows:Array.isArray(data)?data.length:null,dated_rows:0,model_dimension_seen:false,reasoning_dimension_seen:false,token_metric_names:[],model_token_rows:0,known_fields:[],scan_truncated:false};
    if(!body||typeof body!=='object') return result;
    const fields=new Set(), tokens=new Set(); let visited=0;
    function visit(x,depth,found) {
      if(!x||typeof x!=='object'||depth>MAX_DEPTH)return;
      if(++visited>50000){result.scan_truncated=true;return;}
      if(Array.isArray(x)){for(const item of x){visit(item,depth+1,found);if(result.scan_truncated)break;}return;}
      // 模型名稱及 Token 必須位於同一明細物件；不把同日 totals 與其他 model 陣列錯配。
      const entries=Object.entries(x);
      const model=entries.some(([k,v])=>['model','model_id'].includes(k)&&typeof v==='string'&&v.length>0) ||
        ['model','model_id'].some(k=>typeof x.dimensions?.[k]==='string'&&x.dimensions[k].length>0);
      const metric=entries.some(([k,v])=>TOKEN_FIELDS.has(k)&&typeof v==='number'&&Number.isFinite(v)) ||
        ['tokens','metrics','totals'].some(k=>x[k]&&typeof x[k]==='object'&&Object.entries(x[k]).some(([key,v])=>TOKEN_FIELDS.has(key)&&typeof v==='number'&&Number.isFinite(v)));
      if(model)result.model_dimension_seen=true;
      if(model&&metric)found.pair=true;
      for(const [k,v] of entries){
        const n=normalizedKey(k);
        if(DIAGNOSTIC_KEYS.has(n))fields.add(n);
        if(['reasoning','reasoning_effort','effort'].includes(n))result.reasoning_dimension_seen=true;
        if(TOKEN_FIELDS.has(k)&&typeof v==='number'&&Number.isFinite(v))tokens.add(k);
        // data 陣列已逐日掃描；其他層級及頂層 metadata 仍須檢查。
        if(v&&typeof v==='object'&&!(x===body&&k==='data'&&Array.isArray(data)))visit(v,depth+1,found);
        if(result.scan_truncated)break;
      }
    }
    if(Array.isArray(data)){
      for(const row of data){const found={pair:false}; visit(row,0,found);if(dateRE.test(row?.date||'')){result.dated_rows++;if(found.pair)result.model_token_rows++;}if(result.scan_truncated)break;}
    }
    if(!result.scan_truncated)visit(body,0,{pair:false});
    result.known_fields=[...fields].sort();result.token_metric_names=[...tokens].sort();
    return result;
  }
  let requestDiagnostics=[];
  async function readEndpoint(path, phase='segment', maxAttempts=3) {
    const token = getToken();
    const options = { method: 'GET', credentials: 'include', cache: 'no-store', headers: {}, signal: abortController?.signal };
    if (token) options.headers.Authorization = `Bearer ${token}`;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (cancelled) throw new Error('已取消');
      const entry = {index:requestDiagnostics.length,path,attempt:attempt+1,phase,received_at_iso:null,http_status:null,ok:false};
      let response;
      try { response = await fetch(path, options); }
      catch (error) {
        entry.body_status=cancelled||error?.name==='AbortError'?'aborted':'network_error';
        requestDiagnostics.push({...entry,request:safeRequest(path)});
        if(rawCapture)rawCapture.entries.push(entry);
        if (cancelled || error?.name === 'AbortError') throw new Error('已取消');
        if (attempt+1<maxAttempts) { await pause(1000*(attempt+1)); continue; }
        throw new Error('NETWORK：連線失敗');
      }
      entry.received_at_iso=new Date().toISOString();entry.http_status=response.status;entry.ok=response.ok;
      let body;
      try{
        const original=await response.text();
        body=JSON.parse(original);
        if(rawCapture)entry.body_json_text=original;
        entry.body_status='json';if(rawCapture)entry.body=body;
      }catch(_){entry.body_status='not_parseable_json';}
      entry.shape=responseShape(body);
      if(!response.ok)entry.error_diagnostic=safeError(body);
      const {body:privateBody,body_json_text:privateText,...safeEntry}=entry;
      requestDiagnostics.push({...safeEntry,request:safeRequest(path)});
      if(rawCapture)rawCapture.entries.push(entry);
      if(response.ok){if(entry.body_status!=='json')throw new Error('回應不是有效 JSON');return body;}
      if(response.status>=500&&attempt+1<maxAttempts){await pause(1000*(attempt+1));continue;}
      const error=new Error(`HTTP ${response.status} (${path.split('?')[0]})`);
      error.httpStatus=response.status;error.diagnostic=entry.error_diagnostic;throw error;
    }
  }
  function modelQuery(chunk, omitGroupBy) {
    const path=buildQuery('model_token_details',chunk);
    return omitGroupBy ? path.replace('&group_by=day','') : path;
  }
  function modelOutcome(state, reportRows) {
    const shape=responseShape({data:reportRows});
    state.model_token_evidence=shape;
    if(state.source_status)return;
    state.source_status=shape.model_token_rows?'model_token_records_observed':
      state.byDate.size?'success_without_confirmed_model_token_metrics':
      state.successful_chunks?'success_no_in_range_records':'not_obtained';
  }
  function chooseRange(now) {
    const mode = rangeSelect.value;
    const today = localDay(now);
    let start, last;
    if (mode === 'all') { start = HISTORY_START; last = today; }
    else if (mode === 'custom') { start = startInput.value; last = endInput.value; }
    else { start = localDay(shiftDay(now, -(DAYS - 1))); last = today; }
    const a = dayNumber(start), b = dayNumber(last), max = dayNumber(today);
    if (a > b) throw new Error('起始日期不得晚於結束日期。');
    if (b > max) throw new Error('結束日期不得晚於今天。');
    if (b - a > 3000) throw new Error('單次查詢範圍過大（上限 3001 天）。');
    return { mode, start, last, exclusive: dayAt(b + 1), days: b - a + 1 };
  }
  async function collect() {
    if (location.hostname !== 'chatgpt.com') throw new Error('請在官方 ChatGPT 網站操作。');
    requestDiagnostics=[];
    const now = new Date();
    const range = chooseRange(now);
    if (rawCapture) rawCapture.range = { start_date:range.start, end_date_exclusive:range.exclusive, days:range.days, mode:range.mode };
    const chunks = splitDates(range.start, range.exclusive);
    const received = {};
    const errors = [];
    const sourceCoverage = {};
    const sources = ['counts', 'model_token_details', 'category_shares', 'plugin_activity', 'skill_activity'];
    if(rawCapture){
      rawCapture.sourceCoverage=sourceCoverage;
      for(const name of sources)sourceCoverage[name]=coverage({
        byDate:new Map(),requested_chunks:chunks.length,successful_chunks:0, rows_returned:0,duplicate_rows:0,
        conflicting_rows:0,conflict_dates:[],invalid_date_rows:0,out_of_range_rows:0,success_segments:[],
        failed_segments:[],unattempted_segments:chunks.map(c=>({...c,reason:'尚未開始查詢'})),source_status:'not_attempted'
      },range.start,range.exclusive);
    }
    const quotaCapturedAt = new Date().toISOString();
    try {
      setStatus('讀取當前額度窗口（1 次快照）…');
      received.quota = await readEndpoint(`${PREFIX}/usage`,'current_snapshot');
    } catch (e) {
      if (cancelled) throw e;
      if ([401, 429].includes(e.httpStatus)) throw e;
      errors.push(`quota: ${e.message}`);
    }
    for (const name of sources) {
      const state = {
        byDate: new Map(), requested_chunks: chunks.length, successful_chunks: 0,
        success_segments: [], failed_segments: [], unattempted_segments: [],
        rows_returned: 0, duplicate_rows: 0, conflicting_rows: 0, conflict_dates: [],
        invalid_date_rows: 0, out_of_range_rows: 0,
      };
      let omitGroupBy=false, probeResponse=null, probeSample=null;
      let fallbackUsed=false;
      if (name === 'model_token_details') {
        const latest=chunks[0];
        probeSample={start:dayAt(dayNumber(latest.end_exclusive)-1),end_exclusive:latest.end_exclusive};
        state.probe_results=[];
        for(let variant=0;variant<2;variant++){
          const path=modelQuery(probeSample,omitGroupBy);
          try{
            setStatus(`探測 ${name} 的單日查詢…`);
            probeResponse=await readEndpoint(path,'model_probe',1);
            if(!Array.isArray(probeResponse?.data))throw new Error('BAD_SHAPE（缺少 data 陣列）');
            state.probe_results.push({request:safeRequest(path),outcome:probeResponse.data.length?'success_with_rows':'success_empty',shape:requestDiagnostics.at(-1).shape,http_status:requestDiagnostics.at(-1).http_status});
            break;
          }catch(e){
            if(cancelled){
              state.source_status='probe_failed_unverified';
              state.unattempted_segments=chunks.map(c=>({...c,reason:'取消；尚未查詢正式區段'}));
              sourceCoverage[name]=coverage(state,range.start,range.exclusive);
              throw e;
            }
            state.probe_results.push({request:safeRequest(path),outcome:'probe_failed',failure_reason:e.httpStatus===400&&e.diagnostic?.no_active_workspace?'no_active_workspace':e.httpStatus?'http_error':e.message.startsWith('BAD_SHAPE')?'unexpected_response_shape':'network_or_parse_error',http_status:e.httpStatus??requestDiagnostics.at(-1)?.http_status??null,error_diagnostic:e.diagnostic??null});
            if([401,403,429].includes(e.httpStatus)){
              if(e.httpStatus!==403){
                state.source_status='probe_failed_unverified';
                state.unattempted_segments=chunks.map(c=>({...c,reason:'認證或限流；停止全部查詢'}));
                sourceCoverage[name]=coverage(state,range.start,range.exclusive);throw e;
              }
            }else if(variant===0&&e.httpStatus===400&&e.diagnostic?.group_by_rejected&&!e.diagnostic?.explicitly_unsupported&&!e.diagnostic?.no_active_workspace){
              omitGroupBy=true;continue;
            }
            state.source_status=e.httpStatus===403?'access_denied':e.httpStatus===400&&e.diagnostic?.no_active_workspace?'workspace_unavailable_current_account':e.diagnostic?.explicitly_unsupported?'explicitly_unsupported':'probe_failed_unverified';
            const workspaceBlocked=state.source_status==='workspace_unavailable_current_account';
            state.unattempted_segments=chunks.map(c=>({...c,reason:workspaceBlocked?'伺服器未找到目前帳戶的有效工作區；尚未查詢此區段':'單日相容性探測失敗；尚未查詢此區段'}));
            errors.push(`${name}: ${e.message}${workspaceBlocked?'；目前帳戶無有效工作區':''}；整個要求範圍尚未取得`);
            break;
          }
        }
        if(state.source_status){
          sourceCoverage[name]=coverage(state,range.start,range.exclusive);received[name]=[];continue;
        }
      }
      for (let i = 0; i < chunks.length; i++) {
        if (cancelled) {
          state.unattempted_segments.push(...chunks.slice(i).map(c=>({...c,reason:'取消；尚未查詢此區段'})));
          sourceCoverage[name]=coverage(state,range.start,range.exclusive);
          throw new Error('已取消');
        }
        const chunk = chunks[i];
        setStatus(`讀取 ${name}（${i + 1}/${chunks.length}）：${chunk.start}～${dayAt(dayNumber(chunk.end_exclusive) - 1)}`);
        try {
          const response = name==='model_token_details' && probeSample?.start===chunk.start && probeSample.end_exclusive===chunk.end_exclusive
            ? probeResponse : await readEndpoint(name==='model_token_details'?modelQuery(chunk,omitGroupBy):buildQuery(name,chunk),'segment',name==='model_token_details'?1:3);
          mergeChunk(state, chunk, response);
        } catch (e) {
          if (cancelled || [401,429].includes(e.httpStatus)){
            state.failed_segments.push({...chunk,error:cancelled?'已取消':e.message});
            state.unattempted_segments.push(...chunks.slice(i+1).map(c=>({...c,reason:'取消、認證或限流；停止全部查詢'})));
            sourceCoverage[name]=coverage(state,range.start,range.exclusive);throw e;
          }
          if (e.httpStatus === 403 || (e.httpStatus===400 && (name==='model_token_details' || fallbackUsed || e.diagnostic?.no_active_workspace))) {
            if(e.httpStatus===400&&e.diagnostic?.no_active_workspace)state.source_status='workspace_unavailable_current_account';
            state.failed_segments.push({ ...chunk, error: e.message });
            state.unattempted_segments.push(...chunks.slice(i + 1).map((c) => ({ ...c, reason: `此來源 HTTP ${e.httpStatus}，已停止後續分段` })));
            errors.push(`${name}: ${e.message}；其餘區段未查詢`);
            break;
          }
          // 若原 API 限制日期跨度，以更小區間重新讀取；失敗仍明確保留。
          if (name!=='model_token_details' && !fallbackUsed && e.httpStatus === 400 && dayNumber(chunk.end_exclusive) - dayNumber(chunk.start) > 1) {
            fallbackUsed=true;
            let splitStarted=false;
            try {
              // 先探測單日：若單日也 400，避免將一個完全不可用的端點拆成數十次失敗。
              const one = { start: dayAt(dayNumber(chunk.end_exclusive) - 1), end_exclusive: chunk.end_exclusive };
              await readEndpoint(buildQuery(name, one),'range_probe',1);
              splitStarted=true;
              const stop=await readSmallerChunks(name, chunk, state);
              if(stop){
                state.unattempted_segments.push(...chunks.slice(i+1).map(c=>({...c,reason:'縮半查詢遭拒；停止此來源'})));
                break;
              }
              continue;
            } catch (smallerError) {
              if (cancelled || [401, 429].includes(smallerError.httpStatus)) {
                // 縮半已開始時，子區段由 readSmallerChunks 記錄；否則保留原區段失敗。
                if(!splitStarted)state.failed_segments.push({...chunk,error:cancelled?'已取消':smallerError.message});
                state.unattempted_segments.push(...chunks.slice(i+1).map(c=>({...c,reason:'取消、認證或限流；停止全部查詢'})));
                sourceCoverage[name]=coverage(state,range.start,range.exclusive);
                throw smallerError;
              }
              e = smallerError;
              if([400,403].includes(e.httpStatus)){
                state.failed_segments.push({...chunk,error:e.message});
                state.unattempted_segments.push(...chunks.slice(i+1).map(c=>({...c,reason:'區段相容性探測失敗'})));
                errors.push(`${name}: ${e.message}`);break;
              }
            }
          }
          state.failed_segments.push({ ...chunk, error: e.message });
          errors.push(`${name} ${chunk.start}～${chunk.end_exclusive}: ${e.message}`);
        }
      }
      received[name] = Array.from(state.byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
      if(name==='model_token_details')modelOutcome(state,received[name]);
      if (state.failed_segments.length) errors.push(`${name}: ${state.failed_segments.length} 個區段查詢失敗（詳見 source_coverage）`);
      sourceCoverage[name] = coverage(state, range.start, range.exclusive);
    }
    if(rawCapture)rawCapture.sourceCoverage=sourceCoverage;
    if (!sources.some((name) => sourceCoverage[name].successful_chunks > 0)) {
      throw new Error(`沒有任何每日來源成功取得。請保留原資料並檢查診斷：${errors.slice(0, 3).join('；')}`);
    }
    const report = {
      schema: 'haruz.chatgpt-usage-export.v2',
      exported_at_iso: now.toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown',
      requested_range: { start_date: range.start, end_date_exclusive: range.exclusive, days: range.days, mode: range.mode },
      quota_windows: quotas(received.quota),
      quota_snapshot: { scope: 'current_snapshot_only', captured_at_iso: quotaCapturedAt, filtered_original_fields: quotaSnapshot(received.quota), status: received.quota ? 'success' : 'unavailable' },
      daily_usage: received.counts,
      daily_model_tokens: received.model_token_details,
      daily_category_shares: received.category_shares,
      daily_plugin_activity: received.plugin_activity,
      daily_skill_activity: received.skill_activity,
      rows: [],
      diagnostics: {
        successful_sources: [...(received.quota ? ['quota'] : []), ...sources.filter((name) => sourceCoverage[name].successful_chunks > 0)],
        failed_sources: errors,
        source_coverage: sourceCoverage,
        request_diagnostics: requestDiagnostics.slice(),
        requested_chunks_per_daily_source: chunks.length,
        partial_data: errors.length > 0 || Object.values(sourceCoverage).some((x) => x.failed_chunks || x.unattempted_chunks || x.conflicting_rows || x.no_in_range_segments?.length || x.source_status==='success_without_confirmed_model_token_metrics'),
      },
      notes: [
        '不需切換官方頁面選單。JSON 同時包含 API 提供的所有允許分類欄位。',
        '分類占比不等於該分類實際扣除的 Credits；不可直接以占比乘上購買額度推算帳單。',
        '來源 API 的空值/缺值或查詢失敗代表未能確認；絕不能當作零用量。',
        '額度與方案快照僅描述匯出當下狀態，無法憑此推定歷史訂閱與重設事件。',
        '五小時和每週歷史窗口若 API 未回傳，無法靠日彙總資料還原。',
        '來源回應的日資料經白名單清理；方案／額度快照保留安全欄位的原始名稱與值。',
        '匯出檔案未包含登入憑證、對話文字與帳號識別資訊。',
      ],
    };
    // 獨立核對報告中的日期數；中止時沒有完整報告，因此保留 null。
    for (const [source, rows] of [
      ['counts',report.daily_usage], ['model_token_details',report.daily_model_tokens],
      ['category_shares',report.daily_category_shares], ['plugin_activity',report.daily_plugin_activity],
      ['skill_activity',report.daily_skill_activity],
    ]) {
      const c=sourceCoverage[source];
      c.exported_date_count_verified=rows.length===c.distinct_dates&&new Set(rows.map(row=>row.date)).size===c.distinct_dates;
      if(!c.exported_date_count_verified)report.diagnostics.partial_data=true;
    }
    report.rows = flatten(report);
    report.diagnostics.dimensions_in_export = Array.from(new Set(report.rows.map((r) => r.dimension))).sort();
    report.diagnostics.truncated_rows = report.rows.length >= MAX_ROWS;
    if (report.diagnostics.truncated_rows) report.diagnostics.partial_data = true;
    return report;
  }
  // 每來源至多一次縮半相容性探測，禁止遞迴與盲目重試。
  async function readSmallerChunks(name, chunk, state) {
    const start = dayNumber(chunk.start), end = dayNumber(chunk.end_exclusive);
    if (end - start <= 1) throw new Error(`HTTP 400（單日 ${chunk.start}）`);
    const mid = dayAt(start + Math.floor((end - start) / 2));
    const parts = [{ start: chunk.start, end_exclusive: mid }, { start: mid, end_exclusive: chunk.end_exclusive }];
    for (let i=0;i<parts.length;i++) {
      const part=parts[i];
      if (cancelled) {
        state.unattempted_segments.push(...parts.slice(i).map(c=>({...c,reason:'取消；尚未查詢此區段'})));
        throw new Error('已取消');
      }
      try {
        const response = await readEndpoint(buildQuery(name, part),'range_fallback',1);
        mergeChunk(state, part, response);
      } catch (e) {
        state.failed_segments.push({ ...part, error: cancelled?'已取消':e.message });
        const interrupted=cancelled||[401,429].includes(e.httpStatus);
        if(interrupted||[400,403].includes(e.httpStatus)){
          state.unattempted_segments.push(...parts.slice(i+1).map(c=>({...c,reason:cancelled?'取消':`HTTP ${e.httpStatus}`})));
          if(interrupted)throw e;
          return true;
        }
      }
    }
  }
  function csvCell(value) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
  function csvFromReport(report) {
    const head = ['date', 'source', 'dimension', 'category', 'metric', 'value'];
    const data = [head, ...report.rows.map((r) => head.map((key) => r[key]))];
    // 與 v1.1.0 相同：CSV BOM + CRLF；Userscript 檔自身 UTF-8 無 BOM。
    return '\ufeff' + data.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }
  function download(text, name, mime) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
  let panel;
  let panelHeader;
  let panelTitle;
  let panelBody;
  let minimizeButton;
  let minimized = false;
  let status;
  let rangeSelect;
  let customRow;
  let startInput;
  let endInput;
  let cancelButton;
  let diagnosticButton;
  let lastDiagnostic = null;
  function saveRaw(report, error = null) {
    const raw = rawEnvelope(rawCapture, report, error);
    lastDiagnostic = diagnosticFromRaw(raw);
    download(JSON.stringify(raw, null, 2) + '\n', `ChatGPT_Usage_PRIVATE_RAW${error ? '_PARTIAL' : ''}_${stamp(new Date())}.json`, 'application/json;charset=utf-8');
  }
  let working = false;
  function syncPanelState() {
    panelBody.style.display = minimized ? 'none' : 'block';
    panelTitle.style.display = minimized && !working ? 'none' : 'block';
    panelTitle.textContent = minimized ? '讀取中' : '用量全分類匯出';
    panelHeader.style.marginBottom = minimized ? '0' : '7px';
    panel.style.padding = minimized ? '4px' : '10px 12px';
    minimizeButton.textContent = minimized ? '+' : '−';
    minimizeButton.setAttribute('aria-label', minimized ? '展開用量匯出' : '最小化用量匯出');
    minimizeButton.setAttribute('aria-expanded', String(!minimized));
    minimizeButton.title = minimized ? `展開用量匯出｜${status?.textContent || '待操作'}` : '最小化用量匯出面板';
  }
  function setStatus(message) {
    if (status) status.textContent = message;
    if (minimized && minimizeButton) minimizeButton.title = `展開用量匯出｜${message}`;
  }
  async function exportReport(format) {
    if (working) return;
    if (format === 'raw' && !window.confirm('原始 JSON 可能含帳戶識別碼或其他敏感資料，僅供本機分析。不要直接上傳或分享。確定匯出？')) return;
    rawCapture = format === 'raw' ? {range:null, entries:[]} : null;
    if (rawCapture) lastDiagnostic = null;
    working = true;
    cancelled = false;
    abortController = new AbortController();
    for (const b of panelBody.querySelectorAll('button')) b.disabled = b !== cancelButton;
    syncPanelState();
    cancelButton.disabled = false;
    rangeSelect.disabled = true;
    startInput.disabled = true;
    endInput.disabled = true;
    try {
      const report = await collect();
      if (cancelled) throw new Error('已取消');
      const name = `ChatGPT_Usage_All_Dimensions_${stamp(new Date())}`;
      if (format === 'raw') saveRaw(report);
      else if (format === 'csv') download(csvFromReport(report), `${name}.csv`, 'text/csv;charset=utf-8');
      else download(JSON.stringify(report, null, 2) + '\n', `${name}.json`, 'application/json;charset=utf-8');
      const coverageFlag = report.diagnostics.partial_data ? '；部分來源／範圍未取得（詳見 JSON diagnostics）' : '';
      setStatus(`${format === 'raw' ? '已產生私人原始 JSON；請妥善保存。可另存欄位診斷。' : ''}完成：${report.daily_usage.length} 個有紀錄日期／${report.rows.length} 筆分類數值${coverageFlag}。缺少日期不能視為零。`);
    } catch (error) {
      if (rawCapture?.entries.length) {
        try {
          saveRaw(null, cancelled ? 'cancelled' : 'collection_failed');
          setStatus('已產生部分原始回應；查詢未完整完成。請勿直接分享原始檔。');
        } catch (_) {
          setStatus('原始資料匯出失敗；未能產生檔案。請嘗試縮小查詢區間。');
        }
      } else if (cancelled) setStatus('已取消。沒有產生新的匯出檔。');
      else { setStatus(`失敗：${error.message}`); console.warn('[ChatGPT Usage Exporter]', error.message); }
    } finally {
      rawCapture = null;
      working = false;
      abortController = null;
      for (const b of panelBody.querySelectorAll('button')) b.disabled = false;
      syncPanelState();
      cancelButton.disabled = true;
      diagnosticButton.disabled = !lastDiagnostic;
      rangeSelect.disabled = false;
      startInput.disabled = false;
      endInput.disabled = false;
    }
  }
  function makeButton(label, format) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'padding:6px 9px;border-radius:7px;cursor:pointer;color:white;background:#167a68;border:1px solid #167a68;font-size:12px;';
    if (format === 'raw') b.title = '未篩選 API JSON；可能含敏感資料，僅供本機保存';
    b.addEventListener('click', () => exportReport(format));
    return b;
  }
  function mount() {
    if (document.getElementById('haruz-usage-exporter')) return;
    panel = document.createElement('div');
    panel.id = 'haruz-usage-exporter';
    panel.style.cssText = 'position:fixed;bottom:12px;left:14px;z-index:2147483640;background:#fff;color:#222;padding:10px 12px;border:1px solid #ccc;border-radius:11px;box-shadow:0 4px 18px #0003;font-family:system-ui,sans-serif;font-size:12px;max-width:360px;';
    panelHeader = document.createElement('div');
    panelHeader.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    panelTitle = document.createElement('div');
    panelTitle.textContent = '用量全分類匯出';
    panelTitle.style.cssText = 'font-weight:650;';
    minimizeButton = document.createElement('button');
    minimizeButton.type = 'button';
    minimizeButton.style.cssText = 'flex:0 0 auto;min-width:28px;min-height:28px;padding:2px 6px;border-radius:6px;background:#fff;color:#222;border:1px solid #777;font-size:16px;line-height:1;cursor:pointer;';
    minimizeButton.setAttribute('aria-controls', 'haruz-usage-exporter-body');
    minimizeButton.addEventListener('click', () => {
      minimized = !minimized;
      syncPanelState();
    });
    panelHeader.append(panelTitle, minimizeButton);
    panelBody = document.createElement('div');
    panelBody.id = 'haruz-usage-exporter-body';
    const rangeLabel = document.createElement('label');
    rangeLabel.textContent = '查詢日期範圍： ';
    rangeLabel.style.cssText = 'display:flex;align-items:center;gap:5px;margin-bottom:7px;';
    rangeSelect = document.createElement('select');
    rangeSelect.style.cssText = 'flex:1;min-width:0;padding:5px;border-radius:6px;border:1px solid #999;background:#fff;color:#222;';
    for (const [value, text] of [
      ['recent', '最近 45 天'],
      ['custom', '自訂日期範圍'],
      ['all', '全部可查歷史（2022/11/30 起）'],
    ]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      rangeSelect.appendChild(option);
    }
    rangeLabel.appendChild(rangeSelect);
    customRow = document.createElement('div');
    customRow.style.cssText = 'display:none;gap:6px;align-items:center;margin-bottom:7px;flex-wrap:wrap;';
    const startLabel = document.createElement('label');
    startLabel.textContent = '起：';
    const endLabel = document.createElement('label');
    endLabel.textContent = '迄：';
    startInput = document.createElement('input');
    endInput = document.createElement('input');
    for (const input of [startInput, endInput]) {
      input.type = 'date';
      input.style.cssText = 'max-width:134px;padding:4px;border:1px solid #999;border-radius:5px;background:#fff;color:#222;';
      input.max = localDay(new Date());
    }
    const now = new Date();
    startInput.value = localDay(shiftDay(now, -(DAYS - 1)));
    endInput.value = localDay(now);
    startLabel.appendChild(startInput);
    endLabel.appendChild(endInput);
    customRow.append(startLabel, endLabel);
    rangeSelect.addEventListener('change', () => {
      customRow.style.display = rangeSelect.value === 'custom' ? 'flex' : 'none';
    });
    const buttons = document.createElement('div');
    buttons.style.cssText = 'display:flex;gap:7px;flex-wrap:wrap;';
    // 取消按鈕只中斷正在進行的本機讀取。
    cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = '取消';
    cancelButton.disabled = true;
    cancelButton.style.cssText = 'padding:6px 9px;border-radius:7px;background:#eee;color:#222;border:1px solid #999;font-size:12px;cursor:pointer;';
    cancelButton.addEventListener('click', () => {
      if (!working) return;
      cancelled = true;
      abortController?.abort();
      setStatus('正在取消讀取…');
    });
    diagnosticButton = document.createElement('button');
    diagnosticButton.type = 'button';
    diagnosticButton.textContent = '欄位診斷 JSON';
    diagnosticButton.title = '上次原始匯出的欄位摘要，僅統計及固定名稱，不重新查詢';
    diagnosticButton.disabled = true;
    diagnosticButton.style.cssText = 'padding:6px 9px;border-radius:7px;background:#fff;color:#167a68;border:1px solid #167a68;font-size:12px;cursor:pointer;';
    diagnosticButton.addEventListener('click', () => {
      if (working || !lastDiagnostic) return;
      download(JSON.stringify(lastDiagnostic, null, 2) + '\n', `ChatGPT_Usage_FIELD_DIAGNOSTIC_${stamp(new Date())}.json`, 'application/json;charset=utf-8');
      setStatus('已產生上次原始匯出的欄位診斷；不含原始欄位值。');
    });
    buttons.append(makeButton('全分類 JSON', 'json'), makeButton('分類明細 CSV', 'csv'), makeButton('原始 JSON（私人）', 'raw'), diagnosticButton, cancelButton);
    status = document.createElement('div');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = '僅按下按鈕時取得資料；空白日期不等於零用量。';
    status.style.cssText = 'color:#666;margin-top:7px;font-size:11px;line-height:1.45;';
    panelBody.append(rangeLabel, customRow, buttons, status);
    panel.append(panelHeader, panelBody);
    syncPanelState();
    document.body.appendChild(panel);
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
