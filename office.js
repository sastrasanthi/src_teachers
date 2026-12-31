// Word (.docx) and PowerPoint (.pptx) writers.
const BLUE = '#2F2484', GREY = '#4F4D73', PALE = '#ECEBFA', INK = '#1B1940';
const FONT = { ascii: 'Calibri', hAnsi: 'Calibri', cs: 'Nirmala UI', eastAsia: 'Calibri' }; // Nirmala UI carries Tamil and the other Indian scripts
function colWidths(rows, total) {
  const n = rows[0].length, w = Array.from({ length: n }, (_, j) => Math.min(60, Math.max(7, ...rows.map(r => r.span ? 0 : Math.sqrt(String(r[j] || '').length) * 4.2)))), s = w.reduce((a, b) => a + b);
  return w.map(x => x / s * total);
}
function ommlNode(tex, display) {
  const x = mathMl(tex, display); if (!x) return null;
  try { const n = docx.ImportedXmlComponent.fromXmlString(toOmml(x)); return n.rootKey ? n : n.root.find(r => r && r.rootKey); } catch (e) { console.warn('word maths', tex, e); return null; }
}
// a drawing written as SVG becomes a PNG; it is only ever opened as an image, never as page markup
const svgUrl = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(/xmlns=/.test(s) ? s : s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
async function drawPictures(blocks) {
  for (const b of blocks) if (b.t === 'svg' && !b.png) try {
    const v = (b.svg.match(/viewBox=["']([^"']+)/) || [])[1]?.trim().split(/[\s,]+/).map(Number), w = v?.[2] || 640, h = v?.[3] || 360;
    const im = new Image(); im.src = svgUrl(b.svg.replace(/<svg([^>]*)>/, (_, a) => `<svg${a.replace(/\s(width|height)=["'][^"']*["']/g, '')} width="${w}" height="${h}">`)); await im.decode();
    const c = document.createElement('canvas'), k = 1400 / w; c.width = 1400; c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    b.url = c.toDataURL('image/png'); b.png = Uint8Array.from(atob(b.url.split(',')[1]), x => x.charCodeAt(0)); b.w = w; b.h = h;
  } catch (e) { console.warn('drawing', e); }
  return blocks;
}
async function tidy(blob, type, fix) { // drops ZIP folder entries, which some cloud editors reject
  const Z = await JSZip.loadAsync(blob); for (const [k, f] of Object.entries(Z.files)) if (f.dir) delete Z.files[k];
  if (fix) await fix(Z); return Z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.' + type });
}
function makeDocx(spec) {
  const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType, Footer, PageNumber, TabStopType, HeadingLevel, PageOrientation, VerticalAlign, TableLayoutType } = docx;
  const land = !!spec.landscape, CW = land ? 14678 : 9746, c = spec.cover, hx = s => s.replace('#', '');
  const runs = (s, o = {}) => inline(s).map(t => (t.m && ommlNode(t.m)) || new TextRun({ text: t.s ?? t.m, bold: t.b || o.bold, italics: t.i, color: o.color, size: o.size, font: t.code ? 'Consolas' : undefined }));
  const line = { style: BorderStyle.SINGLE, size: 4, color: 'B9C5DF' }, box = { top: line, bottom: line, left: line, right: line }, none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, nobox = { top: none, bottom: none, left: none, right: none };
  const shade = f => ({ type: ShadingType.CLEAR, color: 'auto', fill: f }), pad = { top: 60, bottom: 60, left: 90, right: 90 };
  const cell = (children, w, o = {}) => new TableCell({ children, width: { size: Math.round(w), type: WidthType.DXA }, borders: o.borders || box, margins: pad, shading: o.fill ? shade(o.fill) : undefined, columnSpan: o.span, verticalAlign: o.mid ? VerticalAlign.CENTER : undefined });
  const table = (rows, widths, o = {}) => new Table({ rows, columnWidths: widths.map(Math.round), width: { size: Math.round(widths.reduce((a, b) => a + b)), type: WidthType.DXA }, layout: TableLayoutType.FIXED, alignment: o.center ? AlignmentType.CENTER : undefined });
  const cen = (s, size, color, bold, before = 0, after = 100) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before, after }, children: [new TextRun({ text: s, size, color, bold })] });
  // heading block of the sheet: school, title, lesson line, and name/date/marks for a question paper
  const K = [];
  if (c.school) K.push(cen(c.school, 28, hx(INK), true, 0, 60));
  K.push(cen(c.title, 38, hx(BLUE), true, 0, 50));
  K.push(cen(c.line, 22, hx(GREY), false, 0, c.names ? 120 : 60));
  if (c.names) K.push(new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 5600 }], spacing: { after: 60 }, children: [new TextRun('Name: ______________________________\tDate: ______________')] }));
  K.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: hx(BLUE), space: 1 } }, spacing: { after: 160 }, children: [] }));
  let brk = false; const P = o => { const p = new Paragraph({ ...o, pageBreakBefore: brk || undefined }); brk = false; return p; };
  if (spec.blocks[0]?.t === 'tbl') K.push(P({ children: [], spacing: { after: 0 } }));
  for (const b of spec.blocks) {
    if (b.t === 'break') { brk = true; continue; }
    if (b.t === 'h') K.push(P({ heading: [, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][Math.min(4, b.l)], keepNext: true, children: runs(b.s) }));
    else if (b.t === 'p') K.push(P({ spacing: { after: 120, line: 276 }, children: runs(b.s) }));
    else if (b.t === 'opt') K.push(P({ indent: { left: 400 }, spacing: { after: 40 }, children: runs(b.s) }));
    else if (b.t === 'li') K.push(P(b.n ? { indent: { left: 460 + b.l * 400, hanging: 400 }, tabStops: [{ type: TabStopType.LEFT, position: 460 + b.l * 400 }], spacing: { after: 60, line: 269 }, children: [new TextRun(b.n + '\t'), ...runs(b.s)] } : { numbering: { reference: 'dots', level: b.l }, spacing: { after: 60, line: 269 }, children: runs(b.s) }));
    else if (b.t === 'eq') K.push(P({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 140 }, children: [ommlNode(b.tex, true) || new TextRun({ text: b.tex, font: 'Consolas' })] }));
    else if (b.t === 'svg') { if (b.png) { const k = Math.min(430 / b.w, 290 / b.h); K.push(P({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 140 }, children: [new ImageRun({ type: 'png', data: b.png, transformation: { width: Math.round(b.w * k), height: Math.round(b.h * k) }, altText: { title: 'Drawing', description: 'Drawing for the lesson', name: 'Drawing' } })] })); } }
    else if (b.t === 'code') { const L = b.text.split('\n'); L.forEach((l, i) => K.push(P({ shading: shade('F1F4FB'), spacing: { after: i === L.length - 1 ? 140 : 0 }, children: [new TextRun({ text: l || ' ', font: 'Consolas', size: 19 })] }))); }
    else if (b.t === 'flow') {
      const n = b.steps.length, aw = 420, w = Math.min(2600, (CW - aw * (n - 1)) / n), ch = [], ws = [];
      b.steps.forEach((s, i) => { if (i) { ch.push(cell([new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '→', bold: true, color: hx(BLUE), size: 26 })] })], aw, { borders: nobox, mid: true })); ws.push(aw); } const e = { style: BorderStyle.SINGLE, size: 10, color: hx(BLUE) }; ch.push(cell([new Paragraph({ alignment: AlignmentType.CENTER, children: runs(s, { bold: true }) })], w, { borders: { top: e, bottom: e, left: e, right: e }, fill: hx(PALE), mid: true })); ws.push(w); });
      K.push(table([new TableRow({ children: ch, cantSplit: true })], ws, { center: true }), new Paragraph({ spacing: { after: 100 }, children: [] }));
    }
    else if (b.t === 'tbl') {
      const ws = colWidths(b.rows, CW, b.widths), sz = Math.round((spec.tableSize || 10) * 2);
      K.push(table(b.rows.map((r, i) => r.span ? new TableRow({ cantSplit: true, children: [cell([new Paragraph({ keepNext: true, children: runs(r.span, { bold: true, color: hx(BLUE), size: sz + 1 }) })], CW, { span: ws.length, fill: hx(PALE) })] })
        : new TableRow({ tableHeader: !i, cantSplit: true, height: spec.rowH && i ? { value: spec.rowH, rule: 'atLeast' } : undefined, children: r.map((s, j) => cell([new Paragraph({ children: runs(s, i ? { size: sz } : { bold: true, color: 'FFFFFF', size: sz }) })], ws[j], { fill: i ? undefined : hx(BLUE), mid: !!spec.rowH })) })), ws), new Paragraph({ spacing: { after: 100 }, children: [] }));
    }
  }
  const head = (size, before) => ({ run: { size, bold: true, color: hx(BLUE), font: FONT }, paragraph: { spacing: { before, after: 90 } } });
  const foot = new Footer({ children: [new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 4, color: 'B9C5DF', space: 4 } }, tabStops: [{ type: TabStopType.CENTER, position: CW / 2 }, { type: TabStopType.RIGHT, position: CW }], children: [c.meta.coord || '', '\t', c.meta.name || '', '\t', PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES].map(x => new TextRun({ size: 18, color: hx(GREY), children: [x] })) })] });
  return Packer.toBlob(new Document({
    creator: c.meta.coord || '', title: c.title,
    styles: { default: { document: { run: { font: FONT, size: 22 } }, heading1: head(36, 260), heading2: head(30, 260), heading3: head(25, 200), heading4: head(22, 160) } },
    numbering: { config: [{ reference: 'dots', levels: [0, 1, 2].map(l => ({ level: l, format: 'bullet', text: ['•', '–', '•'][l], alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420 + l * 400, hanging: 280 } } } })) }] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: land ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: { top: 1080, bottom: 1000, left: 1080, right: 1080 } } }, footers: { default: foot }, children: K }]
  })).then(b => tidy(b, 'wordprocessingml.document'));
}


