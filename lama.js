// Pembaca Word 97–2003 (.doc) dan Excel 97–2003 (.xls) langsung di browser.
// .doc menjadi bentuk antara (lihat konversi.js); .xls menjadi buku kerja lengkap dengan gaya sel.
import { skrip } from './core.js';
const CP = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const baris = async buf => { await skrip('vendor/xlsx.core.min.js'); let c; try { c = window.XLSX.CFB.read(new Uint8Array(buf), { type: 'array' }); } catch { throw Error('Berkas ini rusak atau bukan format Office lama.'); } return n => { const f = window.XLSX.CFB.find(c, n); return f && f.content ? Uint8Array.from(f.content) : null; }; };
const V = u => new DataView(u.buffer, u.byteOffset, u.byteLength);
/** Cari JPEG/PNG di dalam potongan data gambar Office. */
export function gambarDi(u, a = 0, b = u.length) {
  for (let i = a; i < b - 8; i++) {
    if (u[i] === 0x89 && u[i + 1] === 0x50 && u[i + 2] === 0x4e && u[i + 3] === 0x47) return new Blob([u.slice(i, b)], { type: 'image/png' });
    if (u[i] === 0xff && u[i + 1] === 0xd8 && u[i + 2] === 0xff) return new Blob([u.slice(i, b)], { type: 'image/jpeg' });
  } return null;
}
const wadah = (u, a, b, fn, induk = []) => { const d = V(u); while (a + 8 <= b) { const v = d.getUint16(a, true), t = d.getUint16(a + 2, true), n = d.getUint32(a + 4, true), e = Math.min(b, a + 8 + n); if (t < 0xf000) return a; const x = { t, inst: v >> 4, a: a + 8, b: e, induk }; fn(x); if ((v & 15) === 15) wadah(u, a + 8, e, fn, [...induk, x]); a = a + 8 + n; } return a; };
const sifat = (u, x) => { const d = V(u), r = {}; for (let i = 0; i < x.inst && x.a + i * 6 + 6 <= x.b; i++) r[d.getUint16(x.a + i * 6, true) & 0x3fff] = d.getUint32(x.a + i * 6 + 2, true); return r; };

