// MathML (from MathJax) to Office Math, so equations stay editable in Word.
function toOmml(xml) {
  const D = new DOMParser().parseFromString(xml, 'text/xml').documentElement;
  const val = (t, v) => `<m:${t} m:val="${esc(v)}"/>`, box = (t, x) => `<m:${t}>${x}</m:${t}>`, tex = n => (n.textContent || '').replace(/[\u2061-\u2064]/g, '');
  const STY = { normal: val('sty', 'p'), bold: val('sty', 'b'), italic: '', 'bold-italic': val('sty', 'bi'), 'double-struck': val('scr', 'double-struck') + val('sty', 'p'), script: val('scr', 'script'), 'bold-script': val('scr', 'script') + val('sty', 'b'), fraktur: val('scr', 'fraktur') + val('sty', 'p'), 'sans-serif': val('scr', 'sans-serif') + val('sty', 'p'), monospace: val('scr', 'monospace') + val('sty', 'p') };
  const run = (s, pr = '') => s ? `<m:r>${pr ? box('rPr', pr) : ''}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${esc(s).replace(/&#39;/g, "'")}</m:t></m:r>` : '';
  const kids = n => [...n.children], cls = n => n.getAttribute('data-mjx-texclass'), wrap = n => ['mrow', 'mstyle', 'mpadded', 'math', 'semantics'].includes(n.localName);
  const core = n => { while (n && wrap(n) && n.children.length === 1) n = n.children[0]; return n; };
  const NARY = /^[∑∏∐∫∬∭∮⋃⋂⨁⨂⋁⋀]$/, isN = n => { n = core(n); return n?.localName === 'mo' && NARY.test(tex(n).trim()); };
  const ACC = { '^': '\u0302', '~': '\u0303', '¯': '\u0304', '˙': '\u0307', '¨': '\u0308', '→': '\u20D7', 'ˇ': '\u030C', '˘': '\u0306' };
  const REL = /^[=<>≤≥≠≈≡∼∝→⇒⟹⟺⇔∈,;+−]$/;
  function row(list) { // siblings, so that sums and integrals can take what follows them
    let o = '';
    for (let i = 0; i < list.length; i++) {
      const n = list[i], c = n.localName;
      if (['munder', 'mover', 'munderover', 'msub', 'msup', 'msubsup'].includes(c) && isN(n.children[0])) {
        const e = []; while (i + 1 < list.length && !(list[i + 1].localName === 'mo' && REL.test(tex(list[i + 1]).trim())) && !(cls(list[i + 1]) === 'CLOSE')) e.push(list[++i]);
        const k = n.children, sub = /sub|under/.test(c) ? k[1] : null, sup = c === 'msup' || c === 'mover' ? k[1] : k[2];
        o += box('nary', box('naryPr', val('chr', tex(core(k[0])).trim()) + val('limLoc', c[1] === 's' ? 'subSup' : 'undOvr') + (sub ? '' : val('subHide', '1')) + (sup ? '' : val('supHide', '1'))) + box('sub', sub ? go(sub) : '') + box('sup', sup ? go(sup) : '') + box('e', row(e)));
      } else o += go(n);
    }
    return o;
  }
  function go(n) {
    const k = kids(n), t = tex(n), v = n.getAttribute('mathvariant'), e = x => box('e', go(x));
    switch (n.localName) {
      case 'mi': return run(t, STY[v] ?? (v?.includes('caligraphic') ? STY.script : [...t].length > 1 ? STY.normal : ''));
      case 'mn': return run(t, v ? STY[v] || STY.normal : STY.normal);
      case 'mo': return run(t, v?.includes('bold') ? STY.bold : STY.normal);
      case 'mtext': case 'ms': return run(t, val('nor', '1'));
      case 'mspace': return parseFloat(n.getAttribute('width')) >= .5 ? run(parseFloat(n.getAttribute('width')) >= 1.5 ? '\u2003\u2003' : '\u2003', val('nor', '1')) : '';
      case 'mfrac': return box('f', (/^0/.test(n.getAttribute('linethickness') || '') ? box('fPr', val('type', 'noBar')) : '') + box('num', go(k[0])) + box('den', go(k[1])));
      case 'msqrt': return box('rad', box('radPr', val('degHide', '1')) + '<m:deg/>' + box('e', row(k)));
      case 'mroot': return box('rad', box('deg', go(k[1])) + e(k[0]));
      case 'msub': return box('sSub', e(k[0]) + box('sub', go(k[1])));
      case 'msup': return box('sSup', e(k[0]) + box('sup', go(k[1])));
      case 'msubsup': return box('sSubSup', e(k[0]) + box('sub', go(k[1])) + box('sup', go(k[2])));
      case 'mover': {
        const s = tex(k[1]).trim(); if (ACC[s] && core(k[1])?.localName === 'mo') return box('acc', box('accPr', val('chr', ACC[s])) + e(k[0]));
        if (/^[―‾_]$/.test(s)) return box('bar', box('barPr', val('pos', 'top')) + e(k[0]));
        if (s === '⏞') return box('groupChr', box('groupChrPr', val('chr', '⏞') + val('pos', 'top') + val('vertJc', 'bot')) + e(k[0]));
        return box('limUpp', e(k[0]) + box('lim', go(k[1])));
      }
      case 'munder': { const s = tex(k[1]).trim(); if (/^[―_]$/.test(s)) return box('bar', box('barPr', val('pos', 'bot')) + e(k[0])); if (s === '⏟') return box('groupChr', box('groupChrPr', val('chr', '⏟')) + e(k[0])); return box('limLow', e(k[0]) + box('lim', go(k[1]))); }
      case 'munderover': return box('limUpp', box('e', box('limLow', e(k[0]) + box('lim', go(k[1])))) + box('lim', go(k[2])));
      case 'mtable': {
        const R = k.map(r => kids(r).filter(c => c.localName === 'mtd')), al = n.getAttribute('columnalign') || '';
        if (al.startsWith('right')) return box('eqArr', R.map(r => box('e', r.map((c, i) => (i % 2 ? run('&') : i ? run('\u2003', val('nor', '1')) + run('&') : '') + row(kids(c))).join(''))).join(''));
        const nc = Math.max(1, ...R.map(r => r.length)); return box('m', box('mPr', box('mcs', box('mc', box('mcPr', val('count', nc) + val('mcJc', al.startsWith('left') ? 'left' : 'center'))))) + R.map(r => box('mr', Array.from({ length: nc }, (_, i) => box('e', r[i] ? row(kids(r[i])) : '')).join(''))).join(''));
      }
      case 'menclose': return /box/.test(n.getAttribute('notation') || '') ? box('borderBox', box('e', row(k))) : row(k);
      case 'mphantom': case 'annotation': return '';
      default: {
        if (k.length > 1 && cls(k[0]) === 'OPEN' && k[0].localName === 'mo' && cls(k[k.length - 1]) === 'CLOSE') return box('d', box('dPr', val('begChr', tex(k[0]).trim()) + val('endChr', tex(k[k.length - 1]).trim())) + box('e', row(k.slice(1, -1))));
        return row(k);
      }
    }
  }
  return `<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${row(kids(D))}</m:oMath>`;
}