// PowerPoint: title bar, then blocks stacked down the slide at the largest size that fits.
async function makePptx(slides, c) {
  const X = new PptxGenJS(), hx = s => s.replace('#', ''), F = c.indic ? 'Nirmala UI' : 'Calibri', W = 13.333, LX = .55, LW = W - 1.1, TOP = 1.12, BOT = 6.85;
  X.layout = 'LAYOUT_WIDE'; X.title = c.title;
  const runs = (s, o) => { const r = inline(s).flatMap(t => t.m ? mathRuns(t.m) : [t]); return (r.length ? r : [{ s: ' ' }]).map(t => ({ text: t.s, options: { bold: !!(t.b || o.bold), italic: !!t.i, subscript: !!t.sub, superscript: !!t.sup, fontFace: F, fontSize: o.size, color: hx(o.color || INK) } })); };
  const plainLen = s => inline(s).reduce((a, t) => a + (t.m ? mathRuns(t.m).reduce((x, r) => x + r.s.length, 0) : t.s.length), 0);
  const lines = (s, w, z) => Math.max(1, Math.ceil(plainLen(s) * z * (c.indic ? .66 : .52) / 72 / w)), lh = z => z * 1.24 / 72;
  const T = X.addSlide(); T.background = { color: hx(BLUE) };
  T.addText(c.title, { x: .8, y: 2.1, w: W - 1.6, h: 1.9, align: 'center', valign: 'bottom', fontFace: F, fontSize: c.title.length > 40 ? 36 : 46, bold: true, color: 'FFFFFF', fit: 'shrink' });
  T.addText(c.line, { x: .8, y: 4.15, w: W - 1.6, h: .8, align: 'center', valign: 'top', fontFace: F, fontSize: 20, color: 'FFD95A' });
  if (c.school) T.addText(c.school, { x: .8, y: 5.6, w: W - 1.6, h: .6, align: 'center', fontFace: F, fontSize: 20, color: 'FFFFFF' });
  for (const [i, s] of slides.entries()) {
    const p = X.addSlide(), pic = s.blocks.find(b => b.t === 'svg' && b.url), B = s.blocks.filter(b => b.t !== 'svg'), side = pic && B.length, w = side ? LW * .52 : LW;
    p.addShape(X.ShapeType.rect, { x: 0, y: 0, w: W, h: .9, fill: { color: hx(BLUE) } });
    p.addText(runs(s.title, { size: plainLen(s.title) > 48 ? 24 : 30, bold: true, color: '#FFFFFF' }), { x: LX, y: 0, w: LW, h: .9, valign: 'middle', margin: 0 });
    const hOf = (b, z) => b.t === 'tbl' ? b.rows.reduce((a, r) => a + Math.max(...r.map(q => lines(q, w / r.length - .2, z * .85))) * lh(z * .85) + .14, 0) : b.t === 'flow' ? 1 : b.t === 'code' ? b.text.split('\n').length * lh(z * .8) + .2 : lines(b.s ?? b.tex, w - .4, z) * lh(z) + z * .4 / 72;
    let z = 32; while (z > 14 && B.reduce((a, b) => a + hOf(b, z) + (b.s ? 0 : .15), 0) > BOT - TOP) z--;
    let y = TOP, box = null; const flush = () => { if (box) p.addText(box.r, { x: LX, y: box.y, w, h: y - box.y, margin: 0, valign: 'top', fontFace: F }); box = null; };
    for (const b of B) {
      const h = hOf(b, z);
      if (b.s != null || b.t === 'eq') {
        box ||= { r: [], y }; const r = b.t === 'eq' ? runs('$' + b.tex + '$', { size: z, bold: true, color: BLUE }) : runs(b.s, { size: z, bold: b.t === 'h', color: b.t === 'h' ? BLUE : INK });
        if (b.n) r[0].text = b.n + ' ' + r[0].text;
        Object.assign(r[0].options, { paraSpaceAfter: Math.round(z * .4) }, b.t === 'li' && !b.n ? { bullet: { indent: 20 }, indentLevel: b.l } : {}, b.t === 'eq' ? { align: 'center' } : {});
        r[r.length - 1].options.breakLine = true; box.r.push(...r); y += h; continue;
      }
      flush();
      if (b.t === 'tbl') p.addTable(b.rows.map((r, ri) => r.map(q => ({ text: runs(q, { size: Math.round(z * .85), bold: !ri, color: ri ? INK : '#FFFFFF' }), options: ri ? {} : { fill: { color: hx(BLUE) } } }))), { x: LX, y: y + .05, w, colW: colWidths(b.rows, w), border: { type: 'solid', pt: .75, color: 'B9C5DF' }, valign: 'middle', margin: [.05, .09, .05, .09] });
      else if (b.t === 'flow') { const m = b.steps.length, g = .4, bw = (w - g * (m - 1)) / m; b.steps.forEach((q, j) => { p.addText(runs(q, { size: Math.min(20, z), bold: true }), { shape: X.ShapeType.roundRect, rectRadius: .08, x: LX + j * (bw + g), y: y + .05, w: bw, h: .85, fill: { color: hx(PALE) }, line: { color: hx(BLUE), width: 1.25 }, align: 'center', valign: 'middle', margin: 4 }); if (j < m - 1) p.addShape(X.ShapeType.line, { x: LX + j * (bw + g) + bw + .04, y: y + .47, w: g - .08, h: 0, line: { color: hx(BLUE), width: 1.75, endArrowType: 'triangle' } }); }); }
      else if (b.t === 'code') p.addText(b.text, { x: LX, y: y + .05, w, h: h - .05, fontFace: 'Consolas', fontSize: Math.round(z * .8), color: hx(INK), fill: { color: hx(PALE) }, margin: 6, valign: 'top' });
      y += h + .15;
    }
    flush();
    if (pic) { const bw = side ? LW * .44 : LW, bh = BOT - TOP, k = Math.min(bw / pic.w, bh / pic.h), pw = pic.w * k, ph = pic.h * k; p.addImage({ data: pic.url, x: side ? LX + LW - bw + (bw - pw) / 2 : (W - pw) / 2, y: TOP + (bh - ph) / 2, w: pw, h: ph, altText: 'Drawing for: ' + s.title }); }
    p.addText(c.foot, { x: LX, y: 6.98, w: LW - 1.2, h: .36, fontFace: F, fontSize: 12, color: hx(GREY), margin: 0 });
    p.addText(`${i + 2} / ${slides.length + 1}`, { x: W - 1.75, y: 6.98, w: 1.2, h: .36, align: 'right', fontFace: F, fontSize: 12, color: hx(GREY), margin: 0 });
    if (s.note) p.addNotes(inline(s.note).map(t => t.m ? mathRuns(t.m).map(r => r.s).join('') : t.s).join(''));
  }
  // PptxGenJS repeats paragraph settings before every run; PowerPoint wants them once
  return tidy(await X.write({ outputType: 'blob' }), 'presentationml.presentation', async Z => { for (const f of Object.keys(Z.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f))) Z.file(f, (await Z.file(f).async('string')).replace(/<a:p>([\s\S]*?)<\/a:p>/g, (_, b) => '<a:p>' + b.replace(/<a:pPr\b(?:[^>]*\/>|[\s\S]*?<\/a:pPr>)/g, (x, at) => at ? '' : x) + '</a:p>'), { createFolders: false }); });
}