// ---------- WORD 97–2003 ----------
export async function bacaDoc(buf) {
  const ambil = await baris(buf), w = ambil('WordDocument'); if (!w) throw Error('Ini bukan dokumen Word 97–2003.'); const d = V(w), f = d.getUint16(10, true);
  if (d.getUint16(0, true) !== 0xa5ec) throw Error('Versi Word ini terlalu lama. Buka di Word lalu simpan sebagai .docx.'); if (f & 0x100) throw Error('Dokumen ini dikunci sandi. Buka kuncinya dulu.');
  const T = ambil(f & 0x200 ? '1Table' : '0Table'), t = V(T), data = ambil('Data'), U = o => d.getUint32(o, true);
  const sprm = (u, a, b) => { const x = V(u), r = []; while (a + 2 <= b) { const op = x.getUint16(a, true); a += 2; let n = [1, 1, 2, 4, 2, 2, 0, 3][op >> 13], s = a; if (op >> 13 === 6) { if (op === 0xd608 || op === 0xd606) { n = x.getUint16(a, true) + 1; } else { n = x.getUint8(a) + 1; if (op === 0xc615 && n === 256) n = 1; } } if (a + n > b) break; r.push([op, s, n, u]); a += n; } return r; };
  const nil = ([op, s, n, u]) => { const x = V(u); return n === 1 ? x.getUint8(s) : n === 2 ? x.getUint16(s, true) : n === 3 ? x.getUint16(s, true) | x.getUint8(s + 2) << 16 : n === 4 && op >> 13 !== 6 ? x.getUint32(s, true) : null; };
  const pakaiP = (o, l) => { for (const s of l) { const v = nil(s); switch (s[0]) { case 0x2416: o.tab = v; break; case 0x2417: o.ttp = v; break; case 0x2403: case 0x2461: o.jc = v; break; case 0x2407: o.pb = v; break; case 0x9407: { const h = V(s[3]).getInt16(s[1], true); o.h = Math.abs(h) / 20; break; } case 0xd608: { const x = V(s[3]), n = x.getUint8(s[1] + 2); let q = s[1] + 3; o.x = []; for (let i = 0; i <= n; i++, q += 2) o.x.push(x.getInt16(q, true) / 20); o.tc = []; for (let i = 0; i < n; i++, q += 20) { if (q + 20 > s[1] + s[2] + 1) { o.tc.push({ g: 0, br: true }); continue; } const g = x.getUint16(q, true); let br = false; for (let k = 4; k < 20; k += 4) { const z = x.getUint32(q + k, true); if (z && z !== 0xffffffff && (z >> 8 & 255)) br = true; } o.tc.push({ g, br }); } break; } case 0xd613: case 0xd605: { const x = V(s[3]); for (let i = s[1] + 1; i + 4 <= s[1] + s[2]; i += 4) if (x.getUint32(i, true) >> 8 & 255 && x.getUint32(i, true) !== 0xffffffff) o.brT = true; break; } case 0xd612: { o.shd = []; for (let i = s[1] + 1; i + 10 <= s[1] + s[2]; i += 10) { const u = s[3]; o.shd.push(u[i + 7] === 0 && !(u[i + 4] === 255 && u[i + 5] === 255 && u[i + 6] === 255) ? [4, 5, 6].map(k => u[i + k].toString(16).padStart(2, '0')).join('').toUpperCase() : null); } break; } } } return o; };
  const pakaiC = (o, l) => { for (const s of l) { const v = nil(s), g = k => o[k] = v > 1 ? (v === 129 ? !o['g' + k] : o['g' + k]) : !!v; switch (s[0]) { case 0x0835: g('b'); break; case 0x0836: g('i'); break; case 0x083c: g('hid'); break; case 0x4a43: o.sz = v / 2; break; case 0x6a03: o.pic = v; break; case 0x0855: o.spec = v; break; case 0x6870: o.cl = v >>> 24 ? null : [v & 255, v >> 8 & 255, v >> 16 & 255].map(k => k.toString(16).padStart(2, '0')).join('').toUpperCase(); break; } } return o; };
  // gaya
  const gaya = []; { const a = U(0xa2), cb = t.getUint16(a, true), n = t.getUint16(a + 2, true), dasar = t.getUint16(a + 4, true); let p = a + 2 + cb; for (let i = 0; i < n && p + 2 <= T.length; i++) { const c = t.getUint16(p, true), s = p + 2; p = s + c; if (!c) { gaya.push(null); continue; } const g = { sti: t.getUint16(s, true) & 0xfff, sgc: t.getUint16(s + 2, true) & 15, base: t.getUint16(s + 2, true) >> 4, P: [], C: [] }; let q = s + dasar; q += 2 + t.getUint16(q, true) * 2 + 2; const upx = () => { if ((q - s) & 1) q++; if (q + 2 > p) return null; const n = t.getUint16(q, true), r = [q + 2, q + 2 + n]; q = r[1]; return r; }; if (g.sgc === 1) { const x = upx(), y = upx(); if (x) g.P = sprm(T, x[0] + 2, Math.min(x[1], p)); if (y) g.C = sprm(T, y[0], Math.min(y[1], p)); } gaya.push(g); } }
  const rantai = i => { const r = []; for (let k = 0; gaya[i] && k < 12; k++) { r.unshift(gaya[i]); i = gaya[i].base; if (i === 0xfff) break; } return r; };
  // potongan teks
  const ch = [], fc = []; { let a = U(0x1a2); const akhir = a + U(0x1a6); while (a < akhir && T[a] === 1) a += 3 + t.getUint16(a + 1, true); if (T[a] !== 2) throw Error('Isi dokumen Word ini tidak bisa dibaca.'); const lcb = t.getUint32(a + 1, true), n = (lcb - 4) / 12; a += 5; for (let i = 0; i < n; i++) { const c0 = t.getUint32(a + i * 4, true), c1 = t.getUint32(a + i * 4 + 4, true), r = t.getUint32(a + (n + 1) * 4 + i * 8 + 2, true), k = r & 0x40000000, o = k ? (r & 0x3fffffff) / 2 : r; for (let j = 0; j < c1 - c0; j++) { const q = k ? o + j : o + j * 2; if (q >= w.length) break; const x = k ? w[q] : d.getUint16(q, true); ch.push(k && x >= 128 && x < 160 ? CP[x - 128] : String.fromCharCode(x)); fc.push(q); } } }
  const plc = (o, lebar) => { const a = U(o), n = (U(o + 4) - 4) / (4 + lebar), r = []; for (let i = 0; i < n; i++) r.push([t.getUint32(a + i * 4, true), t.getUint32(a + i * 4 + 4, true), a + (n + 1) * 4 + i * lebar]); return r; };
  const fkp = (o, papx) => { const r = []; for (const [, , p] of plc(o, 4)) { const pg = (t.getUint32(p, true) & 0x3fffff) * 512, n = w[pg + 511]; for (let i = 0; i < n; i++) { const a = U(pg + i * 4), b = U(pg + i * 4 + 4), off = w[pg + (n + 1) * 4 + i * (papx ? 13 : 1)] * 2; let g = [], istd = 0; if (off) { let q = pg + off, c = w[q]; if (papx) { if (c === 0) { c = w[q + 1] * 2; q += 2; } else { c = c * 2 - 1; q++; } istd = d.getUint16(q, true); g = sprm(w, q + 2, q + c); } else g = sprm(w, q + 1, q + 1 + c); } r.push({ a, b, g, istd }); } } return r.sort((x, y) => x.a - y.a); };
  const PX = fkp(0x102, true), CX = fkp(0xfa, false), cari = (L, x) => { let a = 0, b = L.length - 1; while (a <= b) { const m = a + b >> 1; if (x < L[m].a) b = m - 1; else if (x >= L[m].b) a = m + 1; else return L[m]; } return null; };
  // gambar melayang
  const bse = [], bentuk = {}; { const a = U(0x22a), b = a + U(0x22e); if (b > a) { const baca = x => { if (x.t === 0xf007) { const o = t.getUint32(x.a + 28, true), n = t.getUint32(x.a + 20, true); bse.push(x.b - x.a > 60 ? gambarDi(T, x.a + 36, x.b) : o < w.length ? gambarDi(w, o, Math.min(w.length, o + 8 + n)) : null); } if (x.t === 0xf00a || x.t === 0xf00b) { const sp = x.induk[x.induk.length - 1]; if (x.t === 0xf00a) sp.id = t.getUint32(x.a, true); else if (sp.id != null) bentuk[sp.id] = sifat(T, x)[0x104]; } }; let p = wadah(T, a, a + 8 + t.getUint32(a + 4, true), baca); while (p < b - 9) { p = wadah(T, p + 1, Math.min(b, p + 9 + t.getUint32(p + 5, true)), baca); } } }
  const spa = {}; for (const [o, dasar] of [[0x1da, 0], [0x1e2, U(0x4c) + U(0x50)]]) if (U(o + 4)) for (const [cp, , p] of plc(o, 26)) { const id = t.getUint32(p, true), L = i => t.getInt32(p + i, true); spa[dasar + cp] = { id, w: (L(12) - L(4)) / 20, h: (L(16) - L(8)) / 20 }; }
  const AL = ['l', 'c', 'r', 'j'];
  const blok = (a, b) => {
    const out = []; let baris = null, sel = [], ps = [], tb = null, medan = [];
    for (let i = a; i < b;) {
      let e = i; while (e < b && !/[\r\x07\x0c]/.test(ch[e])) e++; const X = cari(PX, fc[Math.min(e, b - 1)]), ran = rantai(X?.istd || 0), P = {}; ran.forEach(g => pakaiP(P, g.P)); if (X) pakaiP(P, X.g);
      const G = { sz: 10 }; ran.forEach(g => pakaiC(G, g.C)); G.gb = G.b; G.gi = G.i; const runs = []; let k = i;
      while (k < e) {
        const c = cari(CX, fc[k]); let m = k + 1; while (m < e && c && fc[m] === fc[m - 1] + (fc[m] - fc[m - 1] === 2 ? 2 : 1) && fc[m] < c.b && fc[m] >= c.a) m++;
        const S = pakaiC({ ...G }, c?.g || []); let s = '';
        for (let j = k; j < m; j++) { const x = ch[j], n = x.charCodeAt(0); if (n === 0x13) { medan.push(0); continue; } if (n === 0x14) { medan[medan.length - 1] = 1; continue; } if (n === 0x15) { medan.pop(); continue; } if (medan.includes(0)) continue; if (n === 1 && S.pic != null && data && S.pic + 68 < data.length) { const v = V(data), lcb = v.getUint32(S.pic, true), hd = v.getUint16(S.pic + 4, true), im = gambarDi(data, S.pic + hd, S.pic + lcb); if (im) runs.push({ img: { blob: im, w: v.getUint16(S.pic + 28, true) * v.getUint16(S.pic + 32, true) / 2e4, h: v.getUint16(S.pic + 30, true) * v.getUint16(S.pic + 34, true) / 2e4 } }); } else if (n === 8 && spa[j]) { const q = spa[j], im = bse[(bentuk[q.id] || 0) - 1]; if (im) runs.push({ img: { blob: im, w: q.w, h: q.h } }); } else if (n === 0x0b) s += '\n'; else if (n === 0x1e) s += '-'; else if (n >= 32 || n === 9) s += x; }
        if (s && !S.hid) { const L = runs[runs.length - 1]; if (L && !L.img && L.b === !!S.b && L.i === !!S.i && L.sz === S.sz && L.cl === S.cl) L.t += s; else runs.push({ t: s, b: !!S.b, i: !!S.i, sz: S.sz, cl: S.cl }); } k = m;
      }
      const p = { k: 'p', al: AL[P.jc] || 'l', runs, sz: G.sz }, tanda = ch[e]; i = e + 1;
      if (P.tab) {
        if (tanda === '\x07' && P.ttp) { const n = P.tc?.length || sel.length, x = P.x || sel.map((_, i) => i * 100).concat(sel.length * 100); if (!tb) out.push(tb = { k: 't', baris: [] }); tb.baris.push({ x, h: P.h || 0, sel: Array.from({ length: n }, (_, i) => ({ ps: sel[i] || [], g: P.tc?.[i]?.g || 0, br: P.brT || P.tc?.[i]?.br, fill: P.shd?.[i] })) }); sel = []; ps = []; }
        else { ps.push(p); if (tanda === '\x07') { sel.push(ps); ps = []; } }
      } else { if (tb) tb = null; if (tanda === '\x0c' && !runs.length) { out.push({ k: 'break' }); continue; } out.push(p); if (tanda === '\x0c') out.push({ k: 'break' }); }
    }
    while (out.length && out[out.length - 1].k === 'break') out.pop();
    return out.map(x => x.k === 't' ? satukan(x) : x);
  };
  // baris dengan batas kolom berbeda disatukan ke satu kisi
  const satukan = tb => {
    const xs = []; tb.baris.forEach(r => r.x.forEach(v => { if (!xs.some(z => Math.abs(z - v) < 1.5)) xs.push(v); })); xs.sort((a, b) => a - b); const idx = v => xs.findIndex(z => Math.abs(z - v) < 1.5), buka = {};
    const rows = tb.baris.map((r, ri) => { const cells = []; r.sel.forEach((s, i) => { const hm = s.g & 3, vm = s.g >> 5 & 3; if (hm === 2) { const L = cells[cells.length - 1]; if (L) L.cs = idx(r.x[i + 1]) - L.c; return; } const c = idx(r.x[i]), cs = Math.max(1, idx(r.x[i + 1]) - c); if (vm === 1 && buka[c]) { buka[c].rs++; return; } const o = { c, cs, rs: 1, ps: s.ps, fill: s.fill }; if (vm === 3) buka[c] = o; else delete buka[c]; cells.push(o); }); return { h: r.h, cells }; });
    return { k: 't', cols: xs.slice(1).map((v, i) => v - xs[i]), border: tb.baris.some(r => r.sel.some(s => s.br)), rows };
  };
  const page = { w: 595, h: 842, ml: 72, mr: 72, mt: 72, mb: 72 }; try { const s = plc(0xca, 12)[0], q = t.getUint32(s[2] + 2, true); if (q !== 0xffffffff) for (const x of sprm(w, q + 2, q + 2 + d.getUint16(q, true))) { const v = nil(x) / 20, n = { 0xb01f: 'w', 0xb020: 'h', 0xb021: 'ml', 0xb022: 'mr', 0x9023: 'mt', 0x9024: 'mb' }[x[0]]; if (n && v > 0 && v < 3000) page[n] = v; } } catch { /* pakai A4 */ }
  const nT = U(0x4c), kosong = l => !l.some(x => x.k === 't' || x.runs?.some(r => r.img || r.t.trim())); let header = [], footer = [];
  if (U(0xf6) > 32) { const a = U(0xf2), n = U(0xf6) / 4, cp = i => i < n ? nT + U(0x50) + t.getUint32(a + i * 4, true) : 0, ambilH = L => { for (const i of L) { if (cp(i + 1) > cp(i)) { const x = blok(cp(i), cp(i + 1)); while (x.length > 1 && kosong([x[x.length - 1]])) x.pop(); if (!kosong(x)) return x; } } return []; }; header = ambilH([7, 6, 10]); footer = ambilH([9, 8, 11]); }
  const blocks = blok(0, nT); while (blocks.length > 1 && blocks[blocks.length - 1].k === 'p' && kosong([blocks[blocks.length - 1]])) blocks.pop();
  return { page, header, footer, blocks };
}

