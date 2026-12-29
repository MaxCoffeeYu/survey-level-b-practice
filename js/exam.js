/* =========================================================
 * exam.js — 模式 4：檢定模式（測試版：試題四、五、九、十）
 *
 * 答案紙：以應檢參考資料之原頁（img/exam/pNN.svg）為底圖，輸入格依原表格線坐標疊放，
 *         坐標單位為 PDF 的 pt（A4：595.32 × 841.92），位置與公告表格完全相同。
 * 流程：登入（學號、姓名、密碼）→ 宣布開始 → 外業觀測 → 報告完成 → 監評發給已知資料、自行抄錄並歸還
 *       → 內業計算 → 交卷（試題五：室內計算 40 分 → 放樣答案紙 → 實地測設 40 分）
 * 評分：將答案紙內容（依應檢人自填之點號）轉成各題既有欄位，沿用原評分程式。
 * ========================================================= */
(function (G) {
  'use strict';
  const S = G.SU, E = G.SE, F = G.FORMS, esc = F.esc;
  const A = () => G.APP3, FI = () => G.FIELD._, SK = () => G.FIELD_STAKE;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  // 公開網站使用雲端後台；本機測試使用同一主機的 exam-server
  const API = location.hostname === 'maxcoffeeyu.github.io' ? 'https://survey-exam.maxcoffeeyu.workers.dev' : '';
  const PW = 595.32, PH = 841.92;
  const st = () => A().st, ex = () => st().exam, now = () => Date.now();

  /* ---------------- 答案紙欄位定義 ---------------- */
  /** 欄位：id、頁、框線坐標、類型（num/dms/sta/text/area/expr）、o：d 小數位、lk 何時可填（obs 外業、calc 內業） */
  const cell = (id, p, x0, y0, x1, y1, t, o) => Object.assign({ id, p, x0, y0, x1, y1, t }, o);
  const line = (id, p, x0, x1, y, t, o) => cell(id, p, x0, y - 14.5, x1, y, t, o);
  const N3 = { d: 3 }, OBS = { d: 3, lk: 'obs' }, CAL = { d: 3, lk: 'calc' };
  const AX = [120.4, 155.1, 189.6, 224.3, 258.9, 293.5, 328.1, 362.9, 397.4, 432.1, 466.8, 501.3, 536.1];
  /** 度｜分｜秒 三格 × 四欄（正鏡、倒鏡、平均、結果） */
  function angleRow(id, p, y0, y1, skipLast) {
    const out = [];
    ['L', 'R', 'M', 'A'].forEach((c, ci) => {
      if (c === 'A' && skipLast) return;
      for (let k = 0; k < 3; k++) out.push(cell(`${id}_${c}`, p, AX[ci * 3 + k], y0, AX[ci * 3 + k + 1], y1, 'part', { part: k, lk: ci < 2 ? 'obs' : undefined }));
    });
    return out;
  }
  const HEAD = (p, y0, y1, yd) => ({ p, y0, y1, yd });   // 應檢人姓名／准考證號碼／檢定日期 列

  const FORM = {
    4: () => {
      const f = [line('st', 43, 116.7, 146.7, 187.2, 'text')];
      const hy = [269.2, 291.9, 314.6, 337.2, 359.9];
      f.push(cell('h_st', 43, 75, 269.2, 97.7, 359.9, 'text'));
      for (let r = 0; r < 4; r++) f.push(cell(`h${r}_pt`, 43, 97.7, hy[r], 120.4, hy[r + 1], 'text'), ...angleRow('h' + r, 43, hy[r], hy[r + 1], r === 0));
      const dy = [408.4, 422.7, 437, 451.3];
      f.push(cell('d_st', 43, 75, 408.4, 120.2, 451.3, 'text'));
      for (let r = 0; r < 3; r++) f.push(cell(`d${r}_pt`, 43, 120.2, dy[r], 165.2, dy[r + 1], 'text'), cell(`d${r}_1`, 43, 165.2, dy[r], 264.2, dy[r + 1], 'num', OBS), cell(`d${r}_2`, 43, 264.2, dy[r], 363.3, dy[r + 1], 'num', OBS), cell(`d${r}_m`, 43, 363.3, dy[r], 462.3, dy[r + 1], 'num', N3));
      f.push(cell('i_st', 43, 75, 497.3, 132, 511.6, 'text'), cell('i_v', 43, 132, 497.3, 243, 511.6, 'num', OBS));
      const ty = [557.6, 571.9, 586.2, 600.6];
      for (let r = 0; r < 3; r++) f.push(cell(`t${r}_pt`, 43, 75, ty[r], 141.5, ty[r + 1], 'text'), cell(`t${r}_v`, 43, 141.5, ty[r], 262, ty[r + 1], 'num', OBS));
      const zy = [662.6, 685.4, 708.1, 730.8];
      f.push(cell('z_st', 43, 75, 662.6, 97.7, 730.8, 'text'));
      for (let r = 0; r < 3; r++) f.push(cell(`z${r}_pt`, 43, 97.7, zy[r], 120.4, zy[r + 1], 'text'), ...angleRow('z' + r, 43, zy[r], zy[r + 1]));
      // 內業計算 (2/3)
      f.push(cell('calc1', 44, 50.5, 230, 544.5, 595.5, 'area', { lk: 'calc' }));
      const cy = [629.3, 643.5, 657.8, 672.1];
      ['A', 'B', 'C'].forEach((q, r) => f.push(cell('N' + q, 44, 153.2, cy[r], 315.3, cy[r + 1], 'num', CAL), cell('E' + q, 44, 315.3, cy[r], 462.3, cy[r + 1], 'num', CAL)));
      f.push(cell('area', 44, 194.3, 686.4, 543.8, 702.9, 'num', { d: 2, lk: 'calc' }));
      [174.3, 297.6, 420.8, 543.8].slice(0, 3).forEach((x, k, a) => f.push(cell('angInA', 44, x, 733.3, a[k + 1] || 543.8, 748.6, 'part', { part: k, lk: 'calc' })));
      // (3/3)
      f.push(cell('calc2', 45, 57, 126, 543.5, 705.5, 'area', { lk: 'calc' }));
      f.push(cell('dHBC', 45, 418.2, 706.3, 543.8, 720.8, 'num', CAL), cell('gBC', 45, 418.2, 720.8, 543.8, 737, 'num', { d: 2, lk: 'calc' }), cell('dV', 45, 418.2, 737, 543.8, 753.2, 'num', { d: 1, lk: 'calc' }));
      // 已知資料
      [['P', 276.4, 302], ['Q', 302, 327.5]].forEach(([q, y0, y1]) => f.push(cell('k_' + q + 'N', 46, 122, y0, 202.8, y1, 'num', CAL), cell('k_' + q + 'E', 46, 202.8, y0, 282.2, y1, 'num', CAL), cell('k_' + q + 'H', 46, 282.2, y0, 346.3, y1, 'num', CAL)));
      f.push(cell('k_Hd', 46, 307.2, 353, 391.8, 378.5, 'num', CAL));
      return {
        q: 42, ans: [43, 44, 45], known: 46, names: ['答案紙 (1/3) 觀測記錄', '答案紙 (2/3)', '答案紙 (3/3)'], fields: f,
        heads: [HEAD(43, 157.8, 174, 171), { p: 44, nameOnly: [127.6, 72.4, 198.4, 87.9] }, { p: 45, nameOnly: [127.6, 72.4, 198.4, 88.5] }, { p: 46, nameOnly: [127.6, 100, 198.4, 125.4] }]
      };
    },
    5: () => {
      const I = { lk: 'calc' };
      const f = [
        line('T', 55, 188.4, 290.6, 431.7, 'num', N3), line('staA', 55, 208.4, 310.4, 451.8, 'sta', I), line('staP', 55, 206.3, 308.4, 471.8, 'sta', I),
        line('NA', 55, 228.4, 330.4, 491.7, 'num', N3), line('EA', 55, 389.1, 491.1, 491.7, 'num', N3), line('NP', 55, 226.4, 328.4, 511.8, 'num', N3), line('EP', 55, 387.1, 489.1, 511.8, 'num', N3),
        cell('calc1', 55, 62, 617, 540, 778, 'area')
      ];
      const six = (pre, p, ys) => ['SF', 'SA', 'SP'].forEach((q, i) => {
        const a = i === 1 ? [147.6, 249.6, 346.6, 448.6] : [149.3, 251.3, 350, 452];
        f.push(line(pre + 'phi' + q, p, a[0], a[1], ys[i], 'dms'), line(pre + 'd' + q, p, a[2], a[3], ys[i], 'num', N3));
      });
      six('', 55, [551.7, 571.8, 591.8]);
      six('s_', 56, [337.7, 362.7, 387.8]);
      // 術科測試辦理單位提供之數據（已印於答案紙）
      const prt = [['I', 153.9, 184, 268.7], ['R', 245.9, 275.9, 268.7], ['staV', 393.5, 471.7, 268.7]].map(([k, x0, x1, y]) => line('p_' + k, 55, x0, x1, y, 'print', { k }));
      ['D', 'V', 'S', 'F'].forEach((q, r) => { const y = 311.8 + r * 20.5; prt.push(cell('p_' + q + 'N', 55, 217.4, y, 338.8, y + 20.5, 'print', { k: q + 'N' }), cell('p_' + q + 'E', 55, 338.8, y, 470.5, y + 20.5, 'print', { k: q + 'E' })); });
      return { q: 54, ans: [55], set: 56, names: ['答案紙'], fields: f.concat(prt), heads: [HEAD(55, 130.3, 150.9, 148.2), HEAD(56, 165.4, 190.8, 187.2)] };
    },
    9: () => {
      const f = [], X = [71, 133.4, 215.5, 297.6, 379.8, 462, 543.8], Y = [192.6, 229.1, 265.6, 302.1, 338.7, 375.2, 411.7, 448.1];
      for (let r = 0; r < 7; r++) {
        const y0 = Y[r], y1 = Y[r + 1], ym = (y0 + y1) / 2, a = 'a' + r;
        // 後視、轉點欄同一格內：上半寫改正數、下半寫讀數（同公告範例之寫法）
        f.push(cell(a + '_pt', 95, X[0], y0, X[1], y1, 'text'), cell(a + '_cb', 95, X[1], y0, X[2], ym, 'num', { d: 3, signed: true, tip: '上半格：改正數' }), cell(a + '_b', 95, X[1], ym, X[2], y1, 'num', { d: 3, lk: 'obs', tip: '下半格：讀數' }),
          cell(a + '_HI', 95, X[2], y0, X[3], y1, 'num', N3), cell(a + '_is', 95, X[3], y0, X[4], y1, 'num', OBS),
          cell(a + '_cf', 95, X[4], y0, X[5], ym, 'num', { d: 3, signed: true, tip: '上半格：改正數' }), cell(a + '_f', 95, X[4], ym, X[5], y1, 'num', { d: 3, lk: 'obs', tip: '下半格：讀數' }), cell(a + '_H', 95, X[5], y0, X[6], y1, 'num', N3));
      }
      f.push(line('W', 95, 137.8, 479.9, 481.8, 'expr'));
      const Y2 = [523.9, 545.1, 566.3, 587.7, 609, 630.2, 651.5, 672.7], X2 = [86.5, 146.5, 230.5, 314.5, 398.5, 482.5];
      for (let r = 0; r < 7; r++) ['pt', 'top', 'des', 'cut', 'fill'].forEach((c, i) => f.push(cell(`b${r}_${c}`, 95, X2[i], Y2[r], X2[i + 1], Y2[r + 1], c === 'pt' ? 'text' : 'num', N3)));
      f.push(cell('calc1', 95, 78.3, 705.5, 535.8, 759.5, 'area'));
      ['HA', 'HG', 'HpA', 'G1', 'G2', 'Lv'].forEach((k, i) => { const Yk = [143.2, 171.5, 199.8, 228.1, 256.6, 284.9, 313.2]; f.push(cell('k_' + k, 96, 248, Yk[i], 361.3, Yk[i + 1], 'num', { d: k[0] === 'G' ? 2 : k === 'Lv' ? 1 : 3, lk: 'calc' })); });
      return { q: 94, ans: [95], known: 96, names: ['答案紙'], fields: f, heads: [HEAD(95, 117.4, 133.5, 130.6), { p: 96, nameOnly: [300.7, 98, 378.7, 112.7] }] };
    },
    10: () => {
      const f = [], X = [168, 228, 288, 348, 408];
      [['f', [299.2, 327.5, 355.8, 384.3]], ['g', [477.8, 506.1, 534.4, 562.9]]].forEach(([pre, Y]) => {
        for (let r = 0; r < 3; r++) ['b', 'f', 'p', 'm'].forEach((c, i) => f.push(cell(`${pre}${r}_${c}`, 103, X[i], Y[r], X[i + 1], Y[r + 1], 'num', i < 2 ? OBS : N3)));
      });
      f.push(line('hAB', 103, 210.3, 276.3, 413, 'num', N3), line('hBA', 103, 210.3, 276.3, 595.9, 'num', N3), line('Wd', 103, 312.7, 390.7, 626.6, 'num', N3), line('hm', 103, 246.3, 324.3, 656.4, 'num', N3), line('HB', 103, 205.4, 283.4, 682.4, 'num', N3));
      const X2 = [102.8, 158, 241.6, 325.2, 409, 492.2], Y2 = [119.7, 133.9, 148.2, 162.5, 176.9, 191.2, 205.5, 219.7, 234, 248.3, 262.7, 277, 291.3, 305.6, 319.8];
      for (let r = 0; r < 14; r++) ['pt', 'b', 'HI', 'f', 'H'].forEach((c, i) => f.push(cell(`c${r}_${c}`, 104, X2[i], Y2[r], X2[i + 1], Y2[r + 1], c === 'pt' ? 'text' : 'num', c === 'b' || c === 'f' ? OBS : N3)));
      f.push(cell('calc1', 104, 154.2, 368.5, 542.7, 537.7, 'area', { lk: 'calc' }), cell('calc2', 104, 154.2, 538.2, 542.7, 609.7, 'area', { lk: 'calc' }));
      f.push(line('short', 104, 232.9, 316.9, 657.1, 'num', CAL), line('Hbal', 104, 250.9, 334.9, 672.7, 'num', CAL));
      [['HA', 154.3, 179.8, 3], ['Hd', 179.8, 205.3, 3], ['a', 205.3, 230.9, 1]].forEach(([k, y0, y1, d]) => f.push(cell('k_' + k, 105, 212.6, y0, 347.1, y1, 'num', { d, lk: 'calc' })));
      return { q: 102, ans: [103, 104], known: 105, names: ['觀測記錄及答案紙 (1/2)', '觀測記錄及答案紙 (2/2)'], fields: f, heads: [HEAD(103, 146.2, 162.3, 159.4), { p: 104, nameOnly: [278, 55, 374, 69.4] }, { p: 105, nameOnly: [300.7, 98, 378.7, 112.7] }] };
    }
  };
  const forms = {};
  const form = () => {
    const id = st().task.id;
    if (!forms[id]) { const f = forms[id] = FORM[id](), y = id === 9 ? 86.2 : 90.4; f.heads.push(HEAD(f.q, y, y + 16.1, y + 13.2)); }
    return forms[id];
  };
  const supports = t => !!FORM[t.id];

  /* ---------------- 答案紙內容 → 各題既有欄位 ---------------- */
  const half = s => String(s ?? '').replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[−–—]/g, '-').trim();
  const ptName = s => half(s).toUpperCase().replace(/點|\s/g, '');
  /** 算式末尾之結果：取最後一個等號後的第一個數字 */
  const lastNum = s => { const m = half(s).split('=').pop().replace(/\s/g, '').match(/[+-]?\d*\.?\d+/); return m ? m[0] : ''; };
  function derive() {
    const t = st().task, raw = ex().raw, vals = {}, link = {}, lost = [];
    const g = id => half(raw[id]);
    const dms = id => F.joinParts(g(id + '_0'), g(id + '_1'), g(id + '_2'));
    const put = (k, id, v) => { link[id] = k; const x = v === undefined ? g(id) : v; if (x !== '') vals[k] = x; };
    const show = (k, id) => { link[id] = k; };     // 僅供交卷後對照，不影響計分
    /** 依應檢人自填的點號對應各列；同一點號重複時取第一列 */
    const rows = (name, n, ids, valid, fn) => {
      const used = {};
      for (let r = 0; r < n; r++) {
        const p = ptName(raw[ids(r)]);
        const has = Object.keys(raw).some(k => k.startsWith(ids(r).replace('pt', '')) && !k.endsWith('_pt') && String(raw[k]).trim());
        if (valid.includes(p) && !used[p]) { used[p] = 1; fn(p, r); }
        else if (has) lost.push(`${name}第 ${r + 1} 列${p ? `點號「${p}」${used[p] ? '重複' : '無法辨識'}` : '未填點號'}`);
      }
    };
    if (t.id === 4) {
      const other = st().field.scene.known.st === 'P' ? 'Q' : 'P';
      rows('水平角記錄表', 4, r => `h${r}_pt`, [other, 'A', 'B', 'C'], (p, r) => {
        const b = p === other ? 'S_O' : 'S_' + p;
        ['L', 'R', 'M'].forEach(c => put(`${b}_${c}`, `h${r}_${c}`, dms(`h${r}_${c}`)));
        if (p !== other) put('ang' + p, `h${r}_A`, dms(`h${r}_A`));
      });
      rows('水平距離記錄表', 3, r => `d${r}_pt`, ['A', 'B', 'C'], (p, r) => { put(`d${p}1`, `d${r}_1`); put(`d${p}2`, `d${r}_2`); put('d' + p, `d${r}_m`); });
      put('iS', 'i_v');
      rows('稜鏡高記錄表', 3, r => `t${r}_pt`, ['A', 'B', 'C'], (p, r) => put('t' + p, `t${r}_v`));
      rows('縱角記錄表', 3, r => `z${r}_pt`, ['A', 'B', 'C'], (p, r) => { put(`Z${p}_L`, `z${r}_L`, dms(`z${r}_L`)); put(`Z${p}_R`, `z${r}_R`, dms(`z${r}_R`)); put('Z' + p, `z${r}_M`, dms(`z${r}_M`)); put('al' + p, `z${r}_A`, dms(`z${r}_A`)); });
      ['NA', 'EA', 'NB', 'EB', 'NC', 'EC', 'area', 'dHBC', 'gBC', 'dV'].forEach(k => put(k, k));
      put('angInA', 'angInA', dms('angInA'));
    }
    if (t.id === 5) ['T', 'staA', 'staP', 'NA', 'EA', 'NP', 'EP', 'phiSF', 'dSF', 'phiSA', 'dSA', 'phiSP', 'dSP'].forEach(k => { put(k, k); if (/S[FAP]$/.test(k)) show(k, 's_' + k); });
    if (t.id === 9) {
      const P7 = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], hk = p => p === 'A' ? 'H_A' : p === 'G' ? 'HGc' : 'H' + p;
      rows('縱斷面水準測量表', 7, r => `a${r}_pt`, P7, (p, r) => {
        const a = 'a' + r; put(hk(p), a + '_H');
        if (p === 'A' || p === 'D') { put('bs' + p, a + '_b'); put('cbs' + p, a + '_cb'); put(p === 'A' ? 'HI1' : 'HI2', a + '_HI'); }
        if (p === 'D' || p === 'G') { put('fs' + p, a + '_f'); put('cfs' + p, a + '_cf'); }
        if ('BCEF'.includes(p)) put('is' + p, a + '_is');
      });
      put('W', 'W', lastNum(raw.W));
      rows('挖填土深度表', 7, r => `b${r}_pt`, P7, (p, r) => { show(hk(p), `b${r}_top`); put('Hd' + p, `b${r}_des`); put('cut' + p, `b${r}_cut`); put('fill' + p, `b${r}_fill`); });
    }
    if (t.id === 10) {
      /** 高程差分列「＋」「－」兩欄 */
      const pm = (k, id) => {
        const p = g(id + '_p').replace(/^\+/, ''), m = g(id + '_m').replace(/^-/, '');
        if (p !== '' && m !== '') { vals[k] = '兩欄皆填'; link[id + '_p'] = link[id + '_m'] = k; return; }
        if (p !== '') put(k, id + '_p', p); else if (m !== '') put(k, id + '_m', '-' + m); else link[id + ((st().truth || {})[k] < 0 ? '_m' : '_p')] = k;
      };
      put('fA_bs', 'f0_b'); put('fT_bs', 'f1_b'); put('fT_fs', 'f1_f'); put('fB_fs', 'f2_f'); pm('fT_h', 'f1'); pm('fB_h', 'f2');
      put('bB_bs', 'g0_b'); put('bT_bs', 'g1_b'); put('bT_fs', 'g1_f'); put('bA_fs', 'g2_f'); pm('bT_h', 'g1'); pm('bA_h', 'g2');
      ['hAB', 'hBA', 'Wd', 'hm', 'HB', 'short', 'Hbal'].forEach(k => put(k, k));
      rows('外業水準高程記錄', 14, r => `c${r}_pt`, 'BCDEFGHIJKLMNO'.split(''), (p, r) => {
        const c = 'c' + r;
        if (p === 'B') { put('gB_bs', c + '_b'); put('HIg', c + '_HI'); show('HB', c + '_H'); } else { put('g' + p, c + '_f'); put('H' + p, c + '_H'); }
      });
    }
    const kn = st().field.scene.known;
    for (const k in st().defs) if (st().defs[k].role === 'known' && k in kn) { vals[k] = F.fmtVal(st().defs[k], kn[k]); if (form().known) link['k_' + k] = k; }
    return { vals, link, lost };
  }
  function sync() {
    const d = derive(), keep = {};
    ['errA', 'errP'].forEach(k => { if (st().vals && st().vals[k]) keep[k] = st().vals[k]; });
    st().vals = Object.assign(d.vals, keep);
    return d;
  }

  /* ---------------- 繪製答案紙 ---------------- */
  function locked(f) {
    const e = ex();
    if (st().submitted) return true;
    if (e.stage === 'field') return f.lk === 'calc' || f.p === form().known;
    if (e.stage === 'calc') return f.lk === 'obs';
    if (e.stage === 'indoor') return f.p !== 55;
    if (e.stage === 'setsheet') return f.p !== 56;
    return true;
  }
  const box = f => `left:${(f.x0 / PW * 100).toFixed(3)}%;top:${(f.y0 / PH * 100).toFixed(3)}%;width:${((f.x1 - f.x0) / PW * 100).toFixed(3)}%;height:${((f.y1 - f.y0) / PH * 100).toFixed(3)}%`;
  const fz = pt => `font-size:${(pt / PW * 100).toFixed(3)}cqw`;
  function pageHTML(p, link) {
    const e = ex(), fm = form(), kn = st().field.scene.known;
    let h = '';
    const say = (x0, y0, x1, y1, v, pt = 10.5) => { h += `<span class="xp" style="${box({ x0, y0, x1, y1 })};${fz(pt)}">${esc(v)}</span>`; };
    fm.heads.filter(x => x.p === p).forEach(x => {
      if (x.nameOnly) return say(...x.nameOnly, e.name);
      say(127.6, x.y0, 198.4, x.y1, e.name); say(269.3, x.y0, 347.3, x.y1, e.no);
      const [Y, M, D] = e.date; say(414, x.yd - 14, 443, x.yd, Y); say(456, x.yd - 14, 479, x.yd, M); say(492, x.yd - 14, 515, x.yd, D);
    });
    for (const f of fm.fields) {
      if (f.p !== p) continue;
      if (f.t === 'print') { say(f.x0, f.y0, f.x1, f.y1, f.k === 'I' ? String(+kn.I.toFixed(6)) : f.k === 'R' ? String(kn.R) : F.fmtVal(st().defs[f.k], kn[f.k]), f.k === 'staV' ? 10 : 11); continue; }
      const id = f.t === 'part' ? `${f.id}_${f.part}` : f.id, v = e.raw[id] ?? '', ro = locked(f);
      const k = link && link[f.id], dk = k ? ` data-k="${k}"${f.t === 'part' ? ` data-part="${f.part}"` : ''}` : '';
      const lab = `${f.tip || ''}`;
      if (f.t === 'area') h += `<textarea class="xi xa" data-x="${id}" style="${box(f)};${fz(10.5)}" spellcheck="false"${ro ? ' readonly' : ''}>${esc(v)}</textarea>`;
      else h += `<input class="xi x-${f.t}" data-x="${id}" data-f="${f.id}" data-t="${f.t}"${f.t === 'part' ? ` data-pi="${f.part}"` : ''}${dk} data-d="${f.d ?? ''}"${f.signed ? ' data-s="1"' : ''} style="${box(f)};${fz(Math.min(11, (f.y1 - f.y0) * 0.72))}" value="${esc(v)}" autocomplete="off" spellcheck="false"${lab ? ` title="${lab}"` : ''}${ro ? ' readonly tabindex="-1"' : ''}>`;
    }
    return `<div class="xs" data-page="${p}"><img src="img/exam/p${p}.svg" alt="公告答案紙第 ${p - 2} 頁" draggable="false">${h}</div>`;
  }
  function bindSheet(root) {
    root.addEventListener('input', e => {
      const el = e.target, id = el.dataset.x; if (!id || el.readOnly) return;
      ex().raw[id] = el.value;
      if (el.dataset.pi !== undefined && +el.dataset.pi < 2 && !e.isComposing) {
        const n = el.value.replace(/[^0-9]/g, '').length;
        if (n >= (+el.dataset.pi === 0 ? 3 : 2)) { const nx = root.querySelector(`[data-x="${el.dataset.f}_${+el.dataset.pi + 1}"]`); if (nx) { nx.focus(); nx.select(); } }
      }
      sync(); A().saveDraft();
    });
    root.addEventListener('focusout', e => {
      const el = e.target; if (!el.dataset || !el.dataset.x || el.readOnly || !el.value.trim()) return;
      const t = el.dataset.t, def = { t, d: el.dataset.d === '' ? 3 : +el.dataset.d, signed: !!el.dataset.s };
      if (!['num', 'dms', 'sta'].includes(t)) return;
      const v = F.parseVal(def, half(el.value));
      el.classList.toggle('err', !!v.err);
      if (!v.err && !v.empty) { el.value = F.fmtVal(def, v.v); ex().raw[el.dataset.x] = el.value; sync(); A().saveDraft(); }
    });
    root.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || e.target.tagName === 'TEXTAREA' || !e.target.dataset.x) return;
      e.preventDefault();
      const l = Array.from(root.querySelectorAll('[data-x]')).filter(x => !x.readOnly), n = l[l.indexOf(e.target) + (e.shiftKey ? -1 : 1)];
      if (n) n.focus();
    });
  }

  /* ---------------- 後台連線 ---------------- */
  async function post(url, body) {
    const r = await fetch(API + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status, known: !!j.error });
    return j;
  }
  function log(type, data) { post('/api/event', { sid: ex().sid, type, data: data || {} }).catch(() => A().toast('後台連線中斷，這筆紀錄未送出（作答不受影響）')); }

  /* ---------------- 計時：以結束時刻計算，離開或重新整理仍繼續 ---------------- */
  function clock() {
    const s = st(); if (s.timer && s.timer.h) clearInterval(s.timer.h);
    const e = ex(); if (!e || !e.endAt || s.submitted) return;
    const tick = () => {
      s.timer.remain = Math.max(0, Math.ceil((e.endAt - now()) / 1000));
      A().renderTimer();
      if (s.timer.remain <= 0) { clearInterval(s.timer.h); s.timer.h = null; timeUp(); }
    };
    s.timer = { limit: e.limit, remain: Math.max(0, Math.ceil((e.endAt - now()) / 1000)), running: true, h: null };
    s.timer.h = setInterval(tick, 250);
    A().renderTimer();
  }
  function setLimit(min) { const e = ex(); e.limit = min * 60; e.endAt = now() + e.limit * 1000; }
  function timeUp() {
    const e = ex(); FI().closeOverlays();
    if (e.stage === 'indoor') { A().toast('室內計算時間到，監評人員收卷'); return endIndoor(); }
    if (e.stage === 'setsheet') { SK().finish(true); return; }
    if (e.stage === 'stake') { SK().finish(true); return; }
    A().toast('測試時間截止，監評人員收卷');
    finish(true);
  }

  /* ---------------- 進入、登入、開始 ---------------- */
  function enter(t) {
    const app = A(), s = st();
    if (G.CALC) G.CALC.close();
    s.task = t; s.mode = 'exam'; s.defs = app.buildDefs(t); s.labels = {}; s.guide = null; s.timer = null; s.submitted = false; s.vals = {}; s.exam = null; s.field = null; s.sc = null; s.truth = null;
    t.layout.forEach(sec => Object.assign(s.labels, F.renderSection(sec, { vals: {} }).labels));
    document.title = `${t.title}｜檢定模式`;
    const d = app.store.get(app.draftKey(), null);
    if (!d || !d.exam) return viewLogin(t);
    s.exam = d.exam; s.field = d.field; s.vals = d.vals || {}; s.submitted = !!d.submitted;
    if (s.exam.stage === 'ready') return viewReady();
    prepare();
    if (s.submitted) return app.renderWork();
    resume();
  }
  function prepare() {
    const s = st();
    s.sc = { known: s.field.scene.known, obs: {}, source: 'field' };
    s.field.truth = G.FIELD.truthOf(s.task, s.field.scene); s.truth = s.field.truth;
    s.timer = { limit: ex().limit, remain: ex().limit, running: true, h: null };
    s.task.layout.forEach(sec => Object.assign(s.labels, F.renderSection(sec, { vals: { st: s.sc.known.st } }).labels));
    sync();
  }
  function resume() {
    const e = ex();
    if (e.stage === 'field' || e.stage === 'stake') { FI().renderField(); if (!st().field.cur) FI().openMap(true); } else A().renderWork();
    clock();
  }
  const top = (t, sub, right) => `<div class="bar"><div class="bar-in"><a class="btn" href="#/t${t.id}">← 選擇模式</a><h1 class="serif">${esc(A().taskName(t))}<small>${sub}</small></h1>${right || ''}</div></div>`;
  function viewLogin(t) {
    $('#app').innerHTML = `${top(t, '檢定模式（測試用）')}
      <div class="wrap"><form class="paper x-login" id="xLogin">
        <label>學號<input id="xNo" maxlength="8" inputmode="numeric" required autocomplete="off"></label>
        <label>姓名<input id="xName" maxlength="20" required autocomplete="off"></label>
        <label>密碼<input id="xPw" type="password" required autocomplete="off"></label>
        <p class="caution">個人練習網站的測試功能，非官方網站。會記錄 IP 位址與作答結果。</p>
        <p class="x-err" id="xErr"></p>
        <div style="text-align:right"><button class="btn primary" id="xGo">進入</button></div></form></div>`;
    $('#xNo').focus();
    $('#xLogin').onsubmit = async ev => {
      ev.preventDefault(); $('#xErr').textContent = '';
      const name = $('#xName').value.trim(), no = $('#xNo').value.normalize('NFKC').trim();
      if (!name) { $('#xErr').textContent = '請輸入姓名。'; return; }
      if (!/^11306[01]\d\d$/.test(no)) { $('#xErr').textContent = '學號格式不正確，請輸入 8 位數學號。'; $('#xNo').focus(); return; }
      $('#xGo').disabled = true;
      try {
        const r = await post('/api/login', { password: $('#xPw').value, name, no, task: t.id });
        const d = new Date();
        st().exam = { sid: r.sid, name, no, date: [d.getFullYear() - 1911, d.getMonth() + 1, d.getDate()], stage: 'ready', raw: {}, returned: false };
        A().saveDraft(); viewReady();
      } catch (e) { if ($('#xErr')) { $('#xErr').textContent = e.known ? e.message : '無法連線到檢定模式後台，請通知老師確認後台是否已啟動。'; $('#xGo').disabled = false; } }
    };
  }
  function viewReady() {
    const t = st().task, five = t.id === 5;
    $('#app').innerHTML = `${top(t, '檢定模式：等候宣布開始')}
      <div class="wrap"><div class="paper"><div class="paper-title">測試開始前說明</div>
        <p><b>學號：</b>${esc(ex().no || '—')}　<b>姓名：</b>${esc(ex().name)}</p>
        <p><b>檢定時間：</b>${t.time} 分鐘${five ? '（室內計算 40 分鐘＋實地測設 40 分鐘）' : '（含計算）'}。時間到由監評人員收卷，計時不能暫停，離開或重新整理網頁仍會繼續計時。</p>
        <ol>${(five ? [
      '先進行室內計算，計算式須詳列於答案紙；收卷後不得更改。',
      '將室內計算所得資料填於放樣答案紙，兩者須相同，否則該項以零分計。',
      '於 S 點整置經緯儀、後視 F 點，測設 A 點及 P 點。'
    ] : [
      '試題、答案紙與空白的已知資料表同時發給。測站、測點等欄位與紙本相同，須自行填寫；未填點號的列無法評分。',
      '實地測量完畢並填妥觀測數據後，向監評人員報告，才開始內業計算；此後不得再使用儀器，觀測讀數不得更改。',
      '進入計算階段時監評人員發給已知資料，自行抄錄於表格後須歸還。',
      '規定須詳列計算式而未列者，該項以零分計。'
    ]).map(x => `<li>${x}</li>`).join('')}</ol>
        <div style="text-align:right"><button class="btn primary" id="xStart">監評宣布：開始測試</button></div></div></div>`;
    $('#xStart').onclick = start;
  }
  function start() {
    const s = st(), t = s.task, e = ex();
    let scene;
    if (t.id === 5) {
      // 公告答案紙之外偏角以「度」為單位、試題附圖為右偏曲線，故只取整度、右偏的場地
      do scene = SK().makeScene(); while (scene.known.dir !== 'R' || Math.abs(scene.known.I - Math.round(scene.known.I)) > 1e-9);
    } else scene = G.FIELD.SCENES[t.id]();
    s.field = { scene, phase: t.id === 5 ? 'indoor' : 'f', cur: null, az: 0, visited: [], setups: 0, aimed: null, ended: false, helper: null, placed: {}, point: null };
    e.raw = {}; e.stage = t.id === 5 ? 'indoor' : 'field';
    setLimit(t.id === 5 ? 40 : t.time);
    prepare(); A().saveDraft(); log('start'); resume();
    if (e.stage === 'field') openBook(false, form().q);
  }

  /* ---------------- 外業：記錄本（試題、答案紙、已知資料） ---------------- */
  let zoom = 1, tab = null;
  function openBook(fromScope, page) {
    const fm = form(), tabs = [[fm.q, '試題'], ...fm.ans.map((p, i) => [p, fm.names[i]]), [fm.known, '已知資料']];
    tab = page || (tab && tab !== fm.q && tabs.some(x => x[0] === tab) ? tab : fm.ans[0]);
    const old = $('#bookDrawer'); if (old) old.remove();
    const d = document.createElement('div');
    d.className = 'book-drawer x-drawer'; d.id = 'bookDrawer';
    document.body.appendChild(d);
    const draw = () => {
      const y = d.scrollTop;
      d.innerHTML = `<div class="x-tabs">${tabs.map(([p, n]) => `<button class="btn${p === tab ? ' primary' : ''}" data-p="${p}">${n}</button>`).join('')}<span class="x-sp"></span>
        <button class="btn" data-z="-0.15" title="縮小">－</button><button class="btn" data-z="0.15" title="放大">＋</button><button class="btn warn" data-close>收起</button></div>
        <div class="x-scroll"><div class="x-zoom" style="width:${zoom * 100}%">${pageHTML(tab)}</div></div>`;
      d.scrollTop = y;
      d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { tab = +b.dataset.p; draw(); d.scrollTop = 0; });
      d.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { zoom = Math.max(0.7, Math.min(2.5, zoom + Number(b.dataset.z))); draw(); });
      d.querySelector('[data-close]').onclick = () => d.remove();
    };
    if (innerWidth < 760 && zoom === 1) zoom = 2;
    bindSheet(d); draw();
  }
  function endField() {
    if (!confirm('向監評人員報告已完成現場實地測量？\n進入計算階段後不得再使用儀器，觀測讀數也不得更改。')) return;
    const e = ex(); e.stage = 'calc'; st().field.ended = true;
    FI().closeOverlays(); sync(); A().saveDraft(); log('end_field');
    A().renderWork(); clock();
    A().toast('監評人員已發給已知資料，請抄錄後歸還');
  }

  /* ---------------- 試題五：室內計算 → 放樣答案紙 → 實地測設 ---------------- */
  function endIndoor() {
    const e = ex(); e.stage = 'setsheet'; setLimit(40);
    sync(); A().saveDraft(); log('end_field');
    A().renderWork(); clock(); scrollTo(0, 0);
  }
  function toStake() {
    const e = ex(); e.stage = 'stake'; st().field.phase = 'field';
    A().saveDraft(); resume();
  }
  /** 實地測設時查看放樣答案紙（內容取自應檢人自填資料） */
  function card() {
    $('#ovl').innerHTML = `<div class="ovl"><div class="ovl-box map-box"><div class="ovl-h"><b class="serif">放樣答案紙</b><button class="btn" data-close>關閉</button></div>
      <p class="note">樁位：${['A', 'P'].map(p => `${p} 點${st().field.placed[p] ? '已打樁' : '尚未打樁'}`).join('　')}</p>${pageHTML(56)}</div></div>`;
    $('#ovl [data-close]').onclick = FI().closeOverlays;
  }

  /* ---------------- 內業（取代一般作答頁） ---------------- */
  function knownSlip() {
    const kn = st().field.scene.known, d = st().defs, v = k => F.fmtVal(d[k], kn[k]);
    const rows = { 4: () => [['P', 'N ' + v('PN'), 'E ' + v('PE'), 'H ' + v('PH')], ['Q', 'N ' + v('QN'), 'E ' + v('QE'), 'H ' + v('QH')], ['施工基面設計高程', v('Hd')]], 9: () => [['A 點高程', v('HA')], ['G 點高程', v('HG')], ['A 點之設計高程', v('HpA')], ['坡度 G1 (%)', v('G1')], ['坡度 G2 (%)', v('G2')], ['豎曲線長 L', v('Lv')]], 10: () => [['A 點高程', v('HA')], ['地面之設計高程', v('Hd')], ['各樁間距', v('a')]] }[st().task.id]();
    return `<section class="x-slip" id="xSlip"><b>監評人員發給之已知資料</b>（請抄錄於下方已知資料表，抄錄後歸還）
      <div class="x-kv">${rows.map(r => `<span><i>${r[0]}</i>${r.slice(1).map(x => `<em>${x}</em>`).join('')}</span>`).join('')}</div>
      <button class="btn primary" id="xReturn">抄錄完畢，歸還監評人員</button></section>`;
  }
  function renderWork() {
    const s = st(), t = s.task, e = ex(), fm = form(), done = s.submitted;
    const { link, lost } = sync();
    const L = done ? link : null;
    const sub = { calc: '檢定模式：內業計算', indoor: '檢定模式：室內計算（40 分鐘）', setsheet: '檢定模式：填寫放樣答案紙（計入實地測設 40 分鐘）' }[e.stage];
    const act = done ? '<button class="btn" id="xAgain">結束並重新登入</button>'
      : `<span class="timer" id="timer"></span>${e.stage === 'setsheet' ? '<button class="btn primary" id="xStake">填寫完成，進入實地測設</button>' : '<button class="btn primary" id="xSubmit">交卷</button>'}`;
    const calc = `<button class="btn calc-btn" id="btnCalc">計算機</button>`;
    const pages = e.stage === 'setsheet' ? [56, 55] : fm.set && done ? [55, 56] : (fm.known ? [fm.known] : []).concat(fm.ans);
    $('#app').innerHTML = `${top(t, done ? '檢定模式：已交卷' : sub, calc + act)}
      <div class="papers form-root" id="papers"><div id="rubricSlot"></div>
        ${done && lost.length ? `<div class="fatal">下列各列有資料但無法對應測點，未列入評分：${lost.map(esc).join('；')}。</div>` : ''}
        <details class="x-q"><summary>試題（點此展開）</summary>${pageHTML(fm.q)}</details>
        ${!done && fm.known && !e.returned ? knownSlip() : ''}
        ${pages.map(p => pageHTML(p, L)).join('')}</div>`;
    const papers = $('#papers'); bindSheet(papers);
    $('#btnCalc').onclick = () => G.CALC.toggle();
    if ($('#xReturn')) $('#xReturn').onclick = () => {
      if (fm.fields.some(f => f.p === fm.known && !String(e.raw[f.id] ?? '').trim())) return A().toast('已知資料表尚未抄錄完整');
      if (!confirm('歸還後不能再查看原始已知資料，請先核對抄錄是否正確。確定歸還？')) return;
      e.returned = true; A().saveDraft(); $('#xSlip').remove();
    };
    if ($('#xSubmit')) $('#xSubmit').onclick = () => {
      if (e.stage === 'indoor') { if (confirm('室內計算交卷後不得更改，接著填寫放樣答案紙並進行實地測設（40 分鐘）。確定交卷？')) endIndoor(); } else if (confirm('確定交卷？交卷後不得再作任何更改。')) finish(false);
    };
    if ($('#xStake')) $('#xStake').onclick = () => { if (confirm('放樣答案紙填寫後不得更改，確定進入實地測設？')) toStake(); };
    if ($('#xAgain')) $('#xAgain').onclick = () => { if (confirm('結束本次檢定並清除作答內容？')) { clearDraft(); enter(t); } };
    if (done) {
      A().bindTips(papers);
      // 抄錄錯誤的已知資料、與答案不符的放樣資料
      const kn = s.field.scene.known;
      $$('#papers [data-x^="k_"]').forEach(el => { const v = F.parseVal({ t: 'num' }, half(el.value)).v; el.classList.add(Math.abs(v - kn[el.dataset.x.slice(2)]) < 5e-4 ? 'ok' : 'bad'); });
      setTimeout(() => $$('#papers [data-x^="s_"]').forEach(el => { el.classList.remove('ok', 'miss', 'bad'); el.classList.add(sameSet(el.dataset.x.slice(2)) ? 'ok' : 'bad'); }), 0);
      A().showResult(false);
    }
    A().renderTimer();
  }
  function clearDraft() { clearTimeout(A().saveDraft.t); A().store.del(A().draftKey()); }

  /* ---------------- 交卷與評分調整 ---------------- */
  function finish(auto) { ex().stage = 'done'; st().field.ended = true; sync(); A().submit(!!auto); }
  const sameSet = k => { const d = st().defs[k], r = ex().raw, a = F.parseVal(d, half(r[k])).v, b = F.parseVal(d, half(r['s_' + k])).v; return d.t === 'dms' ? Math.abs(S.angDiffSec(a, b)) < 0.5 : Math.abs(a - b) < 5e-4; };
  /** 依公告規定：須列計算式而未列者該項零分；放樣答案須與計算答案相同 */
  function adjust(t, items, V) {
    const r = ex().raw, none = id => !String(r[id] ?? '').trim(), it = no => items.find(i => i.no === no), tr = st().truth;
    const zero = (no, why) => { const i = it(no); if (i && !i.na) { i.got = 0; i.detail = `【${why}，本項以零分計】${i.detail}`; } };
    const NOCALC = '未列計算式';
    if (t.id === 4) { if (none('calc1')) [4, 5, 6].forEach(n => zero(n, NOCALC)); if (none('calc2')) [7, 8, 9].forEach(n => zero(n, NOCALC)); }
    if (t.id === 10) { if (none('calc1')) zero(5, NOCALC); if (none('calc2')) zero(6, NOCALC); }
    if (t.id === 9 && none('calc1')) {
      const i = it(4), lose = i && E.subScore([{ label: 'B', stu: V('HdB'), ref: tr.HdB, kind: 'mm' }], [[3, 5]], 5).got;
      if (i) { i.got -= lose; i.detail = `【未列 B 點計算式，B 點以零分計】${i.detail}`; }
    }
    // 檢定以 100 分計：資料不足而無法評分者為 0 分，不從滿分扣除
    if (t.id !== 5) items.forEach(i => { if (i.na) { i.na = false; i.got = 0; i.detail = '資料不完整'; } });
    if (t.id === 5) {
      if (none('calc1')) {
        const i = it(1); i.got = E.subScore([['A 樁號', 'staA'], ['P 樁號', 'staP']].map(([l, k]) => ({ label: l, stu: V(k), ref: tr[k], kind: 'mm' })), [[5, 4]], 4).got;
        i.detail = `【未列計算式，切線長及 A、P 點坐標以零分計】${i.detail}`;
      }
      const bad = ['phiSF', 'dSF', 'phiSA', 'dSA', 'phiSP', 'dSP'].some(k => !sameSet(k));
      if (bad) { const i = it(4); i.na = false; zero(4, '放樣答案與計算答案不同'); }
      const i4 = it(4); if (i4 && i4.na) { i4.na = false; i4.got = 0; i4.detail = 'A、P 點均未打樁'; }
    }
  }
  /** 觀測資料不完整時仍算出不受缺漏影響的答案；受影響者列入 __unk（以兩組替代值試算，結果不同即為受影響） */
  function partial(obj) {
    const t = st().task;
    const run = v => {
      const o = Object.assign({}, obj);
      for (let i = 0; i < 60; i++) {
        try { return t.solve(A().makeV(o)).ans; } catch (e) { if (!e.missing) return null; e.missing.forEach((k, j) => { o[k] = v + j * 0.0137 * v; }); }
      }
      return null;
    };
    const a = run(1.137), b = run(2.459); if (!a || !b) return null;
    const out = { __unk: {} };
    for (const k in a) if (typeof a[k] === 'number' && isFinite(a[k]) && a[k] === b[k]) out[k] = a[k]; else if (typeof a[k] !== 'object') out.__unk[k] = isFinite(a[k]) || isFinite(b[k]);
    return out;
  }
  function onResult(g, pct, auto) { log('submit', { score: g.total, max: g.max, pct, auto: !!auto }); }

  G.EXAM = { supports, enter, openBook, endField, renderWork, card, finish, adjust, onResult, partial, _: { form, derive, sync } };
})(window);
