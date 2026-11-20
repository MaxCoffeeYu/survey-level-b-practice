/* =========================================================
 * calc.js（3.2 版）— 螢幕計算機（按鍵配置仿學生常用的 fx-350MS）
 *
 * 實作測量常用功能（角度單位固定 DEG）：
 *   四則、括號、(−)、x²、x³、√、∛、x⁻¹、^、log、ln、10ˣ、eˣ
 *   sin／cos／tan 與反函數、°′″ 輸入與 SHIFT ← 化為度分秒
 *   Pol(（SHIFT：Rec(）：結果 r（x）顯示於螢幕並存入 E，θ（y）存入 F；θ 範圍 −180° < θ ≦ 180°
 *   Ans、STO／RCL A～F、X、Y、M，M+／M−，◀ ▶ 編輯、▲ 叫回上一式、DEL、AC
 * 其餘按鍵僅外觀（按下提示本練習不使用）。
 * 對外：CALC.open()、CALC.close()、CALC.toggle()、CALC.play(按鍵序列)
 * ========================================================= */
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s);
  const D2R = Math.PI / 180;

  /* ---------------- 按鍵配置 ----------------
   * [id, 主標, SHIFT 標（黃）, ALPHA 標（紅）, 類別] */
  const ROWS = [
    [['x-1', 'x⁻¹', 'x!'], ['ncr', 'nCr', 'nPr'], ['pol', 'Pol(', 'Rec('], ['x3', 'x³', '∛']],
    [['frac', 'a<sup>b</sup>/<sub>c</sub>', 'd/c'], ['sqrt', '√'], ['x2', 'x²'], ['pow', '^', 'ˣ√'], ['log', 'log', '10ˣ'], ['ln', 'ln', 'eˣ']],
    [['neg', '(−)', '', 'A'], ['dms', '°′″', '←', 'B'], ['hyp', 'hyp', '', 'C'], ['sin', 'sin', 'sin⁻¹', 'D'], ['cos', 'cos', 'cos⁻¹', 'E'], ['tan', 'tan', 'tan⁻¹', 'F']],
    [['rcl', 'RCL', 'STO'], ['eng', 'ENG', '←'], ['lp', '('], ['rp', ')', '', 'X'], ['comma', ',', ';', 'Y'], ['mplus', 'M+', 'M−', 'M']],
    [['7', '7', '', '', 'n'], ['8', '8', '', '', 'n'], ['9', '9', '', '', 'n'], ['del', 'DEL', 'INS', '', 'r'], ['ac', 'AC', 'OFF', '', 'r']],
    [['4', '4', '', '', 'n'], ['5', '5', '', '', 'n'], ['6', '6', '', '', 'n'], ['mul', '×', '', '', 'n'], ['div', '÷', '', '', 'n']],
    [['1', '1', '', '', 'n'], ['2', '2', '', '', 'n'], ['3', '3', '', '', 'n'], ['add', '+', '', '', 'n'], ['sub', '−', '', '', 'n']],
    [['0', '0', 'Rnd', '', 'n'], ['dot', '.', 'Ran#', '', 'n'], ['exp', 'EXP', 'π', '', 'n'], ['ans', 'Ans', 'DRG▸', '', 'n'], ['eq', '=', '%', '', 'n']]
  ];
  const LETTER = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F', rp: 'X', comma: 'Y', mplus: 'M' };

  /* ---------------- 狀態 ---------------- */
  const S = {
    toks: [], cur: 0,            // 輸入中的算式（記號陣列）與游標
    res: null,                   // 目前顯示的結果 { v, dms } 或 { err }
    shown: false,                // 結果顯示中（再輸入即開始新算式）
    shift: false, alpha: false, sto: false, rcl: false,
    ans: 0, vars: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 },
    hist: [], hi: -1, lastToks: []
  };
  try { const sv = JSON.parse(localStorage.getItem('v3_calc') || 'null'); if (sv) { Object.assign(S.vars, sv.vars || {}); S.ans = sv.ans || 0; } } catch (e) { /* 略過 */ }
  function persist() { try { localStorage.setItem('v3_calc', JSON.stringify({ vars: S.vars, ans: S.ans })); } catch (e) { /* 略過 */ } }

  /* 記號：{ t: 類型, s: 顯示 } */
  const T = {
    num: c => ({ t: 'num', s: c }),
    op: c => ({ t: 'op', s: c }),
    fn: (name, s) => ({ t: 'fn', f: name, s }),
    post: (name, s) => ({ t: 'post', f: name, s }),
    lp: () => ({ t: 'lp', s: '(' }), rp: () => ({ t: 'rp', s: ')' }), comma: () => ({ t: 'comma', s: ',' }),
    neg: () => ({ t: 'neg', s: '−' }), dms: () => ({ t: 'dms', s: '°' }),
    v: L => ({ t: 'var', s: L }), ans: () => ({ t: 'ans', s: 'Ans' }), pi: () => ({ t: 'pi', s: 'π' })
  };
  const FN = {
    sin: ['sin', 'sin('], cos: ['cos', 'cos('], tan: ['tan', 'tan('],
    asin: ['asin', 'sin⁻¹('], acos: ['acos', 'cos⁻¹('], atan: ['atan', 'tan⁻¹('],
    sqrt: ['sqrt', '√('], cbrt: ['cbrt', '∛('], log: ['log', 'log('], ln: ['ln', 'ln('], p10: ['p10', '10^('], pe: ['pe', 'e^('],
    pol: ['pol', 'Pol('], rec: ['rec', 'Rec(']
  };

  /* ---------------- 計算 ---------------- */
  function evaluate(toks) {
    let i = 0, usedDMS = false, pr = null;
    const peek = () => toks[i], eat = () => toks[i++];
    const startsFactor = t => t && ['num', 'fn', 'lp', 'var', 'ans', 'pi', 'neg'].includes(t.t);
    function expr() {
      let v = term();
      while (peek() && peek().t === 'op' && (peek().s === '+' || peek().s === '−')) { const o = eat().s; const r = term(); v = o === '+' ? v + r : v - r; }
      return v;
    }
    function term() {
      let v = unary();
      for (;;) {
        const t = peek();
        if (t && t.t === 'op' && (t.s === '×' || t.s === '÷')) { eat(); const r = unary(); v = t.s === '×' ? v * r : v / r; }
        else if (startsFactor(t) && t.t !== 'neg') v = v * unary();   // 省略乘號：2A、2(3)、2sin(30)
        else return v;
      }
    }
    function unary() { if (peek() && peek().t === 'neg') { eat(); return -unary(); } return power(); }
    function power() { const b = postfix(); if (peek() && peek().t === 'op' && peek().s === '^') { eat(); return Math.pow(b, unary()); } return b; }
    function postfix() {
      let v = primary();
      for (;;) {
        const t = peek();
        if (t && t.t === 'post') { eat(); v = t.f === 'x2' ? v * v : t.f === 'x3' ? v * v * v : 1 / v; }
        else return v;
      }
    }
    function num() {
      const t = eat(); let s = t.s;
      while (peek() && peek().t === 'num') s += eat().s;
      if (s === '.' || /\..*\./.test(s) || /E$/.test(s) || /E.*E/.test(s)) throw new Error('syntax');
      return parseFloat(s.replace('E', 'e'));
    }
    function primary() {
      const t = peek();
      if (!t) throw new Error('syntax');
      if (t.t === 'num') {
        let v = num();
        if (peek() && peek().t === 'dms') {
          // 度°分°秒°（度與分必須輸入）
          eat(); usedDMS = true;
          if (peek() && peek().t === 'num') {
            const save = i, m = num();
            if (peek() && peek().t === 'dms') {
              eat(); v += m / 60;
              if (peek() && peek().t === 'num') { const save2 = i, s = num(); if (peek() && peek().t === 'dms') { eat(); v += s / 3600; } else i = save2; }
            } else i = save;
          }
        }
        return v;
      }
      if (t.t === 'var') { eat(); return S.vars[t.s]; }
      if (t.t === 'ans') { eat(); return S.ans; }
      if (t.t === 'pi') { eat(); return Math.PI; }
      if (t.t === 'lp') { eat(); const v = expr(); if (peek() && peek().t === 'rp') eat(); else if (peek()) throw new Error('syntax'); return v; }
      if (t.t === 'fn') {
        eat();
        const a = expr();
        let b = null;
        if (t.f === 'pol' || t.f === 'rec') { if (!peek() || peek().t !== 'comma') throw new Error('syntax'); eat(); b = expr(); }
        if (peek() && peek().t === 'rp') eat(); else if (peek()) throw new Error('syntax');
        return fn(t.f, a, b);
      }
      throw new Error('syntax');
    }
    function fn(f, a, b) {
      switch (f) {
        case 'sin': return clean(Math.sin(a * D2R));
        case 'cos': return clean(Math.cos(a * D2R));
        case 'tan': { if (Math.abs(((a % 180) + 180) % 180 - 90) < 1e-12) throw new Error('math'); return clean(Math.tan(a * D2R)); }
        case 'asin': if (Math.abs(a) > 1) throw new Error('math'); return Math.asin(a) / D2R;
        case 'acos': if (Math.abs(a) > 1) throw new Error('math'); return Math.acos(a) / D2R;
        case 'atan': return Math.atan(a) / D2R;
        case 'sqrt': if (a < 0) throw new Error('math'); return Math.sqrt(a);
        case 'cbrt': return Math.cbrt(a);
        case 'log': if (a <= 0) throw new Error('math'); return Math.log10(a);
        case 'ln': if (a <= 0) throw new Error('math'); return Math.log(a);
        case 'p10': return Math.pow(10, a);
        case 'pe': return Math.exp(a);
        case 'pol': {
          const r = Math.hypot(a, b); if (r === 0) throw new Error('math');
          pr = { E: r, F: Math.atan2(b, a) / D2R }; return r;
        }
        case 'rec': pr = { E: a * Math.cos(b * D2R), F: a * Math.sin(b * D2R) }; return pr.E;
      }
      throw new Error('syntax');
    }
    const v = expr();
    if (i < toks.length) throw new Error('syntax');
    if (!isFinite(v)) throw new Error('math');
    return { v, usedDMS, pr };
  }
  const clean = x => Math.abs(x) < 1e-13 ? 0 : x;

  /* ---------------- 顯示格式 ---------------- */
  function fmt(v) {
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e10 || a < 1e-9) {
      const [m, e] = v.toExponential(9).split('e');
      return `${String(parseFloat(m))}×10<sup>${parseInt(e, 10)}</sup>`;
    }
    const intLen = Math.max(1, Math.floor(Math.log10(a)) + 1);
    let s = v.toFixed(a < 1 ? 10 : Math.max(0, 10 - intLen));
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  /** 度分秒：如 2°15°28.8（仿液晶顯示） */
  function fmtDMS(v) {
    const sg = v < 0 ? '−' : ''; let x = Math.abs(v);
    let d = Math.floor(x), m = Math.floor((x - d) * 60), s = ((x - d) * 60 - m) * 60;
    s = Math.round(s * 100) / 100;
    if (s >= 60) { s -= 60; m += 1; } if (m >= 60) { m -= 60; d += 1; }
    return `${sg}${d}°${m}°${Number.isInteger(s) ? s : String(s)}`;
  }

  /* ---------------- 按鍵處理 ---------------- */
  function startNew(keepAns) {
    S.toks = keepAns ? [T.ans()] : []; S.cur = S.toks.length; S.shown = false; S.res = null;
  }
  function ins(tok) {
    if (S.res && S.res.err) return;
    if (S.shown) startNew(tok.t === 'op' || tok.t === 'post');   // 結果顯示中：運算子接 Ans，其餘開新算式
    S.toks.splice(S.cur, 0, tok); S.cur++;
  }
  function doEq() {
    if (S.shown && !S.toks.length) return;
    if (!S.toks.length) return;
    try {
      const r = evaluate(S.toks);
      S.ans = r.v;
      if (r.pr) { S.vars.E = r.pr.E; S.vars.F = r.pr.F; }
      S.res = { v: r.v, dms: r.usedDMS };
      persist();
    } catch (e) { S.res = { err: e.message === 'math' ? 'Math ERROR' : 'Syntax ERROR' }; }
    S.hist.unshift(S.toks.slice()); S.hist = S.hist.slice(0, 20); S.hi = -1;
    S.lastToks = S.toks.slice(); S.shown = true;
  }
  function press(id) {
    const sh = S.shift, al = S.alpha;
    S.shift = false; S.alpha = false;
    // STO／RCL 等待字母
    if (S.sto || S.rcl) {
      const L = LETTER[id];
      if (L) {
        if (S.sto) {
          if (!S.shown || (S.res && S.res.err)) doEq();
          if (S.res && !S.res.err) { S.vars[L] = S.res.v; S.ans = S.res.v; persist(); S.toks = [T.v(L)]; S.cur = 1; S.res = { v: S.vars[L], dms: false, sto: L }; S.shown = true; }
        } else { S.res = { v: S.vars[L], dms: false, rcl: L }; S.toks = [T.v(L)]; S.cur = 1; S.shown = true; }
      }
      S.sto = S.rcl = false; render(); return;
    }
    if (al) {
      const L = LETTER[id];
      if (L) ins(T.v(L));
      render(); return;
    }
    if (S.res && S.res.err && !['ac', 'left', 'right', 'shift', 'alpha', 'on'].includes(id)) { render(); return; }
    if (sh) {
      switch (id) {
        case 'pol': ins(T.fn(...FN.rec)); break;
        case 'x3': ins(T.fn(...FN.cbrt)); break;
        case 'sin': ins(T.fn(...FN.asin)); break;
        case 'cos': ins(T.fn(...FN.acos)); break;
        case 'tan': ins(T.fn(...FN.atan)); break;
        case 'log': ins(T.fn(...FN.p10)); break;
        case 'ln': ins(T.fn(...FN.pe)); break;
        case 'exp': ins(T.pi()); break;
        case 'rcl': S.sto = true; break;
        case 'dms':
          // SHIFT ←：把目前顯示的結果化為度分秒
          if (!S.shown) doEq();
          if (S.res && !S.res.err) S.res = Object.assign({}, S.res, { dms: true });
          break;
        case 'mplus': mem(-1); break;
        case 'ac': close(); return;
        case 'shift': break;
        default: hint();
      }
      render(); return;
    }
    switch (id) {
      case 'shift': S.shift = !sh; break;
      case 'alpha': S.alpha = !al; break;
      case 'on': S.toks = []; S.cur = 0; S.res = null; S.shown = false; break;
      case 'ac': S.toks = []; S.cur = 0; S.res = null; S.shown = false; S.hi = -1; break;
      case 'del':
        if (S.shown) { S.shown = false; S.res = null; S.cur = S.toks.length; }
        if (S.cur > 0 && S.cur === S.toks.length) { S.toks.splice(S.cur - 1, 1); S.cur--; }
        else if (S.cur < S.toks.length) S.toks.splice(S.cur, 1);
        break;
      case 'left': case 'right':
        if (S.res && S.res.err) { S.toks = S.lastToks.slice(); S.cur = S.toks.length; S.res = null; S.shown = false; break; }
        if (S.shown) { S.shown = false; S.res = null; S.toks = S.lastToks.slice(); S.cur = id === 'left' ? S.toks.length : 0; break; }
        S.cur = Math.max(0, Math.min(S.toks.length, S.cur + (id === 'left' ? -1 : 1)));
        break;
      case 'up':
        if (S.hist.length) { S.hi = Math.min(S.hist.length - 1, S.hi + 1); S.toks = S.hist[S.hi].slice(); S.cur = S.toks.length; S.shown = false; S.res = null; }
        break;
      case 'down':
        if (S.hi > 0) { S.hi--; S.toks = S.hist[S.hi].slice(); S.cur = S.toks.length; S.shown = false; S.res = null; }
        break;
      case 'eq': doEq(); break;
      case 'dot': ins(T.num('.')); break;
      case 'exp': ins(T.num('E')); break;
      case 'add': ins(T.op('+')); break;
      case 'sub': ins(T.op('−')); break;
      case 'mul': ins(T.op('×')); break;
      case 'div': ins(T.op('÷')); break;
      case 'pow': ins(T.op('^')); break;
      case 'lp': ins(T.lp()); break;
      case 'rp': ins(T.rp()); break;
      case 'comma': ins(T.comma()); break;
      case 'neg': ins(T.neg()); break;
      case 'x2': ins(T.post('x2', '²')); break;
      case 'x-1': ins(T.post('inv', '⁻¹')); break;
      case 'x3': ins(T.post('x3', '³')); break;
      case 'sqrt': ins(T.fn(...FN.sqrt)); break;
      case 'sin': case 'cos': case 'tan': case 'log': case 'ln': case 'pol': ins(T.fn(...FN[id])); break;
      case 'ans': ins(T.ans()); break;
      case 'rcl': S.rcl = true; break;
      case 'mplus': mem(1); break;
      case 'dms':
        // 結果顯示中按 °′″：度分秒 ↔ 十進位切換；輸入中則為度分秒分隔符號
        if (S.shown && S.res && !S.res.err) S.res = Object.assign({}, S.res, { dms: !S.res.dms });
        else ins(T.dms());
        break;
      default:
        if (/^\d$/.test(id)) ins(T.num(id)); else hint();
    }
    render();
  }
  function mem(sign) {
    if (!S.shown) doEq();
    if (S.res && !S.res.err) { S.vars.M += sign * S.res.v; S.ans = S.res.v; persist(); S.res = Object.assign({}, S.res, { m: true }); }
  }
  let hintT = null;
  function hint() {
    const el = $('#calcHint'); if (!el) return;
    el.textContent = '此按鍵在本練習中未使用'; clearTimeout(hintT); hintT = setTimeout(() => { el.textContent = ''; }, 1500);
  }

  /* ---------------- 畫面 ---------------- */
  function keyHTML([id, main, sh = '', al = '', cls = '']) {
    return `<div class="ck-w"><div class="ck-top"><span class="ck-s">${sh}</span><span class="ck-a">${al}</span></div><button class="ck ${cls === 'n' ? 'ck-n' : cls === 'r' ? 'ck-r' : 'ck-f'}" data-ck="${id}">${main}</button></div>`;
  }
  function build() {
    if ($('#calcWin')) return;
    const w = document.createElement('div');
    w.id = 'calcWin'; w.className = 'calc-win hidden';
    w.innerHTML = `<div class="calc-h" id="calcDrag"><b>計算機</b><span class="calc-model">科學計算機（按鍵配置仿 fx-350MS）</span><button class="calc-x" id="calcClose" title="關閉">✕</button></div>
      <div class="calc-body">
        <div class="calc-lcd"><div class="cl-ind" id="calcInd"></div><div class="cl-in" id="calcIn"></div><div class="cl-out" id="calcOut"></div></div>
        <div class="calc-hint" id="calcHint"></div>
        <div class="calc-top">
          <div class="ck-w"><div class="ck-top"><span class="ck-s"></span></div><button class="ck ck-shift" data-ck="shift">SHIFT</button></div>
          <div class="ck-w"><div class="ck-top"><span class="ck-a"></span></div><button class="ck ck-alpha" data-ck="alpha">ALPHA</button></div>
          <div class="calc-pad"><button class="cp u" data-ck="up">▲</button><button class="cp l" data-ck="left">◀</button><span class="cp-c">REPLAY</span><button class="cp r" data-ck="right">▶</button><button class="cp d" data-ck="down">▼</button></div>
          <div class="ck-w"><div class="ck-top"><span class="ck-s">CLR</span></div><button class="ck ck-f" data-ck="mode">MODE</button></div>
          <div class="ck-w"><div class="ck-top"></div><button class="ck ck-f" data-ck="on">ON</button></div>
        </div>
        <div class="calc-fn">${ROWS.slice(0, 4).map((r, i) => `<div class="calc-row r${i}">${r.map(keyHTML).join('')}</div>`).join('')}</div>
        <div class="calc-num">${ROWS.slice(4).map(r => `<div class="calc-row">${r.map(keyHTML).join('')}</div>`).join('')}</div>
      </div>`;
    document.body.appendChild(w);
    w.addEventListener('click', e => { const b = e.target.closest('[data-ck]'); if (b) { press(b.dataset.ck); flash(b); } });
    $('#calcClose').onclick = close;
    drag(w, $('#calcDrag'));
    render();
  }
  function flash(b) { b.classList.add('ck-on'); setTimeout(() => b.classList.remove('ck-on'), 140); }
  function render() {
    const inEl = $('#calcIn'); if (!inEl) return;
    const toks = S.toks;
    let html = '';
    for (let i = 0; i <= toks.length; i++) {
      if (i === S.cur && !S.shown) html += '<i class="cl-cur"></i>';
      if (i < toks.length) html += toks[i].s.replace('E', '<small>E</small>');
    }
    inEl.innerHTML = html || (S.shown ? '' : '<i class="cl-cur"></i>');
    inEl.scrollLeft = inEl.scrollWidth;
    const out = $('#calcOut');
    if (!S.shown && !S.res) out.innerHTML = S.toks.length ? '' : '0';
    else if (S.res && S.res.err) out.innerHTML = `<span class="cl-err">${S.res.err}</span>`;
    else if (S.res) out.innerHTML = S.res.dms ? fmtDMS(S.res.v) : fmt(S.res.v);
    const ind = [];
    if (S.shift) ind.push('<b>S</b>'); if (S.alpha) ind.push('<b class="a">A</b>');
    if (S.sto) ind.push('STO'); if (S.rcl) ind.push('RCL');
    if (S.vars.M) ind.push('M');
    ind.push('<span class="cl-d">D</span>');
    $('#calcInd').innerHTML = ind.join(' ');
  }
  function drag(win, handle) {
    let d = null;
    handle.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = win.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top }; handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', e => {
      if (!d) return;
      const x = Math.max(0, Math.min(innerWidth - 80, e.clientX - d.x)), y = Math.max(0, Math.min(innerHeight - 40, e.clientY - d.y));
      moved = true;
      Object.assign(win.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    });
    handle.addEventListener('pointerup', () => { d = null; });
  }
  // 鍵盤輸入（計算機開啟且焦點不在輸入格時）
  document.addEventListener('keydown', e => {
    const w = $('#calcWin'); if (!w || w.classList.contains('hidden')) return;
    if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    const map = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '(': 'lp', ')': 'rp', ',': 'comma', '.': 'dot', '^': 'pow', Enter: 'eq', '=': 'eq', Backspace: 'del', Delete: 'del', Escape: 'ac', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const id = /^\d$/.test(e.key) ? e.key : map[e.key];
    if (!id) return;
    e.preventDefault(); press(id);
  });

  let moved = false;   // 使用者拖曳過就不再自動定位
  /** 預設停在右下角；教學引導時停在引導面板上方，畫面太矮則縮小 */
  function place() {
    const w = $('#calcWin'); if (!w || moved) return;
    const phone = innerWidth <= 640;
    const gd = $('#guide'), gh = gd ? gd.getBoundingClientRect().height : 0;
    w.style.transform = ''; w.style.top = 'auto';
    if (phone) { w.style.left = '0'; w.style.right = '0'; w.style.bottom = gh + 'px'; }
    else { w.style.left = 'auto'; w.style.right = '16px'; w.style.bottom = (gh + 12) + 'px'; }
    const room = innerHeight - gh - (phone ? 10 : 70), h = w.offsetHeight;
    if (h > room) { w.style.transformOrigin = phone ? 'bottom center' : 'bottom right'; w.style.transform = `scale(${Math.max(0.55, room / h)})`; }
  }
  function open() { build(); $('#calcWin').classList.remove('hidden'); render(); place(); }
  addEventListener('resize', () => { const w = $('#calcWin'); if (w && !w.classList.contains('hidden')) place(); });
  function close() { const w = $('#calcWin'); if (w) w.classList.add('hidden'); }
  function toggle() { build(); const w = $('#calcWin'); if (w.classList.contains('hidden')) open(); else close(); }
  /** 依序按鍵示範：keys 為按鍵 id 陣列（如 ['pol','1','2',…]） */
  let playing = null;
  function play(keys, delay = 260) {
    open();
    if (playing) clearTimeout(playing.t);
    press('ac');
    let i = 0;
    playing = {};
    const step = () => {
      if (i >= keys.length) { playing = null; return; }
      const id = keys[i++];
      const b = document.querySelector(`#calcWin [data-ck="${id}"]`);
      if (b) { flash(b); b.classList.add('ck-demo'); setTimeout(() => b.classList.remove('ck-demo'), delay * 0.9); }
      press(id);
      playing.t = setTimeout(step, delay);
    };
    playing.t = setTimeout(step, 300);
  }
  /** 把數字轉成按鍵序列（負數用 (−)） */
  function numKeys(v, dec = 3) {
    const s = Math.abs(v).toFixed(dec).replace(/\.?0+$/, '');
    return (v < 0 ? ['neg'] : []).concat(s.split('').map(c => c === '.' ? 'dot' : c));
  }

  G.CALC = { open, close, toggle, play, reflow: () => { const w = $('#calcWin'); if (w && !w.classList.contains('hidden')) place(); }, press, numKeys, evaluate: toks => evaluate(toks), state: S, _fmt: fmt, _fmtDMS: fmtDMS };
})(window);
