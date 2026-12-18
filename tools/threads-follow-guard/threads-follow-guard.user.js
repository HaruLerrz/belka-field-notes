// ==UserScript==
// @name         Threads 追蹤防誤觸（Follow Guard）
// @namespace    https://haruz.art/
// @version      0.2.1
// @description  追蹤需再次親自點擊同一按鈕；8 秒逾時、Esc／點擊外部取消，支援隱藏模式；保留原生取消追蹤流程。
// @author       Haruz & ChatGPT
// @match        https://www.threads.com/*
// @match        https://threads.com/*
// @match        https://www.threads.net/*
// @match        https://threads.net/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  const KEY = 'tfg-mode-v1'; // 沿用舊版設定，更新後無須重新設定。
  const MODES = Object.freeze({ CONFIRM: 'confirm', HIDE: 'hide', OFF: 'off' });
  const DURATION_MS = 8000;
  const MIN_SECOND_CLICK_MS = 500; // 連續雙擊不應立即視為確認。
  const CONTROL_SELECTOR = 'button, [role="button"], [role="menuitem"]';
  const HIDE_ATTRIBUTE = 'data-threads-follow-guard-hide';
  const ARMED_ATTRIBUTE = 'data-threads-follow-guard-armed';

  const FOLLOW_LABELS = [
    /^追蹤$/i, /^追蹤對方$/i, /^回追$/i,
    /^关注$/i, /^回关$/i,
    /^follow$/i, /^follow\s+back$/i,
    /^follow\s+@[a-z0-9._]+$/i,
    /^フォロー$/i, /^フォローする$/i,
  ];
  const FOLLOWING_LABELS = [
    /^追蹤中$/i, /^已追蹤$/i, /^正在追蹤$/i,
    /^已关注$/i, /^正在关注$/i,
    /^following$/i, /^following\s+@[a-z0-9._]+$/i,
    /^フォロー中$/i,
    /^取消追蹤$/i, /^停止追蹤$/i,
    /^取消关注$/i, /^unfollow$/i,
  ];

  let mode = readMode();
  let pending = null;
  let gesture = null;
  let hideObserver = null;
  let hideRaf = 0;
  let hideStyle = null;
  let armedStyle = null;

  function readMode() {
    try {
      const saved = GM_getValue(KEY, MODES.CONFIRM);
      return Object.values(MODES).includes(saved) ? saved : MODES.CONFIRM;
    } catch (_) {
      return MODES.CONFIRM;
    }
  }

  function normalized(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function actionKind(el) {
    if (!(el instanceof Element) || el.closest('#tfg-confirm-hint')) return null;
    if (el.matches('[disabled], [aria-disabled="true"]')) return null;
    if (el.closest('nav, [role="navigation"], [role="tablist"], [role="tab"]')) return null;

    const labels = [
      el.getAttribute('aria-label'), el.getAttribute('title'),
      el.innerText, el.textContent,
    ].map(normalized).filter(Boolean);
    if (labels.some(label => FOLLOW_LABELS.some(pattern => pattern.test(label)))) return 'follow';
    if (labels.some(label => FOLLOWING_LABELS.some(pattern => pattern.test(label)))) return 'following';
    return null;
  }

  function getAction(event) {
    const node = event.target;
    if (!(node instanceof Element)) return null;
    const el = node.closest(CONTROL_SELECTOR);
    return el?.isConnected && actionKind(el) ? el : null;
  }

  function consume(event) {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  }

  function ensureArmedStyle() {
    if (armedStyle?.isConnected) return;
    armedStyle = document.createElement('style');
    armedStyle.textContent = `[${ARMED_ATTRIBUTE}="1"] { outline: 2px solid #f59e0b !important; outline-offset: 3px !important; }`;
    (document.head || document.documentElement).appendChild(armedStyle);
  }

  function closeConfirm() {
    if (!pending) return;
    const { target, host, timeout } = pending;
    pending = null;
    clearTimeout(timeout);
    target.removeAttribute(ARMED_ATTRIBUTE);
    host.remove();
  }

  function openConfirm(target) {
    closeConfirm();
    ensureArmedStyle();
    target.setAttribute(ARMED_ATTRIBUTE, '1');
    const host = document.createElement('div');
    host.id = 'tfg-confirm-hint';
    host.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none;max-width:calc(100vw - 32px);';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      *,*::before,*::after { box-sizing:border-box; }
      .hint { width:max-content;max-width:100%;background:#222;color:#fff;border:1px solid #555;
        border-radius:12px;padding:12px 16px;box-shadow:0 8px 28px rgba(0,0,0,.35);
        font:600 14px/1.5 system-ui,-apple-system,sans-serif;text-align:center; }
      small { display:block;color:#ddd;font-weight:400;font-size:12px;margin-top:2px; }
    </style><div class="hint" role="status" aria-live="polite">
      已攔截追蹤！再次點擊<em>同一個追蹤按鈕</em>即可確認。
      <small>8 秒內有效；按 Esc 或點擊其他位置取消。</small>
    </div>`;
    (document.body || document.documentElement).appendChild(host);
    pending = {
      target, label: targetLabel(target), host, started: performance.now(),
      timeout: setTimeout(cancelGesture, DURATION_MS),
    };
  }

  // 動態名單可能重用同一個按鈕，帳號標籤變動時需重新確認。
  function targetLabel(target) {
    return [target.getAttribute('aria-label'), target.title, target.textContent].map(normalized).join('\n');
  }

  function sameTarget(state, target) {
    return state && state.target === target && target.isConnected && state.label === targetLabel(target);
  }

  function samePending(target) {
    return sameTarget(pending, target) && performance.now() - pending.started < DURATION_MS &&
      actionKind(target) === 'follow';
  }

  function canConfirm(target) {
    return samePending(target) && performance.now() - pending.started >= MIN_SECOND_CLICK_MS;
  }

  function clearGesture() {
    if (gesture) clearTimeout(gesture.timeout);
    gesture = null;
  }

  function cancelGesture() {
    clearGesture();
    closeConfirm();
  }

  // 第一次攔截，第二次只放行同一按鈕的可信任原生操作。
  function startGesture(event, target) {
    const approved = event.isTrusted && canConfirm(target);
    if (approved) closeConfirm();
    else if (!samePending(target)) openConfirm(target);
    gesture = {
      target, label: targetLabel(target), approved, pointerId: event.pointerId, key: event.key,
      timeout: setTimeout(clearGesture, DURATION_MS),
    };
    if (!approved) consume(event);
  }

  function startPointerGesture(event) {
    if (mode === MODES.OFF || event.button !== 0) return;
    clearGesture();
    const target = getAction(event);
    if (mode === MODES.HIDE) {
      if (target) consume(event);
      return;
    }
    if (!target || actionKind(target) !== 'follow') {
      closeConfirm();
      return;
    }
    startGesture(event, target);
  }

  function handleMouseDown(event) {
    // pointerdown 後的相容滑鼠事件沿用同一手勢；無 pointerdown 時獨立判斷。
    if (gesture && gesture.pointerId !== undefined && sameTarget(gesture, getAction(event))) {
      if (!gesture.approved) consume(event);
      return;
    }
    startPointerGesture(event);
  }

  function finishGesture() {
    // 有些拖曳或中斷只收到 up，給瀏覽器短暫時間送出原生 click。
    clearTimeout(gesture.timeout);
    gesture.released = true;
    gesture.timeout = setTimeout(clearGesture, 400);
  }

  function handlePointerUp(event) {
    const target = getAction(event);
    if (mode === MODES.HIDE && target) { consume(event); return; }
    if (!gesture || gesture.key) return;
    if (!sameTarget(gesture, target) ||
        (event.pointerId !== undefined && event.pointerId !== gesture.pointerId)) {
      cancelGesture();
      if (target && actionKind(target) === 'follow') consume(event);
      return;
    }
    if (!gesture.approved) consume(event);
    finishGesture();
  }

  function handleClick(event) {
    if (mode === MODES.OFF) return;
    const target = getAction(event);
    if (mode === MODES.HIDE) {
      if (target) consume(event);
      return;
    }
    const active = gesture;
    clearGesture();
    if (!target || actionKind(target) !== 'follow') {
      closeConfirm();
      return;
    }
    if (sameTarget(active, target)) {
      const matches = active.key
        ? event.detail === 0 && (active.key === 'Enter' || active.released)
        : active.released && (event.pointerId === undefined || active.pointerId === undefined ||
            active.pointerId === event.pointerId);
      if (active.approved && event.isTrusted && matches) return;
      consume(event);
      return;
    }
    // 輔助操作可能直接送出可信任的 click，仍須對同一按鈕確認兩次。
    if (!active && canConfirm(target) && event.isTrusted) {
      closeConfirm();
      return;
    }
    if (!samePending(target)) openConfirm(target);
    consume(event);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && (pending || gesture)) {
      cancelGesture();
      consume(event);
      return;
    }
    if (mode === MODES.OFF || (event.key !== 'Enter' && event.key !== ' ')) return;
    const target = getAction(event);
    if (!target) return;
    if (mode === MODES.HIDE) { consume(event); return; }
    if (actionKind(target) !== 'follow') return;
    if (event.repeat) { consume(event); return; }
    clearGesture();
    startGesture(event, target);
  }
  function handleKeyUp(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = getAction(event);
    if (mode === MODES.HIDE && target) { consume(event); return; }
    if (gesture?.key !== event.key) return;
    if (!sameTarget(gesture, target)) {
      cancelGesture();
      return;
    }
    if (!gesture.approved) consume(event);
    finishGesture();
  }

  function ensureHideStyle() {
    if (hideStyle?.isConnected) return;
    hideStyle = document.createElement('style');
    hideStyle.textContent = `[${HIDE_ATTRIBUTE}="1"] { display:none !important; }`;
    (document.head || document.documentElement).appendChild(hideStyle);
  }
  function updateHidden() {
    hideRaf = 0;
    if (mode !== MODES.HIDE) return;
    ensureHideStyle();
    document.querySelectorAll(CONTROL_SELECTOR).forEach(el => {
      const kind = actionKind(el);
      if (kind === 'follow' || kind === 'following') el.setAttribute(HIDE_ATTRIBUTE, '1');
      else el.removeAttribute(HIDE_ATTRIBUTE);
    });
  }
  function scheduleHiddenUpdate() {
    if (!hideRaf) hideRaf = requestAnimationFrame(updateHidden);
  }
  function stopHiddenMode() {
    hideObserver?.disconnect();
    hideObserver = null;
    if (hideRaf) cancelAnimationFrame(hideRaf);
    hideRaf = 0;
    document.querySelectorAll(`[${HIDE_ATTRIBUTE}]`).forEach(el => el.removeAttribute(HIDE_ATTRIBUTE));
    hideStyle?.remove();
    hideStyle = null;
  }
  function startHiddenMode() {
    if (!document.documentElement) {
      document.addEventListener('DOMContentLoaded', () => {
        if (mode === MODES.HIDE && !hideObserver) startHiddenMode();
      }, { once: true });
      return;
    }
    if (hideObserver) return;
    hideObserver = new MutationObserver(scheduleHiddenUpdate);
    hideObserver.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['aria-label', 'title', 'disabled', 'aria-disabled'],
    });
    scheduleHiddenUpdate();
  }
  function setMode(newMode) {
    if (!Object.values(MODES).includes(newMode)) return;
    cancelGesture();
    stopHiddenMode();
    mode = newMode;
    try { GM_setValue(KEY, mode); } catch (_) { /* 僅本次生效 */ }
    if (mode === MODES.HIDE) startHiddenMode();
    console.info('[Threads Follow Guard] Mode:', mode);
  }

  GM_registerMenuCommand('✅ 二次實體點擊確認（預設）', () => setMode(MODES.CONFIRM));
  GM_registerMenuCommand('🙈 隱藏追蹤／取消追蹤按鈕', () => setMode(MODES.HIDE));
  GM_registerMenuCommand('⏸ 停用保護（直到再次切換）', () => setMode(MODES.OFF));

  // 使用 capture 階段，避免首次手勢抵達 Threads 自身的事件處理器。
  window.addEventListener('pointerdown', startPointerGesture, true);
  window.addEventListener('mousedown', handleMouseDown, true);
  window.addEventListener('pointerup', handlePointerUp, true);
  window.addEventListener('mouseup', handlePointerUp, true);
  window.addEventListener('pointercancel', cancelGesture, true);
  window.addEventListener('dragstart', cancelGesture, true);
  window.addEventListener('blur', cancelGesture);
  window.addEventListener('focusout', (event) => {
    if (gesture?.key || pending?.target === event.target) cancelGesture();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelGesture(); });
  window.addEventListener('click', handleClick, true);
  window.addEventListener('keydown', handleKeyDown, true);
  window.addEventListener('keyup', handleKeyUp, true);
  if (mode === MODES.HIDE) startHiddenMode();
})();