// ---------- EXCEL 97–2003 ----------
const PAL = '000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF800000008000000080808000800080008080C0C0C08080809999FF993366FFFFCCCCFFFF660066FF80800066CCCCCCFF000080FF00FFFFFF0000FFFF80008080000000808000 00FF00CCFFCCFFFFCCFFCCFFFF9999CCFFFF99CCCC99FFFFCC993366FF33CCCC99CC00FFCC00FF9900FF6600666699969696003366339966003300333300993300993366333399333333'.replace(' ', '').match(/.{6}/g);
export async function bacaXls(buf) {
  const ambil = await baris(buf), w = ambil('Workbook') || ambil('Book'); if (!w) throw Error('Ini bukan berkas Excel 97–2003.'); let wb; try { wb = window.XLSX.read(new Uint8Array(buf), { type: 'array', cellFormula: true, cellNF: true, cellText: false }); } catch (e) { throw Error(/password|encrypt/i.test(e.message) ? 'Berkas Excel ini dikunci sandi. Buka kuncinya dulu.' : 'Berkas Excel ini tidak bisa dibaca.'); }
  const d = V(w), pal = PAL.slice(), fonts = [], fmt = {}, xf = [], sh = []; let S = null, gg = [], lvl = 0, akhir = null; const B8 = d.getUint16(4, true) === 0x600;
  for (let p = 0; p + 4 <= w.length;) {
    const op = d.getUint16(p, true), n = d.getUint16(p + 2, true), a = p + 4, u16 = o => d.getUint16(a + o, true), u32 = o => d.getUint32(a + o, true); p = a + n; if (p > w.length) break;
    if (op === 0x809) { if (lvl++ === 0 && fonts.length && u16(2) === 0x10) sh.push(S = { xf: {}, cols: [], rows: {}, dr: [], dw: 8.43, dh: 15 }); else if (lvl === 1) S = null; continue; } if (op === 0x0a) { if (--lvl === 0) S = null; continue; } if (op === 0 && n === 0) break;
    if (op !== 0x3c) akhir = null;
    if (!B8 && op !== 0x7d && op !== 0x208) { /* gaya hanya dibaca dari BIFF8 */ }
    if (op === 0x31 && B8) { const c = w[a + 14], uni = w[a + 15] & 1; let s = ''; for (let i = 0; i < c; i++) s += String.fromCharCode(uni ? u16(16 + i * 2) : w[a + 16 + i]); if (fonts.length === 4) fonts.push(null); fonts.push({ sz: u16(0) / 20, i: !!(u16(2) & 2), b: u16(6) >= 600, icv: u16(4), u: w[a + 10] > 0, nama: s }); }
    else if (op === 0x41e && B8) { const c = u16(2), uni = w[a + 4] & 1; let s = ''; for (let i = 0; i < c; i++) s += String.fromCharCode(uni ? u16(5 + i * 2) : w[a + 5 + i]); fmt[u16(0)] = s; }
    else if (op === 0x92) { for (let i = 0; i < u16(0); i++) pal[i] = [0, 1, 2].map(k => w[a + 2 + i * 4 + k].toString(16).padStart(2, '0')).join('').toUpperCase(); }
    else if (op === 0xe0 && B8) { const al = w[a + 6], b = u32(10), c = u32(14), f = u16(18); xf.push({ f: u16(0), n: u16(2), h: al & 7, wr: !!(al & 8), v: al >> 4 & 7, rot: w[a + 7], bd: [b & 15, b >> 4 & 15, b >> 8 & 15, b >> 12 & 15], bc: [b >> 16 & 127, b >>> 23 & 127, c & 127, c >> 7 & 127], fill: c >>> 26 ? (c >>> 26 === 1 ? f & 127 : f >> 7 & 127) : null }); }
    else if (op === 0xeb) { gg.push(w.slice(a, p)); akhir = gg; } else if (op === 0x3c && akhir) akhir.push(w.slice(a, p));
    else if (S) {
      if (op === 0x7d) S.cols.push({ a: u16(0), b: u16(2), w: u16(4) / 256, hid: u16(8) & 1, xf: u16(6) }); else if (op === 0x208) { const h = u16(6); S.rows[u16(0)] = { h: h & 0x8000 ? null : h / 20, hid: u32(12) & 0x20, ch: u32(12) & 0x40 }; } else if (op === 0x55) S.dw = u16(0) + .71; else if (op === 0x99) S.dw = u16(0) / 256; else if (op === 0x225) S.dh = u16(2) / 20;
      else if (op === 0x201 || op === 0x203 || op === 0x27e || op === 0xfd || op === 0x204 || op === 0x06 || op === 0x205 || op === 0xd6) S.xf[u16(0) + ',' + u16(2)] = u16(4); else if (op === 0xbe) for (let i = 0; 4 + i * 2 < n - 2; i++) S.xf[u16(0) + ',' + (u16(2) + i)] = u16(4 + i * 2); else if (op === 0xbd) for (let i = 0; 4 + i * 6 < n - 2; i++) S.xf[u16(0) + ',' + (u16(2) + i)] = u16(4 + i * 6);
      else if (op === 0xec) { S.dr.push(w.slice(a, p)); akhir = S.dr; } else if (op === 0xa1) S.land = !(u16(10) & 2);
    }
  }
  const satu = l => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of l) { r.set(x, o); o += x.length; } return r; }, bs = []; if (gg.length) { const G = satu(gg); wadah(G, 0, G.length, x => { if (x.t === 0xf007) bs.push(gambarDi(G, x.a + 36, x.b)); }); }
  const C = i => i === 64 || i === 65 || i == null || i === 0x7fff ? null : i < 8 ? PAL[i] : pal[i - 8] || null, GB = [null, 'thin', 'medium', 'dashed', 'dotted', 'thick', 'double', 'hair', 'mediumDashed', 'dashDot', 'mediumDashDot', 'dashDotDot', 'mediumDashDotDot', 'slantDashDot'];
  const styles = xf.map(x => { const f = fonts[x.f] || fonts[0] || { sz: 11, nama: 'Calibri' }; return { font: { sz: f.sz, b: f.b, i: f.i, u: f.u, nama: f.nama, cl: C(f.icv) }, fill: C(x.fill), bd: x.bd.map((b, i) => GB[b] && { s: GB[b], cl: C(x.bc[i]) || '000000' }), h: ['', 'left', 'center', 'right', 'fill', 'justify', 'centerContinuous', 'distributed'][x.h], v: ['top', 'center', 'bottom', 'justify', 'distributed'][x.v], wrap: x.wr, rot: x.rot, fmt: fmt[x.n] || x.n }; });
  if (!styles.length) styles.push({ font: { sz: 11, nama: 'Calibri' }, bd: [] });
  const sheets = []; wb.SheetNames.forEach((nama, si) => {
    const W = wb.Sheets[nama], s = sh[si] || { xf: {}, cols: [], rows: {}, dr: [], dw: 8.43, dh: 15 }; if (!W || W['!type'] === 'chart') return; const cells = [], ada = new Set();
    for (const k of Object.keys(W)) { if (k[0] === '!') continue; const { r, c } = window.XLSX.utils.decode_cell(k), x = W[k]; ada.add(r + ',' + c); cells.push({ r, c, s: s.xf[r + ',' + c] ?? 0, t: x.t === 'n' ? 'n' : x.t === 'b' ? 'b' : x.t === 'z' ? 'z' : 's', v: x.t === 'e' ? x.w || '#N/A' : x.v, f: x.f }); }
    for (const [k, v] of Object.entries(s.xf)) if (!ada.has(k)) { const [r, c] = k.split(',').map(Number); cells.push({ r, c, s: v, t: 'z' }); }
    const imgs = []; if (s.dr.length) { const G = satu(s.dr); let pib = 0; const dv = V(G); wadah(G, 0, G.length, x => { if (x.t === 0xf00b) pib = sifat(G, x)[0x104] || 0; if (x.t === 0xf010 && pib) { const g = i => dv.getUint16(x.a + 2 + i * 2, true); if (bs[pib - 1]) imgs.push({ blob: bs[pib - 1], c1: g(0), dx1: g(1) / 1024, r1: g(2), dy1: g(3) / 256, c2: g(4), dx2: g(5) / 1024, r2: g(6), dy2: g(7) / 256 }); pib = 0; } }); }
    sheets.push({ nama, cells, merges: (W['!merges'] || []).map(m => [m.s.r, m.s.c, m.e.r, m.e.c]), cols: s.cols, rows: s.rows, dw: s.dw, dh: s.dh, imgs, land: s.land, hid: wb.Workbook?.Sheets?.[si]?.Hidden });
  });
  return { sheets, styles };
}
