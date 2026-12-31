// Markdown subset + LaTeX maths: parsing, HTML preview, maths helpers. Shared by the PDF, Word and PowerPoint writers.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LIBS = {
  mathjax: 'https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg-full.js',
  docx: 'https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js',
  pptx: 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
  zip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js',
  pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
};
window.MathJax = {
  tex: { packages: ['base', 'ams', 'newcommand', 'noundefined', 'boldsymbol', 'cancel', 'mhchem', 'braket'] },
  svg: { fontCache: 'none' }, options: { enableMenu: false, enableAssistiveMml: false }, startup: { typeset: false }
};
const loaded = {};
function lib(...names) {
  return Promise.all(names.map(n => loaded[n] ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = LIBS[n];
    s.onload = () => ok(n === 'mathjax' ? MathJax.startup.promise : 0);
    s.onerror = () => { delete loaded[n]; no({ code: 'lib', message: 'Could not load ' + n }); };
    document.head.append(s);
  })));
}

// ---------- parsing ----------
function inline(s, st = {}) {
  const out = [], re = /\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)|`([^`]+)`|\*\*(.+?)\*\*(?!\*)|(?<![\w*])\*(?!\s)([^*]+?)(?<!\s)\*(?![\w*])/g;
  let i = 0, m; const txt = t => t && out.push({ ...st, s: t.replace(/\uE000/g, '$').replace(/\\([*_#`|])/g, '$1') });
  while ((m = re.exec(s))) {
    txt(s.slice(i, m.index)); i = re.lastIndex;
    if (m[1] != null) out.push({ ...st, m: m[1].trim() });
    else if (m[2] != null) out.push({ ...st, code: true, s: m[2] });
    else if (m[3] != null) out.push(...inline(m[3], { ...st, b: true }));
    else out.push(...inline(m[4], { ...st, i: true }));
  }
  txt(s.slice(i)); return out;
}
const cells = l => l.trim().replace(/^\||\|$/g, '').replace(/\\\|/g, '\uE001').split('|').map(c => c.trim().replace(/\uE001/g, '|'));
function parseMd(md) {
  const L = String(md || '').replace(/\r/g, '').replace(/\\\$/g, '\uE000').replace(/\\\[/g, '$$$$').replace(/\\\]/g, '$$$$').replace(/\\\(\s*|\s*\\\)/g, '$$').replace(/<br\s*\/?>/gi, ' ').split('\n');
  const B = []; let para = null; const end = () => { para = null; };
  for (let i = 0; i < L.length; i++) {
    const l = L[i], t = l.trim(); let m;
    if (!t) { end(); continue; }
    if (t.startsWith('```')) { const svg = /^```\s*(svg|xml)/i.test(t), c = []; while (++i < L.length && !L[i].trim().startsWith('```')) c.push(L[i]); const g = svg && c.join('\n').match(/<svg[\s\S]*<\/svg>/i); B.push(g ? { t: 'svg', svg: g[0] } : { t: 'code', text: c.join('\n').replace(/\uE000/g, '$') }); end(); continue; }
    if (t.startsWith('$$')) {
      let x = t.slice(2); while (!x.includes('$$') && i < L.length - 1) x += '\n' + L[++i];
      const k = x.indexOf('$$'), tex = (k < 0 ? x : x.slice(0, k)).trim(); if (tex) B.push({ t: 'eq', tex }); end();
      const rest = k < 0 ? '' : x.slice(k + 2).trim(); if (rest.length > 1) { para = { t: 'p', s: rest }; B.push(para); } continue;
    }
    if ((m = t.match(/^(#{1,6})\s+(.*)/))) { B.push({ t: 'h', l: m[1].length, s: m[2].replace(/\s*#+$/, '') }); end(); continue; }
    if (/^([-*_])(\s*\1){2,}$/.test(t)) { end(); continue; }
    if ((m = t.match(/^\[\[(.+)\]\]$/))) { const st = m[1].split(/\s*(?:->|→|\\to)\s*/).filter(Boolean); if (st.length > 1) { B.push({ t: 'flow', steps: st }); end(); continue; } }
    if (t.startsWith('|') && /^\|?\s*:?-+/.test((L[i + 1] || '').trim())) {
      const rows = [cells(t)]; i++; while ((L[i + 1] || '').trim().startsWith('|')) rows.push(cells(L[++i]));
      const n = rows[0].length; B.push({ t: 'tbl', rows: rows.map(r => Array.from({ length: n }, (_, c) => r[c] ?? '')) }); end(); continue;
    }
    if ((m = l.match(/^(\s*)(?:[-*•]|(\d+[.)]))\s+(.*)/))) { para = { t: 'li', l: Math.min(2, Math.floor(m[1].replace(/\t/g, '  ').length / 2)), n: m[2] || '', s: m[3] }; B.push(para); continue; }
    if (/^\(?[A-Ea-e][).]\s/.test(t)) { para = { t: 'opt', s: t }; B.push(para); continue; }
    const u = t.replace(/^>\s?/, '');
    if (para && !u.startsWith('**')) para.s += ' ' + u; else { para = { t: 'p', s: u }; B.push(para); }
  }
  // display maths written inside a sentence becomes its own line
  return B.flatMap(b => {
    if (!b.s || !b.s.includes('$$')) return [b];
    return b.s.split('$$').map((x, i) => i % 2 ? { t: 'eq', tex: x.trim() } : { ...b, t: i ? 'p' : b.t, s: x.trim() }).filter(x => x.tex || x.s);
  });
}
function parseSlides(md) {
  const out = []; let cur = null, body = [];
  const flush = () => { if (cur) { cur.blocks = parseMd(body.join('\n')); if (cur.blocks.length || cur.note) out.push(cur); } body = []; };
  let fence = false;
  for (const l of String(md || '').split('\n')) {
    if (l.trim().startsWith('```')) fence = !fence;
    const m = !fence && l.match(/^#{1,2}\s+(.*)/), n = !fence && l.match(/^\s*(?:\*\*)?Notes?:(?:\*\*)?\s*(.*)/i);
    if (m) { flush(); cur = { title: m[1].replace(/^slide\s*\d+\s*[:.–-]\s*/i, '').replace(/\*\*/g, ''), note: '' }; }
    else if (n && cur) cur.note += (cur.note ? ' ' : '') + n[1];
    else body.push(l);
  }
  flush(); return out;
}

// ---------- maths ----------
const mathCache = new Map();
function mathSvg(tex, display) {
  const k = (display ? 'D' : 'I') + tex; if (mathCache.has(k)) return mathCache.get(k);
  let r = null;
  try {
    const svg = MathJax.tex2svg(tex, { display: !!display }).querySelector('svg');
    if (svg && !svg.querySelector('[data-mml-node="merror"]')) {
      const [x, y, w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
      if (w > 0) r = { svg, x, w: w / 1000, asc: -y / 1000, desc: (y + h) / 1000 };
    }
  } catch (e) { console.warn('maths', tex, e); }
  mathCache.set(k, r); return r;
}
const mathMl = (tex, display) => { try { const s = MathJax.tex2mml(tex, { display: !!display }); return s.includes('<merror') ? null : s; } catch { return null; } };
// maths as styled text runs, for editable slide text
const ACC = { '^': '\u0302', '¯': '\u0304', '―': '\u0304', '‾': '\u0304', '~': '\u0303', '→': '\u20D7', '˙': '\u0307', '.': '\u0307', '¨': '\u0308' }, BB = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ' };
function mathRuns(tex) {
  const x = mathMl(tex); if (!x) return [{ s: tex }];
  const flat = r => r.map(a => a.s).join('');
  const go = (n, st) => {
    if (n.nodeType !== 1) return [];
    const k = [...n.children], all = () => k.flatMap(c => go(c, st)), wrap = r => flat(r).trim().length > 1 && !/^[\d.]+$/.test(flat(r).trim()) ? [{ ...st, s: '(' }, ...r, { ...st, s: ')' }] : r;
    const sub = c => go(c, st.sub || st.sup ? st : { ...st, sub: true }), sup = c => go(c, st.sub || st.sup ? st : { ...st, sup: true });
    const tx = n.textContent.replace(/[\u2061-\u2064]/g, ''), v = n.getAttribute('mathvariant') || '';
    switch (n.localName) {
      case 'mi': return [{ ...st, s: v === 'double-struck' ? (BB[tx] || tx) : tx, i: tx.length === 1 && /[a-zα-ω]/i.test(tx) && (!v || v.includes('italic')), b: v.includes('bold') }];
      case 'mn': return [{ ...st, s: tx, b: v.includes('bold') }];
      case 'mo': return tx ? [{ ...st, s: /^[=+−≤≥≠≈∈→⇒×·<>∼⊂⊆∪∩∝←↔±∣]$/.test(tx) && !st.sub && !st.sup ? ` ${tx} ` : tx === ',' ? ', ' : tx }] : [];
      case 'mtext': return [{ ...st, s: tx }];
      case 'mspace': return [{ ...st, s: ' ' }];
      case 'mfrac': return [...wrap(go(k[0], st)), { ...st, s: '/' }, ...wrap(go(k[1], st))];
      case 'msqrt': return [{ ...st, s: '√' }, ...wrap(all())];
      case 'mroot': return [...sup(k[1]), { ...st, s: '√' }, ...wrap(go(k[0], st))];
      case 'msub': case 'munder': return [...go(k[0], st), ...sub(k[1])];
      case 'msup': return [...go(k[0], st), ...sup(k[1])];
      case 'mover': { const a = ACC[k[1].textContent.trim()], b = go(k[0], st); return a && flat(b).length === 1 ? [{ ...b[0], s: b[0].s + a }] : a ? b : [...b, ...sup(k[1])]; }
      case 'msubsup': case 'munderover': return [...go(k[0], st), ...sub(k[1]), ...sup(k[2])];
      case 'mtable': return k.flatMap((r, i) => [...(i ? [{ ...st, s: '; ' }] : []), ...[...r.children].flatMap((c, j) => [...(j ? [{ ...st, s: ', ' }] : []), ...go(c, st)])]);
      default: return all();
    }
  };
  return go(new DOMParser().parseFromString(x, 'text/xml').documentElement, {}).filter(r => r.s);
}

// ---------- HTML preview ----------
function mathHtml(tex, d) {
  const m = mathSvg(tex, d); if (!m) return `<code>${esc(tex)}</code>`;
  const c = m.svg.cloneNode(true); c.setAttribute('aria-label', tex); return c.outerHTML;
}
const inHtml = s => inline(s).map(t => t.m ? mathHtml(t.m) : (h => t.code ? `<code>${h}</code>` : t.b ? `<b>${t.i ? `<i>${h}</i>` : h}</b>` : t.i ? `<i>${h}</i>` : h)(esc(t.s))).join('');
const blocksHtml = B => B.map(b => ({
  h: () => { const n = Math.min(4, Math.max(2, b.l)); return `<h${n}>${inHtml(b.s)}</h${n}>`; },
  p: () => `<p>${inHtml(b.s)}</p>`, opt: () => `<p class="opt">${inHtml(b.s)}</p>`,
  li: () => `<div class="li l${b.l}"><i class="b">${b.n || '•'}</i>${b.n ? '&ensp;' : ''}${inHtml(b.s)}</div>`,
  eq: () => `<div class="eq">${mathHtml(b.tex, true)}</div>`, code: () => `<pre>${esc(b.text)}</pre>`,
  svg: () => `<p class="pic"><img alt="Drawing for the lesson" src="${esc(svgUrl(b.svg))}"></p>`,
  flow: () => `<div class="flow">${b.steps.map(s => `<span>${inHtml(s)}</span>`).join('→')}</div>`,
  tbl: () => `<div class="scroll"><table>${b.rows.map((r, i) => `<tr>${r.map(c => i ? `<td>${inHtml(c)}</td>` : `<th>${inHtml(c)}</th>`).join('')}</tr>`).join('')}</table></div>`
}[b.t])()).join('');
const slidesHtml = md => parseSlides(md).map(s => `<div class="sl"><h3>${inHtml(s.title)}</h3>${blocksHtml(s.blocks)}${s.note ? `<p class="note">Speaker note: ${inHtml(s.note)}</p>` : ''}</div>`).join('');

