/* =========================================================
 * os105.js（3.4 版）— 全測站面板（仿 Topcon OS-105），只用於試題四
 *
 * 度盤、轉動、望遠鏡畫面沿用 theodolite.js；本檔負責面板、螢幕、測距與量儀器高。
 *   電源：右上角綠色鍵，短按開機，按住約 1 秒關機
 *   開機：電子氣泡畫面 → 按「跳出」或 ESC 進入「基本測量」
 *   SHV 分頁：斜距、垂直角（天頂距）、水平角R
 *   SHV 距離分頁：斜距、高差、平距、垂直角、水平角R
 *   歸零：連按兩次；觀測：連續測距，按「停止」結束
 *   測距須照準稜鏡，否則顯示「無反射信號」
 * ========================================================= */
(function (G) {
  'use strict';
  const S = G.SU;
  const A = () => G.APP3, FI = () => G.FIELD._, TH = () => G.FIELD_THEO, DT = () => G.DT;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const fs = () => A().st.field;
  const ARM_MS = 3000;       // 歸零第二次按鍵的有效時間
  const CYCLE = 1500;        // 每次測距所需時間
  const PRISM_R = 0.03;      // 視線離稜鏡中心在此範圍內才有反射信號（m）
  const MARK = 0.236;        // 儀器高標誌至基座底面（說明書：236 mm）

  let meas = false, msg = '', timer = null, arm = 0, armT = null, boot = 0, offT = null;
  const os = () => { const c = fs().cur; return c.os || (c.os = { scr: 'tilt', tab: 0, dist: null }); };

  /* ---------------- 螢幕 ---------------- */
  const win = (title, body, soft, page = '') => `<div class="os-lcd"><div class="os-t"><span>${title}</span><button data-osk="ESC" aria-label="關閉">×</button></div>
    <div class="os-m"><div class="os-c">${body}</div><div class="os-st"><i class="bat"></i><span>0</span><span><small>ppm</small>0</span></div></div>
    <div class="os-sk">${soft.map(([k, l, b]) => `<button${k ? ` data-osk="${k}"` : ' disabled'}${b ? ' class="b"' : ''}>${l}</button>`).join('')}<em>${page}</em></div></div>`;
  function lcdHTML() {
    const f = fs(), c = f && f.cur;
    if (!c || !c.power) return '<div class="os-lcd off"></div>';
    if (Date.now() < boot) return '<div class="os-lcd boot"><b>OS-105</b></div>';
    const o = os();
    if (o.scr === 'tilt') {
      return win('電子氣泡', `<div class="os-tilt"><div><p>X<b>0°00'02"</b></p><p>Y<b>-0°00'01"</b></p></div>
        <svg viewBox="0 0 100 100"><g fill="none" stroke="#1d4ed8"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="18"/><path d="M50 2V98M2 50H98" stroke-dasharray="4 3"/></g><circle cx="51" cy="49" r="11" fill="#93c5fd" stroke="#1d4ed8"/></svg></div>`,
        [['', ''], ['', ''], ['', ''], ['ESC', '跳出', 1]]);
    }
    if (o.scr === 'edm') {
      return win('EDM', '<div class="os-edm"><p>測距模式<b>精測（連續）</b></p><p>反射體<b>稜鏡</b></p><p>稜鏡常數<b>0 mm</b></p></div>', [['', ''], ['', ''], ['', ''], ['ESC', '確定', 1]]);
    }
    const d = o.dist, m = v => `${S.fmtNum(v, 3)}<sup>m</sup>`;
    const row = (l, v, cls = '') => `<p class="${cls}"><i>${l}</i><b>${v}</b></p>`;
    const sd = row('斜距', d ? m(d.sd) : msg, d || msg === '<<<' ? '' : 'tx');
    const ang = row('垂直角', S.fmtDMS(DT().curV())) + row('水平角R', S.fmtDMS(DT().curHR()), arm ? 'blink' : '');
    const body = `<div class="os-tabs"><button data-osk="T0" class="${o.tab === 0 ? 'on' : ''}">SHV</button><button data-osk="T1" class="${o.tab === 1 ? 'on' : ''}">SHV距離</button><button data-osk="T2">圖形</button></div>
      <div class="os-rows r${o.tab === 1 ? 5 : 3}">${sd}${o.tab === 1 ? row('高差', d ? m(d.vd) : '') + row('平距', d ? m(d.hd) : '') : ''}${ang}</div>`;
    return meas ? win('基本測量', body, [['', ''], ['', ''], ['', ''], ['STOP', '停止', 1]])
      : win('基本測量', body, [['EDM', 'EDM'], ['TILT', '電子氣泡'], ['0SET', '歸零'], ['MEAS', '觀測', 1]], 'P1');
  }

  /* ---------------- 面板 ---------------- */
  function panelHTML() {
    const K = (k, l, cls = '') => `<button class="os-k ${cls}" data-osk="${k}">${l}</button>`;
    const N = (n, t) => K('NUM', `${n}<small>${t}</small>`, 'n');
    return `<div class="os-panel"><div class="dt-lcd-slot">${lcdHTML()}</div>
      <div class="os-keys">
        ${K('ESC', 'ESC')}${K('STAR', '★')}${K('LIGHT', '☼')}${K('POWER', '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"><path d="M7.5 6.5a7.5 7.5 0 1 0 9 0M12 3v8"/></svg>', 'pw')}
        ${K('TAB', 'TAB')}${N(7, 'ABC')}${N(8, 'DEF')}${N(9, 'GHI')}
        ${K('NUM', 'B.S.')}${N(4, 'JKL')}${N(5, 'MNO')}${N(6, 'PQR')}
        ${K('NUM', 'S.P.')}${N(1, 'STU')}${N(2, 'VWX')}${N(3, 'YZ!')}
        ${K('FUNC', 'FUNC', 'fn')}${N(0, '/_&amp;')}${N('•', '*?$')}${N('±', '#%@')}
        <span class="os-pad">${K('LEFT', '◀')}${K('RIGHT', '▶')}</span>${K('TARGET', '◐')}${K('PRG', 'PRG')}
        <span class="os-sp"></span>${K('ENT', 'ENT', 'ent')}${K('NUM', 'SHIFT', 'sh')}
      </div></div>`;
  }
  /** 螢幕會隨測距重繪，故以 pointerdown 委派處理；鍵盤操作走 click（detail 為 0） */
  function bind(root) {
    const hit = e => { const b = e.target.closest('[data-osk]'); return b && !b.disabled ? b.dataset.osk : null; };
    root.addEventListener('pointerdown', e => {
      const k = hit(e); if (!k) return;
      if (k === 'POWER' && fs().cur.power) { clearTimeout(offT); offT = setTimeout(() => { offT = null; powerOff(); }, 900); return; }
      key(k);
    });
    const up = () => { if (offT) { clearTimeout(offT); offT = null; A().toast('關機請按住電源鍵約 1 秒'); } };
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => root.addEventListener(t, up));
    root.addEventListener('click', e => { const k = hit(e); if (k && e.detail === 0) { if (k === 'POWER' && fs().cur.power) powerOff(); else key(k); } });
  }
  const show = () => { DT().refreshLCD(); A().saveDraft(); };
  function powerOff() { stop(); fs().cur.power = false; boot = 0; show(); A().toast('電源關閉'); }
  function key(k) {
    const c = fs().cur; if (!c) return;
    if (k === 'POWER') {
      Object.assign(c, { power: true, hr: 'R', hold: false }); c.os = { scr: 'tilt', tab: 0, dist: null };
      stop(); boot = Date.now() + 1000; setTimeout(() => DT().refreshLCD(), 1050); show();
      return;
    }
    if (!c.power) return A().toast('儀器尚未開機，請先按右上角綠色電源鍵');
    if (Date.now() < boot) return;
    const o = os();
    if (o.scr !== 'obs') {
      if (k === 'ESC' || k === 'ENT') { o.scr = 'obs'; show(); }
      return;
    }
    if (k === 'STOP' || (meas && (k === 'ENT' || k === 'ESC'))) { stop(); show(); return; }
    if (k === 'T0' || k === 'T1') o.tab = +k[1];
    else if (k === 'LEFT') o.tab = 0;
    else if (k === 'RIGHT') o.tab = 1;
    else if (k === 'TAB') o.tab = 1 - o.tab;
    else if (meas) return;
    else if (k === 'MEAS' || k === 'ENT') return start();
    else if (k === 'TILT') o.scr = 'tilt';
    else if (k === 'EDM' || k === 'TARGET') o.scr = 'edm';
    else if (k === '0SET') {
      clearTimeout(armT);
      if (arm && Date.now() - arm < ARM_MS) { arm = 0; DT().setHR(0); A().toast('水平角已歸零 0°00\'00"'); DT().draw(); }
      else { arm = Date.now(); armT = setTimeout(() => { arm = 0; DT().refreshLCD(); }, ARM_MS); A().toast('水平角閃爍中：再按一次「歸零」'); }
    } else if (k !== 'ESC') { A().toast('本題用不到這個按鍵'); return; }
    show();
  }

  /* ---------------- 測距 ---------------- */
  function start() { const o = os(); meas = true; o.dist = null; msg = '<<<'; clearTimeout(timer); timer = setTimeout(cycle, CYCLE); show(); }
  function stop() { meas = false; clearTimeout(timer); timer = null; msg = ''; clearTimeout(armT); arm = 0; }
  /** 視線上的稜鏡：回傳斜距真值，沒有則為 null */
  function target() {
    const f = fs(), p = DT().ensurePoint(f), st = f.scene.stations[f.cur.id];
    for (const id in f.scene.pts) {
      const q = f.scene.pts[id];
      if (!(q.t > 0) || Math.hypot(q.x - st.x, q.y - st.y) < 1.3) continue;
      const { d, az, Z } = TH().trueDir(id);
      const sd = d / S.sinD(Z), off = Math.hypot(S.wrap180(az - p.az) * S.sinD(Z), Z - p.Z) * S.D2R * sd;
      if (off <= PRISM_R) return sd;
    }
    return null;
  }
  function cycle() {
    if (!meas || !fs() || !fs().cur || !$('.os-panel')) return stop();
    const o = os(), t = target();
    if (t === null) { o.dist = null; msg = '無反射信號'; } else {
      // 平距、高差由斜距與螢幕上的天頂距計算
      const sd = S.rnd(t + S.noise(0.0012), 3), V = DT().curV(), Z = V > 180 ? 360 - V : V;
      o.dist = { sd, hd: S.rnd(sd * S.sinD(Z), 3), vd: S.rnd(sd * S.cosD(Z), 3), az: DT().ensurePoint().az, Z: DT().ensurePoint().Z };
    }
    timer = setTimeout(cycle, CYCLE); show();
  }
  /** 望遠鏡轉離剛才測距的方向（超過 1′）時，清除螢幕上的距離，避免誤記 */
  function moved() {
    const c = fs().cur, o = c && c.os; if (!o || !o.dist) return;
    const p = DT().ensurePoint();
    if (Math.abs(S.wrap180(p.az - o.dist.az)) > 1 / 60 || Math.abs(p.Z - o.dist.Z) > 1 / 60) { o.dist = null; msg = meas ? '<<<' : ''; }
  }

  /* ---------------- 量儀器高：儀器側面圖，自行選擇量到哪個位置 ---------------- */
  // 側面圖以實機側面照片的比例繪製：圖中 1 單位 = 0.351 mm，基座底面 y = 975
  const U = 0.351, SC = 0.42, CX = 210, BY = 440;
  const FEAT = [0, 44, 116, 182, 236, 310, 348];   // 可吸附的部位（基座底面以上 mm）
  const yOf = h => BY - h / U * SC;
  let pick = 150;
  const SIDE = `<g transform="translate(${CX},${BY}) scale(${SC}) translate(-290,-975)" stroke="#222" stroke-width="2.5" stroke-linejoin="round">
    <path d="M168 120 L132 135 L126 340 Q130 430 160 480 Z M412 120 L470 135 L478 230 Q470 400 412 500 Z" fill="#d9a93f"/>
    <path d="M120 225h12v85h-12z M474 232h14v92h-14z" fill="#222"/>
    <path d="M160 505 L112 518 L2 835 L24 866 L70 852 L166 690 Z M414 505 L452 518 L560 835 L540 862 L494 846 L412 690 Z" fill="#2b2d31"/>
    <path d="M125 790 H465 L475 880 H105 Z" fill="#26282b"/><rect x="135" y="925" width="312" height="50" rx="6" fill="#1b1c1e"/>
    <rect x="95" y="872" width="105" height="76" rx="10" fill="#3a3c40"/><rect x="385" y="872" width="105" height="76" rx="10" fill="#3a3c40"/>
    <path d="M196 0 H384 L404 92 H176 Z" fill="#e0b040"/>
    <path d="M168 93 H410 L414 560 Q408 640 402 700 L404 848 H200 L162 832 Q152 720 158 560 Z" fill="#e8b94a"/>
    <path d="M286 10V600M283 688V712" fill="none" stroke="#a67c22"/>
    <g fill="#222"><circle cx="188" cy="150" r="10"/><circle cx="386" cy="150" r="10"/><circle cx="172" cy="517" r="10"/><circle cx="394" cy="522" r="10"/></g>
    <circle cx="280" cy="645" r="33" fill="#f0c452"/><rect x="236" y="716" width="104" height="36" rx="4" fill="#5b4a1e"/><text x="288" y="742" font-size="23" font-weight="700" text-anchor="middle" fill="#fff" stroke="none" font-family="Arial">OS-105</text>
    <g fill="#2b2d31"><rect x="20" y="418" width="138" height="74" rx="10"/><circle cx="112" cy="795" r="50"/><rect x="408" y="642" width="66" height="60"/><circle cx="478" cy="692" r="58"/></g>
    <path d="M155 303h22M392 303h21" stroke="#111" stroke-width="5"/></g>`;
  function sideSVG() {
    const y = yOf(pick), nail = 556;
    return `<svg id="hiSvg" viewBox="0 0 420 590" width="100%"><rect width="420" height="590" fill="#e8f0f6"/><rect y="560" width="420" height="30" fill="#a9c58b"/>
      <g stroke="#6b4f2a" stroke-width="9" stroke-linecap="round"><path d="M180 455 L120 560 M240 455 L300 560 M210 455 V${nail - 26}" fill="none" stroke="#b98a4a"/></g>
      <rect x="0" y="498" width="420" height="12" fill="#e8f0f6"/><path d="M95 498H325M95 510H325" stroke="#888" stroke-dasharray="5 4"/><text x="332" y="509" font-size="11" fill="#666">（腳架中段省略）</text>
      <rect x="${CX - 9}" y="${nail}" width="18" height="24" fill="#c8a165" stroke="#6b4f2a"/><circle cx="${CX}" cy="${nail}" r="3.5" fill="#777" stroke="#222"/>
      <rect x="150" y="${BY}" width="120" height="16" rx="3" fill="#8a6a3a" stroke="#4a3517"/>${SIDE}
      <path d="M${CX} ${nail} L${CX + 62} ${y}" stroke="#fff" stroke-width="7"/><path d="M${CX} ${nail} L${CX + 62} ${y}" stroke="#333" stroke-width="7" stroke-dasharray="1 5" opacity=".7"/>
      <line x1="20" y1="${y}" x2="400" y2="${y}" stroke="#e00" stroke-width="1.4"/><path d="M400 ${y} l14 -9 v18 z M20 ${y} l-14 -9 v18 z" fill="#e00"/>
      <text x="${CX + 16}" y="579" font-size="12" fill="#222">鋼釘頂（捲尺零點）</text></svg>`;
  }
  function heightView() {
    const f = fs(), sc = f.scene;
    if (!f.cur) return A().toast('請先選擇測站並整置儀器');
    const exam = A().st.mode === 'exam';
    const EMPTY = '<div class="hi-wait">按「量到紅線位置」後，這裡顯示捲尺讀數</div>';
    $('#ovl').innerHTML = `<div class="ovl"><div class="ovl-box hi-box">
      <div class="ovl-h"><b>捲尺量儀器高（${f.cur.id} 點）</b><span><button class="btn" id="hiBook">記錄本</button> <button class="btn" data-close>關閉</button></span></div>
      <div class="hi-in"><div class="hi-fig" id="hiFig">${sideSVG()}</div>
      <div class="hi-side"><p>捲尺零點放在鋼釘頂。拖曳紅線或點儀器側面，選擇量到哪個位置。</p>
        ${exam ? '' : '<p class="note">儀器高是鋼釘頂到望遠鏡橫軸的高度。機身兩側有代表這個高度的標誌，請自己找出來；量錯不會提醒，交卷後才列出差值。</p>'}
        <div class="hi-mv">微調紅線：<button class="btn" data-h="1">▲ 1mm</button> <button class="btn" data-h="-1">▼ 1mm</button></div>
        <button class="btn primary" id="hiGo">量到紅線位置</button></div>
      <div id="hiOut">${EMPTY}</div></div></div></div>`;
    $('#ovl [data-close]').onclick = FI().closeOverlays;
    $('#hiBook').onclick = () => FI().openBook(true);
    const fig = $('#hiFig');
    const set = h => { pick = Math.max(0, Math.min(355, h)); fig.innerHTML = sideSVG(); $('#hiOut').innerHTML = EMPTY; };
    const at = e => {
      const r = fig.getBoundingClientRect(), h = (BY - (e.clientY - r.top) * 590 / r.height) * U / SC;
      const near = FEAT.find(x => Math.abs(x - h) <= 5);
      set(near === undefined ? h : near);
    };
    let drag = false;
    fig.addEventListener('pointerdown', e => { drag = true; fig.setPointerCapture(e.pointerId); at(e); });
    fig.addEventListener('pointermove', e => { if (drag) at(e); });
    ['pointerup', 'pointercancel'].forEach(t => fig.addEventListener(t, () => { drag = false; }));
    $$('#ovl [data-h]').forEach(b => b.onclick = () => set(pick + +b.dataset.h));
    $('#hiGo').onclick = () => {
      const v = sc.instH - MARK + pick / 1000 + S.noise(0.0004);
      $('#hiOut').innerHTML = `<div class="tape-c">${TH().tapeSVG(v)}</div><p class="note">紅色細線為量測位置。最小刻劃 2mm，每 10cm 標公分數，紅色小字為公尺數。請估讀至 mm。</p>`;
    };
  }

  G.OS105 = { lcdHTML, panelHTML, bind, key, stop, moved, heightView, MARK, _: { target, setPick: h => { pick = h; } } };
})(window);
