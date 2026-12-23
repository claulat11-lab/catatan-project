// Mesin format laporan: membaca .docx/.xlsx milik pengguna, menebak letak isian,
// lalu mengisi berkas aslinya langsung di XML supaya kop, logo, garis, dan rumus tetap utuh.
import { skrip, esc } from './core.js';

// ---------- daftar isian ----------
export const ISIAN = {
  'Data project': { 'p.nama': 'Nama project', 'p.lokasi': 'Lokasi', 'p.kantor': 'Kantor / pemberi tugas', 'p.berangkat': 'Tanggal berangkat', 'p.pulang': 'Tanggal pulang', 'p.durasi': 'Lama project', 'p.catatan': 'Keterangan project' },
  'Laporan ini': { 'p.tgl': 'Tanggal laporan', 'p.hari': 'Nama hari', 'p.periode': 'Periode laporan', 'p.harike': 'Hari ke-', 'p.pembuat': 'Nama pembuat laporan', 'p.jabatan': 'Jabatan pembuat', 'p.kegiatan': 'Isi catatan kegiatan', 'p.kendala': 'Kendala', 'p.rencana': 'Rencana berikutnya', 'p.selesai': 'Pekerjaan yang selesai', 'p.belum': 'Sisa pekerjaan', 'p.jfoto': 'Jumlah foto' },
  'Keuangan & evaluasi': { 'p.masuk': 'Total dana dari kantor', 'p.keluar': 'Total pengeluaran', 'p.sisa': 'Sisa dana', 'p.reim': 'Total reimburse', 'p.reimbelum': 'Reimburse belum diganti', 'p.plus': 'Kelebihan project', 'p.minus': 'Kelemahan project' },
  'Foto (berulang per foto)': { 'foto.img': 'Foto', 'foto.ket': 'Keterangan foto', 'foto.no': 'Nomor foto', 'foto.tgl': 'Tanggal foto', 'foto.jam': 'Jam foto' },
  'Pengeluaran (berulang per baris)': { 'uang.no': 'Nomor', 'uang.tgl': 'Tanggal', 'uang.ket': 'Uraian', 'uang.kat': 'Kategori', 'uang.bayar': 'Dibayar kantor atau reimburse', 'uang.masuk': 'Dana masuk', 'uang.keluar': 'Jumlah keluar', 'uang.saldo': 'Saldo berjalan' },
  'Catatan harian (berulang per catatan)': { 'log.no': 'Nomor', 'log.tgl': 'Tanggal', 'log.hari': 'Hari', 'log.isi': 'Kegiatan', 'log.kendala': 'Kendala', 'log.besok': 'Rencana berikutnya' },
  'Pekerjaan (berulang per pekerjaan)': { 'kerja.no': 'Nomor', 'kerja.nama': 'Nama pekerjaan', 'kerja.due': 'Deadline', 'kerja.status': 'Status', 'kerja.ket': 'Keterangan' }
};
export const NAMA = Object.assign({ kosong: 'Kosongkan' }, ...Object.values(ISIAN));
export const GRUP = { foto: 'Foto', uang: 'Pengeluaran', log: 'Catatan', kerja: 'Pekerjaan' };
export const label = f => f.startsWith('x:') ? 'Isian: ' + f.slice(2) : (GRUP[f.split('.')[0]] && !/^foto/.test(f) ? GRUP[f.split('.')[0]] + ': ' : '') + (NAMA[f] || f);
const TOK = { nama_project: 'p.nama', nama_proyek: 'p.nama', project: 'p.nama', proyek: 'p.nama', lokasi: 'p.lokasi', kantor: 'p.kantor', pemberi_tugas: 'p.kantor', berangkat: 'p.berangkat', pulang: 'p.pulang', durasi: 'p.durasi', tanggal: 'p.tgl', hari: 'p.hari', periode: 'p.periode', hari_ke: 'p.harike', pembuat: 'p.pembuat', jabatan: 'p.jabatan', kegiatan: 'p.kegiatan', kendala: 'p.kendala', rencana: 'p.rencana', kelebihan: 'p.plus', kelemahan: 'p.minus', dana: 'p.masuk', budget: 'p.masuk', pengeluaran: 'p.keluar', sisa: 'p.sisa', sisa_dana: 'p.sisa', reimburse: 'p.reim', reimburse_belum: 'p.reimbelum', dibayar: 'uang.bayar', sisa_pekerjaan: 'p.belum', jumlah_foto: 'p.jfoto', foto: 'foto.img', keterangan: 'foto.ket', keterangan_foto: 'foto.ket', no: 'foto.no', no_foto: 'foto.no', tanggal_foto: 'foto.tgl', jam_foto: 'foto.jam', jam: 'foto.jam', uraian: 'uang.ket', jumlah: 'uang.keluar', kategori: 'uang.kat' };
export const TOKEN = TOK;
export const tokF = s => { s = s.trim(); const k = s.toLowerCase().replace(/[\s-]+/g, '_'); return TOK[k] || (NAMA[k] ? k : 'x:' + s.replace(/_/g, ' ')); };
export const RT = /\{\{\s*([^{}]{1,60}?)\s*\}\}/g;
export const grup = f => { const g = f.split('.')[0]; return GRUP[g] ? g : null; };

// ---------- XML ----------
export const X = {
  w: 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  a: 'http://schemas.openxmlformats.org/drawingml/2006/main', pic: 'http://schemas.openxmlformats.org/drawingml/2006/picture',
  wp: 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing', xdr: 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing',
  rel: 'http://schemas.openxmlformats.org/package/2006/relationships', ct: 'http://schemas.openxmlformats.org/package/2006/content-types',
  s: 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
};
export const parse = t => { const d = new DOMParser().parseFromString(t, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw Error('Isi berkas format ini rusak dan tidak bisa dibaca.'); return d; };
export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
export const ser = d => HEAD + new XMLSerializer().serializeToString(d).replace(/^<\?xml[^>]*\?>\s*/, '');
export const q = (n, l) => Array.from(n.getElementsByTagNameNS('*', l));
export const kids = (n, l) => Array.from(n.children || n.childNodes).filter(e => e.nodeType === 1 && (!l || e.localName === l));
export const kid = (n, l) => kids(n, l)[0];
export const up = (n, l) => { while (n && n.localName !== l) n = n.parentNode; return n && n.nodeType === 1 ? n : null; };
export const wa = (e, l) => e && (e.getAttributeNS(X.w, l) || e.getAttribute('w:' + l));
export const rid = e => e && (e.getAttributeNS(X.r, 'id') || e.getAttribute('r:id'));
export const xe = s => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
export const frag = (doc, xml, ns = '') => doc.importNode(parse(`<x xmlns:w="${X.w}" xmlns:r="${X.r}" xmlns:a="${X.a}" xmlns:pic="${X.pic}" xmlns:wp="${X.wp}" xmlns:xdr="${X.xdr}" ${ns}>${xml}</x>`).documentElement.firstChild, true);
export const dirOf = p => p.slice(0, p.lastIndexOf('/') + 1);
export const relsOf = p => dirOf(p) + '_rels/' + p.slice(p.lastIndexOf('/') + 1) + '.rels';
export const resolve = (base, t) => { if (t[0] === '/') return t.slice(1); const a = dirOf(base).split('/').filter(Boolean); for (const s of t.split('/')) if (s === '..') a.pop(); else if (s !== '.') a.push(s); return a.join('/'); };

export class Paket {
  static async buka(buf) {
    await skrip('vendor/jszip.min.js');
    const o = new Paket(); o.docs = {}; o.n = 0;
    try { o.zip = await window.JSZip.loadAsync(buf); } catch { throw Error('Berkas ini rusak atau bukan dokumen Office yang utuh. Kalau dikunci sandi, buka dulu kuncinya.'); }
    o.ct = await o.doc('[Content_Types].xml'); if (!o.ct) throw Error('Berkas ini bukan dokumen Word, Excel, atau PowerPoint.');
    return o;
  }
  async doc(p) { if (this.docs[p]) return this.docs[p]; const f = this.zip.file(p); return f ? this.docs[p] = parse(await f.async('string')) : null; }
  async rels(p) { const k = relsOf(p); return await this.doc(k) || (this.docs[k] = parse(`<Relationships xmlns="${X.rel}"/>`)); }
  relMap(d) { return Object.fromEntries(kids(d.documentElement).map(e => [e.getAttribute('Id'), e])); }
  addRel(d, type, target) {
    const ada = new Set(kids(d.documentElement).map(e => e.getAttribute('Id'))); let i = 1; while (ada.has('rIdCp' + i)) i++;
    const e = d.createElementNS(X.rel, 'Relationship'); e.setAttribute('Id', 'rIdCp' + i); e.setAttribute('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + type); e.setAttribute('Target', target);
    d.documentElement.append(e); return 'rIdCp' + i;
  }
  tipe(ext, mime, part) {
    const r = this.ct.documentElement;
    if (part) { const e = this.ct.createElementNS(X.ct, 'Override'); e.setAttribute('PartName', '/' + part); e.setAttribute('ContentType', mime); r.append(e); }
    else if (!kids(r, 'Default').some(e => e.getAttribute('Extension').toLowerCase() === ext)) { const e = this.ct.createElementNS(X.ct, 'Default'); e.setAttribute('Extension', ext); e.setAttribute('ContentType', mime); r.insertBefore(e, r.firstChild); }
  }
  media(dir, blob) { this.tipe('jpg', 'image/jpeg'); const k = dir + 'media/cp_foto_' + (++this.n) + '.jpg'; this.zip.file(k, blob); return 'cp_foto_' + this.n + '.jpg'; }
  buang(p) { this.zip.remove(p); delete this.docs[p]; kids(this.ct.documentElement, 'Override').filter(e => e.getAttribute('PartName') === '/' + p).forEach(e => e.remove()); }
  async tutup(mime) { for (const [p, d] of Object.entries(this.docs)) if (d) this.zip.file(p, ser(d)); return this.zip.generateAsync({ type: 'blob', mimeType: mime, compression: 'DEFLATE' }); }
  async gambar(part, id) {
    const e = this.relMap(await this.rels(part))[id]; if (!e || e.getAttribute('TargetMode') === 'External') return null;
    const p = resolve(part, e.getAttribute('Target')), ext = p.split('.').pop().toLowerCase(), m = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' }[ext];
    const f = m && this.zip.file(p); return f ? URL.createObjectURL(new Blob([await f.async('arraybuffer')], { type: m })) : null;
  }
}
export const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
/** Jenis berkas format; kind bisa langsung diisi, sisanya diubah dulu. */
export const BISA = ['docx', 'xlsx', 'pptx'];

// ---------- WORD ----------
export const wText = p => { let s = ''; const j = n => { for (const e of kids(n)) { const l = e.localName; if (l === 't') s += e.textContent; else if (l === 'tab') s += '\t'; else if (l === 'br' || l === 'cr') s += '\n'; else if (l !== 'pPr' && l !== 'rPr' && l !== 'drawing' && l !== 'pict' && l !== 'AlternateContent' && l !== 'instrText' && l !== 'del') j(e); } }; j(p); return s; };
const punyaGbr = n => q(n, 'drawing').length + q(n, 'pict').length > 0;
class Word {
  constructor(z) { this.z = z; this.kind = 'docx'; this.id = 9000; }
  static async baca(buf) {
    const t = new Word(await Paket.buka(buf)); t.main = 'word/document.xml';
    if (!t.z.zip.file(t.main)) { const r = await t.z.doc('_rels/.rels'), e = r && q(r, 'Relationship').find(e => e.getAttribute('Type').endsWith('/officeDocument')); if (!e) throw Error('Ini bukan dokumen Word.'); t.main = resolve('', e.getAttribute('Target')); }
    t.parts = [t.main]; const doc = await t.z.doc(t.main); if (!doc) throw Error('Ini bukan dokumen Word.');
    const rm = t.z.relMap(await t.z.rels(t.main));
    for (const e of [...q(doc, 'headerReference'), ...q(doc, 'footerReference')]) { const x = rm[rid(e)]; if (!x) continue; const p = resolve(t.main, x.getAttribute('Target')); if (!t.parts.includes(p) && await t.z.doc(p)) t.parts.push(p); }
    t.p = {}; for (const p of t.parts) t.p[p] = q(await t.z.doc(p), 'p').filter(e => e.namespaceURI === X.w && !up(e, 'Fallback'));
    return t;
  }
  slot(a) { const i = a.lastIndexOf('#'); return this.p[a.slice(0, i)]?.[+a.slice(i + 1)]; }
  addr(p) { for (const k of this.parts) { const i = this.p[k].indexOf(p); if (i >= 0) return k + '#' + i; } }
  teks(a) { const p = this.slot(a); return p ? wText(p) : ''; }
  /** Bentuk umum untuk penebak: kisi sel + baris lepas. */
  bentuk() {
    const grids = [], lepas = [];
    for (const k of this.parts) {
      const doc = this.z.docs[k];
      for (const tb of q(doc, 'tbl').filter(e => !up(e, 'Fallback'))) {
        const g = []; const span = {};
        q(tb, 'tr').filter(r => up(r.parentNode, 'tbl') === tb).forEach((tr, r) => {
          let c = 0; for (const tc of q(tr, 'tc').filter(x => up(x, 'tr') === tr)) {
            const pr = kid(tc, 'tcPr'), cs = +(wa(pr && kid(pr, 'gridSpan'), 'val') || 1), vm = pr && kid(pr, 'vMerge');
            const ps = kids(tc, 'p'); if (ps.length) {
              if (vm && wa(vm, 'val') !== 'restart') { if (span[c]) span[c].rs++; }
              else { const isi = ps.find(p => wText(p).trim()) || ps[0], o = { a: this.addr(isi), t: ps.map(wText).join('\n').trim(), g: punyaGbr(tc), r, c, rs: 1, cs, n: ps.filter(p => wText(p).trim()).length }; g.push(o); span[c] = vm ? o : null; }
            }
            c += cs;
          }
        }); grids.push(g);
      }
      this.p[k].forEach((p, i) => { const tc = up(p, 'tc'); if (!tc || kids(tc, 'p').filter(x => wText(x).trim()).length > 1) lepas.push({ a: k + '#' + i, t: wText(p), g: punyaGbr(p), tc: !!tc }); });
    }
    return { grids, lepas };
  }
  tokens() { const r = []; for (const k of this.parts) this.p[k].forEach((p, i) => { for (const m of wText(p).matchAll(RT)) r.push({ a: k + '#' + i, f: tokF(m[1]), m: 'tok', k: m[0] }); }); return r; }
  async html(chip) {
    const url = async (part, n) => { let s = ''; for (const b of q(n, 'blip').filter(e => !up(e, 'Fallback'))) { const u = await this.z.gambar(part, b.getAttributeNS(X.r, 'embed')); if (u) s += `<img src="${u}" alt="">`; } return s; };
    const jln = async (part, n) => {
      let s = '';
      for (const e of kids(n)) {
        if (e.localName === 'p') { const i = this.p[part].indexOf(e), a = part + '#' + i, al = wa(kid(e, 'pPr') && kid(kid(e, 'pPr'), 'jc'), 'val'), b = q(e, 'b').length && !/^(0|false)$/.test(wa(q(e, 'b')[0], 'val') || ''); s += `<button type="button" class="slot${b ? ' tebal' : ''}${al === 'center' ? ' tengah' : ''}" data-act="slot" data-a="${esc(a)}">${await url(part, e)}<span>${esc(wText(e)) || '&nbsp;'}</span>${chip(a)}</button>`; }
        else if (e.localName === 'tbl') { s += '<table>'; for (const tr of q(e, 'tr').filter(r => up(r.parentNode, 'tbl') === e)) { s += '<tr>'; for (const tc of q(tr, 'tc').filter(x => up(x, 'tr') === tr)) { const pr = kid(tc, 'tcPr'), v = pr && kid(pr, 'vMerge'); s += `<td colspan="${+(wa(pr && kid(pr, 'gridSpan'), 'val') || 1)}"${v && wa(v, 'val') !== 'restart' ? ' class="lanjut"' : ''}>${await jln(part, tc)}</td>`; } s += '</tr>'; } s += '</table>'; }
        else if (e.localName === 'sdt') { const c = kid(e, 'sdtContent'); if (c) s += await jln(part, c); }
      } return s;
    };
    let s = ''; const urut = [...this.parts.filter(p => /header/.test(p)), this.main, ...this.parts.filter(p => p !== this.main && !/header/.test(p))];
    for (const p of urut) { const d = this.z.docs[p].documentElement; s += (p === this.main ? '' : `<p class="bagian">${/header/.test(p) ? 'Kepala halaman' : 'Kaki halaman'}</p>`) + await jln(p, p === this.main ? kid(d, 'body') : d); }
    return `<div class="kertas word">${s}</div>`;
  }

  // -- mengisi --
  run(doc, teks, rPr) {
    const r = doc.createElementNS(X.w, 'w:r'); if (rPr) r.append(rPr.cloneNode(true));
    String(teks).split('\n').forEach((l, i) => { if (i) r.append(doc.createElementNS(X.w, 'w:br')); const t = doc.createElementNS(X.w, 'w:t'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = l.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); r.append(t); }); return r;
  }
  rPr(p, akhir) { const rs = q(p, 'r').filter(r => kid(r, 't') && wText(r).trim()); const r = akhir ? rs[rs.length - 1] : rs[0]; if (r) return kid(r, 'rPr'); const m = kid(p, 'pPr') && kid(kid(p, 'pPr'), 'rPr'); if (!m) return kid(q(p, 'r')[0] || p, 'rPr'); const c = p.ownerDocument.createElementNS(X.w, 'w:rPr'); kids(m).filter(e => !/^(ins|del|moveFrom|moveTo)$/.test(e.localName)).forEach(e => c.append(e.cloneNode(true))); return c; }
  bersih(p, gbr) { kids(p).forEach(e => { if (e.localName !== 'pPr' && (gbr || !punyaGbr(e))) e.remove(); }); }
  set(p, v, m, opt) {
    const doc = p.ownerDocument, teks = v?.text ?? '';
    if (m === 'tok') return this.token(p, opt.k, v);
    if (v?.img || opt.foto) {
      const box = this.kotak(p), tc = up(p, 'tc');
      if (m === 'cell' && tc) kids(tc, 'p').forEach(x => { if (x !== p) x.remove(); });
      if (m !== 'after') this.bersih(p, true); else q(p, 'drawing').forEach(d => up(d, 'r')?.remove());
      const pp = kid(p, 'pPr'), sp = pp && kid(pp, 'spacing'); if (sp && wa(sp, 'lineRule') === 'exact') sp.remove();
      if (v?.img) p.append(this.pic(p, v.img, box)); return;
    }
    if (m === 'after') {
      let ketemu = false, fmt = null; const lama = this.rPr(p, true);
      for (const r of q(p, 'r')) {
        if (ketemu) { if (!punyaGbr(r)) { if (!fmt && wText(r).trim()) fmt = kid(r, 'rPr'); r.remove(); } continue; }
        for (const t of kids(r)) { if (ketemu) { if (!punyaGbr(t)) t.remove(); } else if (t.localName === 't' && t.textContent.includes(':')) { t.textContent = t.textContent.slice(0, t.textContent.indexOf(':') + 1); ketemu = true; } }
      }
      p.append(this.run(doc, (ketemu ? ' ' : ': ') + teks, fmt || lama)); return;
    }
    const tc = up(p, 'tc'); if (m === 'cell' && tc) kids(tc, 'p').forEach(x => { if (x !== p) x.remove(); });
    const f = this.rPr(p); this.bersih(p, m === 'cell' && opt.grup); if (teks) p.append(this.run(doc, teks, f));
  }
  token(p, k, v) {
    const ts = q(p, 't').filter(t => up(t, 'p') === p), all = ts.map(t => t.textContent).join(''), i = all.indexOf(k); if (i < 0) return;
    let pos = 0, awal = null; const j = i + k.length;
    for (const t of ts) { const s = pos, e = pos + t.textContent.length, x = t.textContent; pos = e; if (e <= i || s >= j) continue; const pre = x.slice(0, Math.max(0, i - s)), suf = x.slice(Math.min(x.length, j - s)); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); if (!awal) { awal = t; t.textContent = pre + (v?.img ? '' : '\u0001') + suf; } else t.textContent = suf; }
    const r = up(awal, 'r');
    if (v?.img) { r.parentNode.insertBefore(this.pic(p, v.img, this.kotak(p)), r.nextSibling); return; }
    const [pre, suf] = awal.textContent.split('\u0001'), n = this.run(p.ownerDocument, v?.text ?? ''), anchor = awal.nextSibling;
    awal.textContent = pre; kids(n).forEach(e => r.insertBefore(e, anchor));
    if (suf) { const t = p.ownerDocument.createElementNS(X.w, 'w:t'); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = suf; r.insertBefore(t, anchor); }
  }
  kotak(p) {
    const tc = up(p, 'tc'), wadah = tc || p, lama = q(wadah, 'extent')[0];
    const sec = q(this.z.docs[this.main], 'sectPr').pop(), sz = sec && kid(sec, 'pgSz'), mg = sec && kid(sec, 'pgMar'); let w = (+(wa(sz, 'w') || 11906)) - (+(wa(mg, 'left') || 1440)) - (+(wa(mg, 'right') || 1440)), h = 5100;
    if (tc) {
      const tr = up(tc, 'tr'), tb = up(tr, 'tbl'), pr = kid(tc, 'tcPr'), tw = pr && kid(pr, 'tcW'), grid = kid(tb, 'tblGrid') ? kids(kid(tb, 'tblGrid')).map(e => +wa(e, 'w') || 0) : [];
      let c = 0; for (const x of q(tr, 'tc').filter(x => up(x, 'tr') === tr)) { if (x === tc) break; c += +(wa(kid(x, 'tcPr') && kid(kid(x, 'tcPr'), 'gridSpan'), 'val') || 1); }
      const sp = +(wa(pr && kid(pr, 'gridSpan'), 'val') || 1), gw = grid.slice(c, c + sp).reduce((a, b) => a + b, 0);
      const cw = tw && wa(tw, 'type') === 'dxa' && +wa(tw, 'w') || gw; if (cw > 400) w = Math.min(w, cw - 230);
      const th = kid(tr, 'trPr') && kid(kid(tr, 'trPr'), 'trHeight'), hv = +wa(th, 'val') || 0; if (hv > 1300 || wa(th, 'hRule') === 'exact') h = Math.max(hv - 160, 300);
    }
    if (lama) { const cx = +lama.getAttribute('cx') / 635, cy = +lama.getAttribute('cy') / 635; if (cx > 600 && cy > 400) return { w: Math.min(cx, w), h: cy }; }
    return { w, h };
  }
  pic(p, img, box) {
    const doc = p.ownerDocument, part = this.parts.find(k => this.z.docs[k] === doc), k = Math.min(box.w / img.w, box.h / img.h), cx = Math.round(img.w * k * 635), cy = Math.round(img.h * k * 635), id = ++this.id;
    const nama = this.z.media(dirOf(part), img.blob), r = this.z.addRel(this.relD[part], 'image', 'media/' + nama);
    return frag(doc, `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Foto ${id}" descr="${xe(img.alt || '')}"/><a:graphic><a:graphicData uri="${X.pic}"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${nama}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${r}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`);
  }
  async isi(map, data) {
    this.relD = {}; for (const p of this.parts) this.relD[p] = await this.z.rels(p);
    const s = map.map(m => ({ ...m, p: this.slot(m.a) })).filter(m => m.p), info = {};
    for (const part of this.parts) for (const g of Object.keys(GRUP)) { const l = s.filter(m => grup(m.f) === g && m.a.startsWith(part + '#')); if (l.length) this.ulang(l, data[g] || [], g, info, s); }
    for (const m of s) if (!grup(m.f) && !m.lewati) this.set(m.p, data.nilai(m.f), m.m, { k: m.k });
    return { blob: await this.z.tutup(MIME.docx), info };
  }
  ulang(l, rows, g, info, S) {
    // satuan yang diulang: baris tabel, atau kumpulan paragraf/tabel yang berurutan
    const naik = n => { const r = []; while (n && n.nodeType === 1) { r.unshift(n); n = n.parentNode; } return r; };
    let jl = l.map(m => naik(m.p)), i = 0; while (jl.every(x => x[i] && x[i] === jl[0][i])) i++;
    let lca = jl[0][i - 1]; const tr = up(lca, 'tr'); let par, a, b;
    if (tr) { par = tr.parentNode; a = b = tr; }
    else if (l.length === 1 || lca.localName === 'p') { const e = lca.localName === 'p' ? lca : l[0].p; par = e.parentNode; a = b = e; }
    else { par = lca; const an = l.map(m => { let n = m.p; while (n.parentNode !== lca) n = n.parentNode; return n; }), ks = kids(par), ix = an.map(n => ks.indexOf(n)); a = ks[Math.min(...ix)]; b = ks[Math.max(...ix)]; }
    const ks = kids(par), ia = ks.indexOf(a), h = ks.indexOf(b) - ia + 1, unit = ks.slice(ia, ia + h);
    const sel = e => e.localName === 'tr' ? q(e, 'tc').filter(x => up(x, 'tr') === e) : null;
    const rel = l.map(m => { const e = unit.findIndex(u => u === m.p || u.contains(m.p)), c = sel(unit[e]), ci = c ? c.findIndex(x => x.contains(m.p)) : -1, w = ci >= 0 ? c[ci] : unit[e]; return { ...m, e, ci, pi: w.localName === 'p' ? 0 : q(w, 'p').indexOf(m.p) }; });
    const cari = (els, r) => { const e = els[r.e], w = r.ci >= 0 ? sel(e)?.[r.ci] : e; if (!w) return null; if (w.localName === 'p') return w; const ps = q(w, 'p'); return ps[r.pi] || ps[0]; };
    const norm = t => t.replace(/[\d.…_\s]+/g, '').toLowerCase(), asli = unit.map(u => u.cloneNode(true));
    const petaSel = new Set(rel.map(r => r.e + '/' + r.ci));
    const mirip = els => els.length === h && els.every((e, k) => {
      if (e.localName !== unit[k].localName) return false; const A = sel(unit[k]), B = sel(e);
      if (!A) return norm(wText(e)) === norm(wText(unit[k])) || (petaSel.has(k + '/-1') && (punyaGbr(e) === punyaGbr(unit[k])) && punyaGbr(e));
      if (A.length !== B.length) return false;
      return A.every((x, c) => { const tx = q(x, 'p').map(wText).join(' '), ty = q(B[c], 'p').map(wText).join(' '); if (/^\s*(sub ?)?(total|jumlah)\b|mengetahui|menyetujui/i.test(ty)) return false; if (!petaSel.has(k + '/' + c)) return norm(tx) === norm(ty) || !ty.trim(); const no = rel.some(r => r.e === k && r.ci === c && r.f.endsWith('.no')); return !no || !norm(ty); });
    });
    const units = [unit]; for (let k = ia + h; h && k + h <= ks.length && mirip(ks.slice(k, k + h)); k += h) units.push(ks.slice(k, k + h));
    const per = Math.max(1, ...Object.values(rel.reduce((o, r) => (o[r.f] = (o[r.f] || 0) + 1, o), {}))), butuh = Math.max(1, Math.ceil(rows.length / per));
    const bekas = units.map(u => rel.some(r => { const p = cari(u, r); if (!p) return false; const t = wText(p).trim(); return punyaGbr(up(p, 'tc') || p) || (r.f.endsWith('.no') ? false : r.m === 'after' ? /:.*[^\s.…_]/.test(t) : r.m !== 'tok' && !!norm(t) && !/^(foto|gambar|keterangan|dokumentasi)$/.test(norm(t))); }));
    for (const m of S) if (!grup(m.f) && units.slice(1).some(u => u.some(e => e.contains(m.p)))) m.lewati = 1;
    let last = units[units.length - 1][h - 1];
    while (units.length < butuh) { const c = asli.map(e => { const n = e.cloneNode(true); [n, ...q(n, '*')].forEach(x => { [...(x.attributes || [])].filter(z => /paraId|textId/.test(z.name)).forEach(z => x.removeAttributeNode(z)); }); [...q(n, 'bookmarkStart'), ...q(n, 'bookmarkEnd')].forEach(x => x.remove()); q(n, 'docPr').forEach(x => x.setAttribute('id', ++this.id)); return n; }); c.forEach(e => { par.insertBefore(e, last.nextSibling); last = e; }); const hafal = new Set(rel.map(r => cari(c, r))); c.forEach(e => [...(e.localName === 'p' ? [e] : q(e, 'p'))].forEach(p => { const t = !hafal.has(p) && naikNo(wText(p), units.length); if (t) q(p, 't').forEach((x, i) => x.textContent = i ? '' : t); })); units.push(c); }
    units.forEach((u, n) => {
      if (n >= butuh && !bekas[n]) return; const ke = {};
      const tuju = rel.map(r => ({ r, p: cari(u, r) }));
      for (const { r, p } of tuju) { const k = ke[r.f] = (ke[r.f] ?? -1) + 1, d = rows[n * per + k]; if (p) this.set(p, d ? d[r.f] : null, r.m, { k: r.k, foto: r.f === 'foto.img', grup: 1 }); }
    });
    info[g] = rows.length;
  }
}

// ---------- EXCEL ----------
const colN = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
export const colS = n => { let s = ''; while (n) { n--; s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26); } return s; };
const ref = s => { const m = /^\$?([A-Z]+)\$?(\d+)$/.exec(s); return m && { c: colN(m[1]), r: +m[2] }; };
const rng = s => { const [a, b = a] = s.split(':'); const x = ref(a), y = ref(b); return x && y ? { r1: x.r, c1: x.c, r2: y.r, c2: y.c } : null; };
const rs = o => colS(o.c1) + o.r1 + (o.r1 === o.r2 && o.c1 === o.c2 ? '' : ':' + colS(o.c2) + o.r2);
/** Jalankan fn pada tiap rujukan sel di rumus, melewati teks dalam tanda kutip. */
const rumus = (f, fn) => f.replace(/"(?:[^"]|"")*"|((?:'(?:[^']|'')+'|[A-Za-z_\u00C0-\u024F][\w.\u00C0-\u024F]*)!)?(\$?[A-Z]{1,3}\$?\d+)(:\$?[A-Z]{1,3}\$?\d+)?/g, (m, sh, a, b, i, all) => {
  if (m[0] === '"' || !a) return m; const pre = all[i - 1] || '', post = all[i + m.length] || '';
  if (/[\w.$!\]]/.test(pre) || /[\w.(!]/.test(post)) return m; return (sh || '') + fn(sh ? sh.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : null, a, b ? b.slice(1) : null);
});
const potong = s => /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(s);
const geser = (s, dr, dc) => { const [, a, c, b, r] = potong(s); return a + (a ? c : colS(Math.max(1, colN(c) + dc))) + b + (b ? r : Math.max(1, +r + dr)); };
const BUILTIN_TGL = new Set([14, 15, 16, 17, 22, 27, 30, 36, 45, 46, 47, 50, 57]);

class Excel {
  constructor(z) { this.z = z; this.kind = 'xlsx'; }
  static async baca(buf) {
    const t = new Excel(await Paket.buka(buf)), z = t.z, r = await z.doc('_rels/.rels'), e0 = r && q(r, 'Relationship').find(e => e.getAttribute('Type').endsWith('/officeDocument'));
    t.wb = e0 ? resolve('', e0.getAttribute('Target')) : 'xl/workbook.xml'; const wb = await z.doc(t.wb); if (!wb || !q(wb, 'sheets').length) throw Error('Ini bukan berkas Excel.');
    t.wrel = await z.rels(t.wb); const rm = z.relMap(t.wrel), cariP = ty => { const e = Object.values(rm).find(e => e.getAttribute('Type').endsWith('/' + ty)); return e && resolve(t.wb, e.getAttribute('Target')); };
    const ss = cariP('sharedStrings') && await z.doc(cariP('sharedStrings')); t.ss = ss ? kids(ss.documentElement, 'si').map(si => q(si, 't').filter(x => !up(x, 'rPh')).map(x => x.textContent).join('')) : [];
    const sty = cariP('styles') && await z.doc(cariP('styles')); t.sty = sty; t.nf = {}; t.xf = [];
    if (sty) { q(sty, 'numFmt').forEach(e => t.nf[e.getAttribute('numFmtId')] = e.getAttribute('formatCode')); const cx = q(sty, 'cellXfs')[0]; t.xf = cx ? kids(cx, 'xf').map(e => ({ n: +e.getAttribute('numFmtId') || 0, b: +e.getAttribute('borderId') || 0 })) : []; const f = q(q(sty, 'cellXfs')[0] || sty, 'xf'); t.wrap = f.map(e => q(e, 'alignment')[0]?.getAttribute('wrapText') === '1'); }
    t.sh = [];
    for (const e of q(q(wb, 'sheets')[0], 'sheet')) {
      const x = rm[rid(e)]; if (!x || !x.getAttribute('Type').endsWith('/worksheet')) continue; const path = resolve(t.wb, x.getAttribute('Target')), doc = await z.doc(path); if (!doc) continue;
      const s = { nama: e.getAttribute('name'), path, doc, sd: q(doc, 'sheetData')[0], hid: e.getAttribute('state') && e.getAttribute('state') !== 'visible' };
      let rn = 0; s.row = new Map(); for (const ro of kids(s.sd, 'row')) { rn = +ro.getAttribute('r') || rn + 1; ro.setAttribute('r', rn); let cn = 0; for (const c of kids(ro, 'c')) { const f = c.getAttribute('r'); cn = f ? ref(f).c : cn + 1; c.setAttribute('r', colS(cn) + rn); } s.row.set(rn, ro); }
      s.mg = q(doc, 'mergeCell').map(m => rng(m.getAttribute('ref'))).filter(Boolean);
      s.rel = await z.rels(path); const dr = kid(doc.documentElement, 'drawing'), dx = dr && z.relMap(s.rel)[rid(dr)]; if (dx) { s.dp = resolve(path, dx.getAttribute('Target')); s.dd = await z.doc(s.dp); s.dr = await z.rels(s.dp); }
      const fp = kid(doc.documentElement, 'sheetFormatPr'); s.dh = +(fp?.getAttribute('defaultRowHeight') || 15); s.dw = +(fp?.getAttribute('defaultColWidth') || 9.14);
      s.cols = q(doc, 'col').map(c => ({ a: +c.getAttribute('min'), b: +c.getAttribute('max'), w: c.getAttribute('hidden') === '1' ? 0 : +(c.getAttribute('width') || s.dw) }));
      t.sh.push(s);
    }
    if (!t.sh.length) throw Error('Berkas Excel ini tidak punya lembar kerja.');
    return t;
  }
  sel(s, r, c, buat) {
    let ro = s.row.get(r); const ns = s.sd.namespaceURI;
    if (!ro) { if (!buat) return null; ro = s.doc.createElementNS(ns, 'row'); ro.setAttribute('r', r); s.sd.insertBefore(ro, kids(s.sd, 'row').find(x => +x.getAttribute('r') > r) || null); s.row.set(r, ro); }
    const cs = kids(ro, 'c'); let e = cs.find(x => ref(x.getAttribute('r')).c === c);
    if (!e && buat) { e = s.doc.createElementNS(ns, 'c'); e.setAttribute('r', colS(c) + r); ro.insertBefore(e, cs.find(x => ref(x.getAttribute('r')).c > c) || null); } return e || null;
  }
  isTgl(e) { const n = this.xf[+(e?.getAttribute('s') || 0)]?.n || 0, f = this.nf[n]; return BUILTIN_TGL.has(n) || !!f && /[dmy]/i.test(f.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')) && !/[#0]/.test(f.replace(/"[^"]*"|\[[^\]]*\]/g, '')); }
  txt(e) {
    if (!e) return ''; const t = e.getAttribute('t'), v = kid(e, 'v')?.textContent ?? '';
    if (t === 's') return this.ss[+v] ?? ''; if (t === 'inlineStr') return q(e, 't').map(x => x.textContent).join(''); if (t === 'str' || t === 'e') return v; if (t === 'b') return v === '1' ? 'TRUE' : 'FALSE';
    if (v === '') return ''; if (this.isTgl(e)) { const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; }
    return Number.isInteger(+v) && Math.abs(+v) >= 1e4 ? (+v).toLocaleString('id-ID') : v;
  }
  pecah(a) { const i = a.indexOf('!'), x = ref(a.slice(i + 1)); return { s: this.sh[+a.slice(0, i)], si: +a.slice(0, i), ...x }; }
  teks(a) { const o = this.pecah(a); return o.s ? this.txt(this.sel(o.s, o.r, o.c)) : ''; }
  luas(s) { let r = 1, c = 1; for (const [n, ro] of s.row) for (const e of kids(ro, 'c')) if (this.txt(e) || kid(e, 'f') || this.xf[+e.getAttribute('s') || 0]?.b) { r = Math.max(r, n); c = Math.max(c, ref(e.getAttribute('r')).c); } s.mg.forEach(m => { if (m.r2 < 1000 && m.c2 < 60) { r = Math.max(r, m.r2); c = Math.max(c, m.c2); } }); this.jangkar(s).forEach(a => { r = Math.max(r, a.r); c = Math.max(c, a.c); }); return { r: Math.min(r, 400), c: Math.min(c, 40) }; }
  jangkar(s) { return s.dd ? kids(s.dd.documentElement).filter(e => /Anchor$/.test(e.localName) && kid(e, 'from')).map(e => { const f = kid(e, 'from'); return { e, r: +kid(f, 'row').textContent + 1, c: +kid(f, 'col').textContent + 1, pic: q(e, 'blip')[0] }; }) : []; }
  merge(s, r, c) { return s.mg.find(m => r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2); }
  bentuk() {
    return { lepas: [], grids: this.sh.map((s, si) => {
      const g = [], L = this.luas(s), J = this.jangkar(s).filter(a => a.pic);
      for (let r = 1; r <= L.r; r++) for (let c = 1; c <= L.c; c++) { const m = this.merge(s, r, c); if (m && (m.r1 !== r || m.c1 !== c)) continue; const e = this.sel(s, r, c), rs = m ? m.r2 - m.r1 + 1 : 1, cs = m ? m.c2 - m.c1 + 1 : 1; g.push({ a: si + '!' + colS(c) + r, t: this.txt(e).trim(), f: !!(e && kid(e, 'f')), g: J.some(j => j.r >= r && j.r < r + rs && j.c >= c && j.c < c + cs), b: !!this.xf[+(e?.getAttribute('s') || 0)]?.b, r: r - 1, c: c - 1, rs, cs, x: 1 }); }
      return g;
    }) };
  }
  tokens() { const r = []; this.sh.forEach((s, si) => { for (const [, ro] of s.row) for (const e of kids(ro, 'c')) for (const m of this.txt(e).matchAll(RT)) r.push({ a: si + '!' + e.getAttribute('r'), f: tokF(m[1]), m: 'tok', k: m[0] }); }); return r; }
  lebar(s, c) { const k = s.cols.find(x => c >= x.a && c <= x.b); return Math.trunc((k ? k.w : s.dw) * 7 + 5) * (k && !k.w ? 0 : 1); }
  tinggi(s, r) { const e = s.row.get(r); return e?.getAttribute('hidden') === '1' ? 0 : +(e?.getAttribute('ht') || s.dh); }
  /** Warna, tebal, rata, dan garis sel sebagai CSS, untuk melihat hasil jadi. */
  gaya(e) {
    this.gy ||= {}; const i = +(e?.getAttribute('s') || 0); if (this.gy[i]) return this.gy[i]; const S = this.sty, x = S && kids(q(S, 'cellXfs')[0] || S, 'xf')[i], ke = (n, a) => kids(q(S, n)[0] || S)[+x.getAttribute(a) || 0], hx = c => /^[0-9A-F]{8}$/i.test(c?.getAttribute('rgb') || '') ? c.getAttribute('rgb').slice(2) : '', terang = c => parseInt(c.slice(0, 2), 16) * .3 + parseInt(c.slice(2, 4), 16) * .59 + parseInt(c.slice(4), 16) * .11 > 190; if (!x) return this.gy[i] = { td: '', b: '' };
    const f = ke('fonts', 'fontId'), l = ke('fills', 'fillId'), bd = ke('borders', 'borderId'), al = kid(x, 'alignment'), pt = l && kid(l, 'patternFill'), isi = pt?.getAttribute('patternType') === 'solid' ? hx(kid(pt, 'fgColor')) : '', cl = f && hx(kid(f, 'color')), sz = +(f && kid(f, 'sz')?.getAttribute('val') || 11), h = { left: 'left', center: 'center', right: 'right', centerContinuous: 'center' }[al?.getAttribute('horizontal')];
    return this.gy[i] = { h, lipat: al?.getAttribute('wrapText') === '1', cl: cl && (isi || !terang(cl)) ? cl : '', gelap: !!isi && !terang(isi), bawah: ['left', 'right', 'top', 'bottom'].map(k => bd && kid(bd, k)?.getAttribute('style') ? 1 : 0).join('') === '0001', td: (isi ? `background:#${isi};` : '') + ['left', 'right', 'top', 'bottom'].map(k => { const g = bd && kid(bd, k), st = g?.getAttribute('style'); return st ? `border-${k}:${/medium|thick|double/.test(st) ? 2 : 1}px solid #${hx(kid(g, 'color')) || '4d5a74'};` : ''; }).join(''), b: (f && kid(f, 'b') && kid(f, 'b').getAttribute('val') !== '0' ? 'font-weight:700;' : '') + (cl && (isi || !terang(cl)) ? `color:#${cl};` : '') + (sz !== 11 ? `font-size:${Math.round(sz * 1.27)}px;` : '') };
  }
  /** Isi sel seperti yang tampil di Excel: rupiah, persen, dan tanggal. */
  tampak(e) {
    const t = this.txt(e), v = kid(e || this.sty, 'v')?.textContent, f = this.nf[this.xf[+(e?.getAttribute('s') || 0)]?.n] || { 9: '0%', 10: '0.00%', 3: '#,##0', 4: '#,##0.00' }[this.xf[+(e?.getAttribute('s') || 0)]?.n]; if (!e || !f || !v || e.getAttribute('t') || !isFinite(v)) return t;
    if (this.isTgl(e)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v * 1440) * 6e4), z = n => String(n).padStart(2, '0'); return (/mmm/i.test(f) ? `${d.getUTCDate()} ${d.toLocaleString('id-ID', { month: /mmmm/i.test(f) ? 'long' : 'short', timeZone: 'UTC' })} ${d.getUTCFullYear()}` : t) + (/h/i.test(f) ? ` ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}` : ''); }
    const p = f.split(';')[0].replace(/\[\$([^\]-]*)[^\]]*\]/g, '"$1"'); if (/E[+-]|\?/.test(p)) return t; const ds = (/\.(0+)/.exec(p) || ['', ''])[1].length, n = Math.abs(/%/.test(p) ? v * 100 : +v).toLocaleString('id-ID', { minimumFractionDigits: ds, maximumFractionDigits: ds, useGrouping: /#,##/.test(p) || /%/.test(p) }); return (v < 0 ? '-' : '') + p.replace(/\[[^\]]*\]|\\|_.|\*./g, '').replace(/"([^"]*)"|[#0][#0.,]*/g, (m, k) => k ?? n);
  }
  /** Isi grafik di lembar: {nm, v, batang}. batang = satu seri batang, bentuk yang bisa digambar ulang. */
  async dataGrafik(s, a) { const c = q(a.e, 'chart')[0], r = c && this.z.relMap(await this.z.rels(s.dp))[rid(c)], d = r && await this.z.doc(resolve(s.dp, r.getAttribute('Target'))), ser = d && q(d, 'ser')[0], ps = n => ser && kid(ser, n) ? q(kid(ser, n), 'pt').map(x => kid(x, 'v')?.textContent || '') : [], nm = ps('cat'), v = ps('val').map(Number); return { nm, v, batang: !!nm.length && q(d, 'barChart').length === 1 && q(d, 'ser').length === 1 }; }
  async grafik(s, a) { const { nm, v } = await this.dataGrafik(s, a), mx = Math.max(1, ...v); return nm.length ? `<div class="grf">${nm.map((n, i) => `<span>${esc(n)}</span><i><u style="width:${v[i] / mx * 100}%"></u></i><b>${(v[i] || 0).toLocaleString('id-ID')}</b>`).join('')}</div>` : '<div class="grf"><span>Grafik</span></div>'; }
  async html(chip, jadi) {
    let out = '';
    for (const [si, s] of this.sh.entries()) {
      if (s.hid) continue; const L = this.luas(s), J = this.jangkar(s).filter(a => a.pic), gb = {}; if (jadi) for (const j of this.jangkar(s).filter(a => !a.pic && q(a.e, 'chart').length)) { const m = this.merge(s, j.r, j.c); if (m) gb[m.r1 + ',' + m.c1] = await this.grafik(s, j); } for (const j of J) { const u = await this.z.gambar(s.dp, j.pic.getAttributeNS(X.r, 'embed')); if (u) { const m = this.merge(s, j.r, j.c), k = m ? m.r1 + ',' + m.c1 : j.r + ',' + j.c; gb[k] = (gb[k] || '') + `<img src="${u}" alt="">`; } }
      out += (this.sh.length > 1 ? `<p class="bagian">Lembar ${esc(s.nama)}</p>` : '') + `<table class="xl${jadi && q(s.doc, 'sheetView')[0]?.getAttribute('showGridLines') === '0' ? ' polos' : ''}"><colgroup>`; for (let c = 1; c <= L.c; c++) out += `<col style="width:${Math.max(28, Math.min(320, this.lebar(s, c)))}px">`; out += '</colgroup>';
      for (let r = 1; r <= L.r; r++) { out += '<tr>'; for (let c = 1; c <= L.c; c++) { const m = this.merge(s, r, c); if (m && (m.r1 !== r || m.c1 !== c)) continue; const e = this.sel(s, r, c), a = si + '!' + colS(c) + r, t = jadi ? this.tampak(e) : this.txt(e), g = jadi ? this.gaya(e) : null, rt = g && (g.h || (e && !e.getAttribute('t') && t && !this.isTgl(e) ? 'right' : '')); const luber = g && t && !m && !g.lipat && rt !== 'right' && rt !== 'center' && (c === L.c || !this.txt(this.sel(s, r, c + 1))); out += `<td${g?.td ? ` style="${g.td}"` : ''}${luber ? ' class="luber"' : ''}${m ? ` colspan="${Math.min(m.c2, L.c) - m.c1 + 1}" rowspan="${m.r2 - m.r1 + 1}"` : ''}${!jadi && this.xf[+(e?.getAttribute('s') || 0)]?.b ? ' class="b"' : ''}><button type="button" class="slot" data-act="slot" data-a="${a}" aria-label="Sel ${colS(c) + r}"${g && (g.b || rt) ? ` style="${g.b}${rt ? `text-align:${rt}` : ''}"` : ''}>${gb[r + ',' + c] || ''}<span>${esc(t) || (e && kid(e, 'f') ? '<i>rumus</i>' : '&nbsp;')}</span>${chip(a)}</button></td>`; } out += '</tr>'; }
      out += '</table>';
    }
    return `<div class="kertas">${out}</div>`;
  }

  /** Sel berformat umum atau teks mendapat format ribuan supaya nilainya tetap angka dan bisa dijumlah. */
  ribuan(e) {
    const i = +(e.getAttribute('s') || 0), cx = this.sty && q(this.sty, 'cellXfs')[0], x = cx && kids(cx, 'xf')[i]; if (!x) return false; this.rb ||= {};
    if (this.rb[i] == null) { const n = x.cloneNode(true); n.setAttribute('numFmtId', '3'); n.setAttribute('applyNumberFormat', '1'); n.removeAttribute('quotePrefix'); cx.append(n); const N = kids(cx, 'xf').length; cx.setAttribute('count', N); this.rb[i] = N - 1; this.xf.push({ n: 3, b: this.xf[i].b }); this.wrap.push(this.wrap[i]); }
    e.setAttribute('s', this.rb[i]); return true;
  }
  // -- mengisi --
  tulis(s, r, c, v, m, k) {
    const e = this.sel(s, r, c, true), ns = s.sd.namespaceURI; let t = v?.text ?? '';
    if (m === 'after') { const o = this.txt(e), i = o.indexOf(':'); t = (i < 0 ? o + ': ' : o.slice(0, i + 1) + ' ') + t; }
    if (m === 'tok') { const o = this.txt(e); if (o.trim() !== k) { t = o.replace(k, () => t); v = null; } }
    let nf = this.xf[+(e.getAttribute('s') || 0)]?.n || 0; if (m !== 'after' && v?.num != null && !v.polos && (nf === 0 || nf === 49) && this.ribuan(e)) nf = 3; kids(e).forEach(x => x.remove()); e.removeAttribute('t'); e.removeAttribute('cm'); e.removeAttribute('vm');
    if (m !== 'after' && v) {
      const num = v.date && this.isTgl(e) ? Math.round((Date.UTC(+v.date.slice(0, 4), +v.date.slice(5, 7) - 1, +v.date.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 864e5) : v.num != null && (v.polos || (nf !== 0 && nf !== 49 && !this.isTgl(e))) ? v.num : null;
      if (num != null) { const x = s.doc.createElementNS(ns, 'v'); x.textContent = num; e.append(x); return; }
    }
    if (t === '') return;
    e.setAttribute('t', 'inlineStr'); const is = s.doc.createElementNS(ns, 'is'), tt = s.doc.createElementNS(ns, 't'); tt.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); tt.textContent = String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); is.append(tt); e.append(is);
    // teks panjang: tinggi baris mengikuti isi supaya tidak terpotong
    const g = this.merge(s, r, c); let w = 0; for (let i = c; i <= (g ? g.c2 : c); i++) w += this.lebar(s, i);
    const baris = String(t).split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length * 7.2 / Math.max(20, w - 8))), 0), ro = s.row.get(r), perlu = baris * 15 + 3; let ada = 0; for (let i = r; i <= (g ? g.r2 : r); i++) ada += this.tinggi(s, i);
    if ((this.wrap?.[+(e.getAttribute('s') || 0)] || String(t).includes('\n')) && perlu > ada) { ro.setAttribute('ht', Math.min(409, this.tinggi(s, r) + perlu - ada)); ro.setAttribute('customHeight', '1'); }
  }
  hapusGbr(s, r, c) { const m = this.merge(s, r, c) || { r1: r, r2: r, c1: c, c2: c }; this.jangkar(s).filter(a => a.pic && a.r >= m.r1 && a.r <= m.r2 && a.c >= m.c1 && a.c <= m.c2).forEach(a => a.e.remove()); }
  siapGbr(s) {
    if (s.dd) return; let n = 1; while (this.z.zip.file(`xl/drawings/cpDrawing${n}.xml`) || this.z.docs[`xl/drawings/cpDrawing${n}.xml`]) n++;
    s.dp = `xl/drawings/cpDrawing${n}.xml`; s.dd = this.z.docs[s.dp] = parse(`<xdr:wsDr xmlns:xdr="${X.xdr}" xmlns:a="${X.a}"/>`); s.dr = this.z.docs[relsOf(s.dp)] = parse(`<Relationships xmlns="${X.rel}"/>`);
    this.z.tipe('', 'application/vnd.openxmlformats-officedocument.drawing+xml', s.dp); const id = this.z.addRel(s.rel, 'drawing', '/' + s.dp), d = s.doc.createElementNS(s.sd.namespaceURI, 'drawing'); d.setAttributeNS(X.r, 'r:id', id);
    const de = s.doc.documentElement; de.insertBefore(d, kids(de).find(e => /^(legacyDrawing|legacyDrawingHF|drawingHF|picture|oleObjects|controls|webPublishItems|tableParts|extLst)$/.test(e.localName)) || null);
  }
  gbr(s, r, c, img) {
    this.siapGbr(s); const m = this.merge(s, r, c) || { r1: r, r2: r, c1: c, c2: c }; let W = 0; for (let i = m.c1; i <= m.c2; i++) W += this.lebar(s, i);
    let H = 0; for (let i = m.r1; i <= m.r2; i++) H += this.tinggi(s, i); H = H * 4 / 3; const ideal = Math.min(300, Math.max(110, W * .75));
    if (H < 90) { const n = m.r2 - m.r1 + 1, pt = Math.min(409, ideal * .75 / n); for (let i = m.r1; i <= m.r2; i++) { this.sel(s, i, m.c1, true); const ro = s.row.get(i); ro.setAttribute('ht', pt); ro.setAttribute('customHeight', '1'); } H = pt * n * 4 / 3; }
    const k = Math.min((W - 8) / img.w, (H - 8) / img.h), w = Math.max(8, img.w * k), h = Math.max(8, img.h * k); let x = (W - w) / 2, y = (H - h) / 2, cc = m.c1, rr = m.r1;
    while (cc < m.c2 && x >= this.lebar(s, cc)) x -= this.lebar(s, cc++); while (rr < m.r2 && y >= this.tinggi(s, rr) * 4 / 3) y -= this.tinggi(s, rr++) * 4 / 3;
    const E = v => Math.round(v * 9525), nm = this.z.media('xl/', img.blob), id = this.z.addRel(s.dr, 'image', '/xl/media/' + nm), n = 5000 + this.z.n;
    s.dd.documentElement.append(frag(s.dd, `<xdr:oneCellAnchor><xdr:from><xdr:col>${cc - 1}</xdr:col><xdr:colOff>${E(x)}</xdr:colOff><xdr:row>${rr - 1}</xdr:row><xdr:rowOff>${E(y)}</xdr:rowOff></xdr:from><xdr:ext cx="${E(w)}" cy="${E(h)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${n}" name="Foto ${n}" descr="${xe(img.alt || '')}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(w)}" cy="${E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`));
  }
  /** Sisipkan k baris setelah baris L; S0 = baris data pertama. Semua rujukan ikut bergeser. */
  async sisip(s, S0, L, k) {
    const g1 = r => r > L ? r + k : r, geserA = (a, b, dalam) => { const A = potong(a), ra = g1(+A[4]); if (!b) return A[1] + A[2] + A[3] + ra; const B = potong(b); let rb = g1(+B[4]); if (!dalam && +B[4] === L && +A[4] <= S0) rb = L + k; return A[1] + A[2] + A[3] + ra + ':' + B[1] + B[2] + B[3] + rb; };
    for (const o of this.sh) {
      const sh = {}; for (const f of q(o.sd, 'f')) if (f.getAttribute('t') === 'shared') { const c = ref(f.parentNode.getAttribute('r')), i = f.getAttribute('si'); if (f.textContent) sh[i] = { ...c, f: f.textContent }; else if (sh[i]) f.textContent = rumus(sh[i].f, (n, a, b) => geser(a, c.r - sh[i].r, c.c - sh[i].c) + (b ? ':' + geser(b, c.r - sh[i].r, c.c - sh[i].c) : '')); ['t', 'si', 'ref'].forEach(x => f.removeAttribute(x)); }
      for (const f of [...q(o.sd, 'f'), ...q(o.doc, 'formula'), ...q(o.doc, 'formula1'), ...q(o.doc, 'formula2')]) { const c = f.localName === 'f' && ref(f.parentNode.getAttribute('r')), dalam = o === s && c && c.r >= S0 && c.r <= L; f.textContent = rumus(f.textContent, (n, a, b) => (n ? n === s.nama : o === s) ? geserA(a, b, dalam) : a + (b ? ':' + b : '')); if (f.getAttribute('ref') && o === s) { const z = rng(f.getAttribute('ref')); z.r1 = g1(z.r1); z.r2 = g1(z.r2); f.setAttribute('ref', rs(z)); } }
    }
    const wb = this.z.docs[this.wb]; for (const d of q(wb, 'definedName')) d.textContent = rumus(d.textContent, (n, a, b) => n === s.nama ? geserA(a, b) : a + (b ? ':' + b : ''));
    const baru = new Map(); for (const [r, ro] of s.row) { const n = g1(r); if (n !== r) { ro.setAttribute('r', n); kids(ro, 'c').forEach(c => c.setAttribute('r', c.getAttribute('r').replace(/\d+/, n))); } baru.set(n, ro); } s.row = baru;
    const pan = (z, ketat) => { const e = z.r2 === L && (ketat ? z.r1 < S0 : z.r1 <= S0); z.r1 = g1(z.r1); z.r2 = e ? L + k : g1(z.r2); return z; };
    s.mg.forEach(z => pan(z, true));
    for (const n of ['conditionalFormatting', 'dataValidation', 'protectedRange', 'ignoredError']) q(s.doc, n).forEach(e => { const v = e.getAttribute('sqref'); if (v) e.setAttribute('sqref', v.split(/\s+/).map(x => { const z = rng(x); return z ? rs(pan(z)) : x; }).join(' ')); });
    for (const n of ['hyperlink', 'autoFilter']) q(s.doc, n).forEach(e => { const z = rng(e.getAttribute('ref') || ''); if (z) e.setAttribute('ref', rs(pan(z))); });
    q(s.doc, 'rowBreaks').forEach(b => kids(b, 'brk').forEach(e => { if (+e.getAttribute('id') >= L) e.setAttribute('id', +e.getAttribute('id') + k); })); q(s.doc, 'dimension').forEach(e => e.remove());
    for (const e of kids(s.rel.documentElement).filter(e => /\/(table|comments)$/.test(e.getAttribute('Type')))) { const d = await this.z.doc(resolve(s.path, e.getAttribute('Target'))); if (!d) continue; [d.documentElement, ...q(d, 'autoFilter'), ...q(d, 'comment')].forEach(x => { const z = rng(x.getAttribute('ref') || ''); if (z) x.setAttribute('ref', rs(pan(z))); }); }
    if (s.dd) kids(s.dd.documentElement).forEach(a => ['from', 'to'].forEach(n => { const x = kid(a, n), r = x && kid(x, 'row'); if (r && +r.textContent + 1 > L) r.textContent = +r.textContent + k; }));
  }
  salin(s, dari, h, ke) {
    const d = ke - dari; for (let i = 0; i < h; i++) { const o = s.row.get(dari + i); if (!o) continue; const n = o.cloneNode(true); n.setAttribute('r', ke + i); kids(n, 'c').forEach(c => { const p = ref(c.getAttribute('r')); c.setAttribute('r', colS(p.c) + (p.r + d)); const f = kid(c, 'f'); if (f) { f.textContent = rumus(f.textContent, (sh, a, b) => geser(a, d, 0) + (b ? ':' + geser(b, d, 0) : '')); kid(c, 'v')?.remove(); } }); s.sd.insertBefore(n, kids(s.sd, 'row').find(x => +x.getAttribute('r') > ke + i) || null); s.row.set(ke + i, n); }
    s.mg.filter(m => m.r1 >= dari && m.r2 < dari + h).forEach(m => s.mg.push({ ...m, r1: m.r1 + d, r2: m.r2 + d }));
  }
  async isi(map, data) {
    const S = map.map(m => ({ ...m, ...this.pecah(m.a) })).filter(m => m.s && m.r), info = {}, reg = [];
    for (const s of this.sh) for (const g of Object.keys(GRUP)) { const l = S.filter(m => m.s === s && grup(m.f) === g); if (l.length) reg.push({ s, g, l }); }
    reg.sort((a, b) => Math.max(...b.l.map(m => m.r)) - Math.max(...a.l.map(m => m.r)));
    for (const o of reg) await this.ulang(o.s, o.l, data[o.g] || [], o.g, info, S);
    for (const m of S) if (!grup(m.f) && !m.lewati) this.tulis(m.s, m.r, m.c, data.nilai(m.f), m.m, m.k);
    for (const s of this.sh) { const mc = kid(s.doc.documentElement, 'mergeCells'); if (mc) { kids(mc).forEach(e => e.remove()); s.mg.forEach(m => { const e = s.doc.createElementNS(s.sd.namespaceURI, 'mergeCell'); e.setAttribute('ref', rs(m)); mc.append(e); }); mc.setAttribute('count', s.mg.length); } }
    // rumus dihitung ulang saat dibuka
    const wb = this.z.docs[this.wb]; let cp = q(wb, 'calcPr')[0]; if (!cp) { cp = wb.createElementNS(wb.documentElement.namespaceURI, 'calcPr'); const w = wb.documentElement; w.insertBefore(cp, kids(w).find(e => /^(oleSize|customWorkbookViews|pivotCaches|smartTagPr|smartTagTypes|webPublishing|fileRecoveryPr|webPublishObjects|extLst)$/.test(e.localName)) || null); } cp.setAttribute('fullCalcOnLoad', '1');
    const ch = kids(this.wrel.documentElement).find(e => e.getAttribute('Type').endsWith('/calcChain')); if (ch) { this.z.buang(resolve(this.wb, ch.getAttribute('Target'))); ch.remove(); }
    this.hitungRumus();
    return { blob: await this.z.tutup(MIME.xlsx), info };
  }
  async ulang(s, l, rows, g, info, S) {
    let a = 1e9, b = 0; for (const m of l) { const z = this.merge(s, m.r, m.c); if (z) { m.r = z.r1; m.c = z.c1; } a = Math.min(a, m.r); b = Math.max(b, z ? z.r2 : m.r); }
    const h = b - a + 1, rel = l.map(m => ({ ...m, dr: m.r - a })), norm = t => t.replace(/[\d.…_\s]+/g, '').toLowerCase(), J = this.jangkar(s).filter(j => j.pic), L = this.luas(s), peta = new Set(rel.map(m => m.dr + ',' + m.c));
    const adaG = (r, c) => { const z = this.merge(s, r, c) || { r1: r, r2: r, c1: c, c2: c }; return J.some(j => j.r >= z.r1 && j.r <= z.r2 && j.c >= z.c1 && j.c <= z.c2); };
    const pola = r0 => s.mg.filter(z => z.r1 >= r0 && z.r2 < r0 + h).map(z => [z.r1 - r0, z.r2 - r0, z.c1, z.c2].join()).sort().join('|'), P0 = pola(a), brd = (r, c) => !!this.xf[+(this.sel(s, r, c)?.getAttribute('s') || 0)]?.b;
    const mirip = r0 => {
      if (r0 + h - 1 > L.r || pola(r0) !== P0 || s.mg.some(z => z.r1 < r0 && z.r2 >= r0 && z.r1 >= a)) return false; let bukti = false;
      for (let i = 0; i < h; i++) for (let c = 1; c <= L.c; c++) {
        const e = this.sel(s, r0 + i, c), t = this.txt(e), u = this.sel(s, a + i, c), tu = this.txt(u); if (/^\s*(sub ?)?(total|jumlah)\b|mengetahui|menyetujui/i.test(t)) return false;
        if (peta.has(i + ',' + c)) { if (e && kid(e, 'f') && !(u && kid(u, 'f'))) return false; if (rel.some(m => m.dr === i && m.c === c && m.f.endsWith('.no')) && norm(t)) return false; if (brd(a + i, c) && !brd(r0 + i, c)) return false; if (t || brd(r0 + i, c) || adaG(r0 + i, c)) bukti = true; }
        else if (t && norm(t) !== norm(tu)) return false;
      } return bukti;
    };
    let n = 1; while (mirip(a + n * h)) n++;
    const per = Math.max(1, ...Object.values(rel.reduce((o, r) => (o[r.f] = (o[r.f] || 0) + 1, o), {}))), butuh = Math.max(1, Math.ceil(rows.length / per)), last = a + n * h - 1;
    const bekas = Array.from({ length: n }, (_, i) => rel.some(m => { const r = a + i * h + m.dr, t = this.txt(this.sel(s, r, m.c)).trim(); return adaG(r, m.c) || (!m.f.endsWith('.no') && m.m !== 'tok' && (m.m === 'after' ? /:.*[^\s.…_]/.test(t) : !!norm(t) && !/^(foto|gambar|keterangan|dokumentasi)$/.test(norm(t)))); }));
    for (const m of S) if (m.s === s && !grup(m.f) && m.r >= a + h && m.r <= last) m.lewati = 1;
    if (butuh > n) { const k = (butuh - n) * h; await this.sisip(s, a, last, k); for (const m of S) if (m.s === s && !l.includes(m) && m.r > last) m.r += k; for (let i = n; i < butuh; i++) { this.salin(s, a, h, a + i * h); for (let j = 0; j < h; j++) for (const e of kids(s.row.get(a + i * h + j) || s.sd, 'c')) { const c = ref(e.getAttribute('r')).c, t = !peta.has(j + ',' + c) && naikNo(this.txt(e), i); if (t) this.tulis(s, a + i * h + j, c, { text: t }, 'cell'); } } }
    for (let i = 0; i < Math.max(n, butuh); i++) {
      if (i >= butuh && !bekas[i]) continue; const ke = {};
      for (const m of rel) {
        const k = ke[m.f] = (ke[m.f] ?? -1) + 1, d = rows[i * per + k], v = d ? d[m.f] : null, r = a + i * h + m.dr;
        if (m.f === 'foto.img') { this.hapusGbr(s, r, m.c); if (m.m !== 'after') this.tulis(s, r, m.c, null, m.m, m.k); if (v?.img) this.gbr(s, r, m.c, v.img); }
        else if (i >= butuh && m.f.endsWith('.no')) continue; else this.tulis(s, r, m.c, v, m.m, m.k);
      }
    }
    info[g] = rows.length;
  }
  /** Nilai sementara untuk rumus SUM/tambah-kurang sederhana, supaya pratinjau tidak kosong. Excel tetap menghitung sendiri. */
  hitungRumus() {
    const nilai = (s, r, c, dlm = 0) => { const e = this.sel(s, r, c); if (!e) return 0; const f = kid(e, 'f'); if (f && dlm < 8) return ev(s, f.textContent, dlm + 1); const t = e.getAttribute('t'); return !t || t === 'n' ? +(kid(e, 'v')?.textContent || 0) : 0; };
    const ev = (s, f, dlm) => {
      let ok = true; const x = f.replace(/SUM\(([^()]*)\)/gi, (_, a) => a.split(/[,;]/).reduce((n, z) => { const p = rng(z.trim().replace(/\$/g, '')); if (!p) { ok = false; return n; } for (let r = p.r1; r <= Math.min(p.r2, p.r1 + 2000); r++) for (let c = p.c1; c <= p.c2; c++) n += nilai(s, r, c, dlm); return n; }, 0)).replace(/\$?([A-Z]{1,3})\$?(\d+)/g, (_, c, r) => '(' + nilai(s, +r, colN(c), dlm) + ')');
      if (!ok || !/^[\d\s.+\-*/()e]+$/.test(x)) return NaN;
      // pengurai aritmetika kecil, tanpa eval
      let i = 0; const t = x.replace(/\s/g, ''); const E = () => { let v = T(); while (/[+-]/.test(t[i] || '')) { const o = t[i++], w = T(); v = o === '+' ? v + w : v - w; } return v; }, T = () => { let v = F(); while (/[*/]/.test(t[i] || '')) { const o = t[i++], w = F(); v = o === '*' ? v * w : v / w; } return v; }, F = () => { if (t[i] === '-') { i++; return -F(); } if (t[i] === '+') { i++; return F(); } if (t[i] === '(') { i++; const v = E(); i++; return v; } const m = /^\d+(\.\d+)?(e[+-]?\d+)?/.exec(t.slice(i)); if (!m) { i = 1e9; return NaN; } i += m[0].length; return +m[0]; }; return E();
    };
    for (const s of this.sh) for (const f of q(s.sd, 'f')) { const e = f.parentNode, n = ev(s, f.textContent, 0); let v = kid(e, 'v'); if (Number.isFinite(n)) { e.removeAttribute('t'); if (!v) { v = s.doc.createElementNS(s.sd.namespaceURI, 'v'); e.append(v); } v.textContent = n; } else v?.remove(), e.removeAttribute('t'); }
  }
}
export const baca = async (buf, kind) => (kind === 'docx' ? Word : kind === 'pptx' ? (await import('./slide.js')).Slide : Excel).baca(buf);

// ---------- penebak ----------
const bersih = t => t.toLowerCase().replace(/[:：.…_*()]+/g, ' ').replace(/^\s*(\d+|[a-z])\s+(?=[a-z]{3})/, '').replace(/\s+/g, ' ').trim();
const LABEL = [
  [/^(nama |judul )?(proyek|project)$|^(nama |judul |paket )(pekerjaan|kegiatan)$|^pekerjaan$/, 'p.nama'], [/^(lokasi|tempat|alamat|site)( (proyek|project|pekerjaan|kegiatan|tugas))?$|^kota( tujuan)?$|^tujuan$/, 'p.lokasi'],
  [/^(nama )?(pemberi tugas|pemilik( proyek| pekerjaan)?|owner|klien|client|customer|perusahaan|kantor|instansi|satuan kerja)$/, 'p.kantor'],
  [/^(hari ?[\/,&-]? ?)?(tanggal|tgl|date)( (laporan|kegiatan|pelaksanaan|hari ini))?$|^hari ?[\/,&-] ?(tanggal|tgl)$/, 'p.tgl'], [/^hari$/, 'p.hari'], [/^(periode|minggu ke|bulan|waktu pelaksanaan)( laporan)?$/, 'p.periode'], [/^hari ke( -)?-?$/, 'p.harike'],
  [/^(tanggal |tgl )?(berangkat|keberangkatan|mulai)$/, 'p.berangkat'], [/^(tanggal |tgl )?(pulang|kepulangan|kembali|selesai)$/, 'p.pulang'], [/^(durasi|lama)( (project|proyek|kegiatan|tugas|perjalanan))?$/, 'p.durasi'],
  [/^(dibuat|disusun|dilaporkan) oleh$|^(nama )?(pelapor|pelaksana|pembuat laporan|penyusun|petugas)$/, 'p.pembuat'], [/^jabatan$/, 'p.jabatan'],
  [/^(uraian |rincian |deskripsi |hasil )?(kegiatan|aktivitas|aktifitas)( (hari ini|harian))?$|^uraian pekerjaan$/, 'p.kegiatan'], [/^(kendala|hambatan|permasalahan|masalah)/, 'p.kendala'], [/^(rencana|tindak lanjut)/, 'p.rencana'],
  [/^kelebihan/, 'p.plus'], [/^(kelemahan|kekurangan)/, 'p.minus'], [/^(total |jumlah )?(dana|budget|anggaran|uang muka)( (dari )?kantor| diterima)?$/, 'p.masuk'], [/^(total |jumlah )(pengeluaran|biaya)$/, 'p.keluar'], [/^sisa( (dana|uang|budget|anggaran|kas))?$/, 'p.sisa'], [/^(total |jumlah )?(reimburse|reimbursement|reimburs|penggantian biaya)$/, 'p.reim'], [/^(sisa pekerjaan|pekerjaan tersisa)$/, 'p.belum'], [/^jumlah foto$/, 'p.jfoto'], [/^(keterangan|catatan)$/, 'p.catatan']
];
const KOLOM = [[/^(no|nomor|num|#)$/, 'no'], [/^(foto|gambar|dokumentasi|photo|image)( (kegiatan|dokumentasi|pekerjaan|lapangan|bukti|foto))?$/, 'img'], [/^(tanggal|tgl|date|hari ?\/ ?(tanggal|tgl))$/, 'tgl'], [/^hari$/, 'hari'], [/^(jam|waktu|pukul|time)$/, 'jam'], [/^(kategori|jenis|jenis biaya|pos)$/, 'kat'], [/^(debet|debit|masuk|pemasukan|penerimaan|dana masuk)( rp)?$/, 'masuk'], [/^(kredit|keluar|pengeluaran|jumlah|nominal|biaya|total|nilai|jumlah biaya|total biaya)( rp| idr)?$/, 'keluar'], [/^saldo( rp)?$/, 'saldo'], [/^(dibayar( oleh| pakai)?|pembayaran|cara bayar|metode( pembayaran)?|sumber dana)$/, 'bayar'], [/^(deadline|batas waktu|tenggat|target( selesai)?)$/, 'due'], [/^(status|progress|progres|realisasi)$/, 'status'], [/^(kendala|hambatan|permasalahan|masalah)/, 'kendala'], [/^(rencana|tindak lanjut)/, 'besok'], [/^(nama )?pekerjaan$|^task$/, 'nama'], [/^(uraian |deskripsi )?(kegiatan|aktivitas|aktifitas)$/, 'isi'], [/^(keterangan|ket|deskripsi|uraian|caption|penjelasan|rincian)/, 'ket']];
const cocok = (T, t) => T.find(([r]) => r.test(t))?.[1];
const TTD = /mengetahui|menyetujui|disetujui|diperiksa|tanda tangan|^ttd|hormat|nip\b|lampiran/;
export const NOFOTO = /^\W*(tempel |sisipkan |insert )?(foto|gambar|dokumentasi|photo)\s*(di ?sini)?\s*[\d.]*\W*$/i;

export const naikNo = (t, n) => NOFOTO.test(t) && /\d+/.test(t) ? t.replace(/\d+/, d => +d + n) : null;
export function tebak(T) {
  const tok = T.tokens(); const map = [...tok], pakai = new Set(tok.map(m => m.a)), pasang = (a, f, m) => { if (a && !pakai.has(a)) { pakai.add(a); map.push({ a, f, m }); } };
  const { grids, lepas } = T.bentuk(), grupAda = new Set(tok.map(m => grup(m.f)).filter(Boolean)), sah = t => t.length < 60;
  const labelF = (t, kosong, adaTitik) => { const b = bersih(t); if (!b || !sah(t)) return null; const f = cocok(LABEL, b); if (f) return f; return adaTitik && kosong && b.length < 40 && !TTD.test(b) && /[a-z]{2}/.test(b) ? 'x:' + t.replace(/\s*:.*$/s, '').trim() : null; };
  for (const g of grids) {
    const at = (r, c) => g.find(o => r >= o.r && r < o.r + o.rs && c >= o.c && c < o.c + o.cs), nr = Math.max(0, ...g.map(o => o.r + o.rs)), dipakai = new Set();
    // 1. tabel dengan baris judul
    for (let r = 0; r < nr - 1; r++) {
      if (dipakai.has(r)) continue; const row = g.filter(o => o.r === r && o.t), h = row.map(o => ({ o, k: cocok(KOLOM, bersih(o.t)) })).filter(x => x.k); const ks = h.map(x => x.k); if (new Set(ks).size < 2 || h.length < row.length / 2 || row.some(o => /:\s*$/.test(o.t))) continue;
      const G = ks.includes('img') ? 'foto' : ks.some(k => /^(keluar|masuk|saldo)$/.test(k)) ? 'uang' : ks.some(k => /^(due|status)$/.test(k)) ? 'kerja' : ks.some(k => /^(isi|kendala|besok)$/.test(k)) ? 'log' : null; if (!G) continue; if (grupAda.has(G)) { for (let i = r; i <= r + 1; i++) dipakai.add(i); continue; }
      const alih = { foto: { isi: 'ket', nama: 'ket' }, uang: { isi: 'ket', nama: 'ket' }, kerja: { isi: 'nama', tgl: 'due' }, log: { ket: ks.includes('isi') ? null : 'isi', nama: ks.includes('isi') ? null : 'isi' } }[G], sub = Math.max(...h.map(x => x.o.r + x.o.rs)); let n = 0; const siap = [];
      for (const { o, k } of h) { let f = k in alih ? alih[k] : k; f = f && G + '.' + f; if (!f || !NAMA[f] || siap.some(x => x[1] === f)) continue; const d = at(sub, o.c); if (d && d.r >= sub && !d.f) { siap.push([d.a, f, 'cell']); n++; } }
      if (n >= 2) { siap.forEach(x => pasang(...x)); grupAda.add(G); for (let i = r; i <= sub; i++) dipakai.add(i); }
    }
    // 2. kotak foto berjajar ("Foto 1", "Foto 2", atau contoh lama yang sudah berisi gambar)
    if (!grupAda.has('foto')) {
      const kotak = g.filter(o => (o.t && NOFOTO.test(o.t) && !at(o.r, o.c + o.cs)?.t.startsWith(':')) || (o.g && g.length > 2 && (o.r > 0 || g.some(x => x.g && x.r > 0 && x.c === o.c)))), r0 = kotak.length && Math.min(...kotak.map(o => o.r)), baris = kotak.filter(o => o.r === r0);
      const ket = baris.map(o => { const b = at(o.r + o.rs, o.c), k = at(o.r, o.c + o.cs), ok = x => x && !kotak.includes(x) && (!x.t || /^ket/i.test(x.t) || o.g) && (x.b || x.t || !x.x); return ok(b) ? b : ok(k) ? k : null; });
      const kn1 = baris.length === 1 && baris[0].t && at(r0, baris[0].c + baris[0].cs), bw1 = kn1 && at(r0 + baris[0].rs, baris[0].c), kb1 = bw1 && at(bw1.r, bw1.c + bw1.cs);
      if (kn1 && !kn1.t && bw1 && /^ket/i.test(bw1.t) && kb1 && !kb1.t && (kn1.b || !kn1.x)) { pasang(kn1.a, 'foto.img', 'cell'); pasang(kb1.a, 'foto.ket', 'cell'); grupAda.add('foto'); dipakai.add(r0); dipakai.add(bw1.r); }
      else if (baris.length && ket.some(Boolean)) { baris.forEach((o, i) => { pasang(o.a, 'foto.img', 'cell'); if (ket[i]) { const t = ket[i].t; pasang(ket[i].a, 'foto.ket', /^ket\w*\s*(foto)?\s*:/i.test(t) ? 'after' : 'cell'); } }); grupAda.add('foto'); kotak.forEach(o => { for (let i = o.r; i <= o.r + o.rs; i++) if (i < o.r + o.rs || ket.some(k => k && k.r > r0)) dipakai.add(i); }); }
    }
    // 3. pasangan label – isi
    for (const o of g) {
      if (!o.t || pakai.has(o.a) || dipakai.has(o.r) || o.n > 1) continue; const kn = at(o.r, o.c + o.cs), titik = /:/.test(o.t), sisa = o.t.replace(/^[^:]*:/s, ''), kosong = titik && !/[^\s.…_]/.test(sisa);
      let d = null, m = 'cell', adaTitik = titik;
      if (titik && !kosong) { const f = labelF(o.t.split(':')[0], false, true); if (f && !f.startsWith('x:')) pasang(o.a, f, 'after'); continue; }
      if (kn && /^:/.test(kn.t)) { adaTitik = true; if (kn.t === ':') d = at(o.r, kn.c + kn.cs); else { d = kn; m = 'after'; } } else if (kn && kn.r === o.r) d = kn;
      if (d && (d.t && cocok(LABEL, bersih(d.t)) && d.t.length < 30 || d.f || pakai.has(d.a))) d = null;
      const nil = d ? d.t.replace(/^:/, '') : ''; const f = labelF(o.t, !/[^\s.…_]/.test(nil), adaTitik); if (!f) continue;
      if (!adaTitik && !f.startsWith('x:') && !(d && (d.b || !d.x || d.t))) continue;
      if (d) pasang(d.a, f, m); else if (titik) pasang(o.a, f, 'after');
      else if (/^p\.(kegiatan|kendala|rencana|plus|minus)$/.test(f)) { const bw = at(o.r + o.rs, o.c); if (bw && !bw.t) pasang(bw.a, f, 'cell'); }
    }
  }
  T.tebakLetak?.(pasang, t => cocok(LABEL, bersih(t || '')) || null, grupAda);
  // 4. paragraf "Label : isi"
  for (const [i, o] of lepas.entries()) {
    if (pakai.has(o.a)) continue; const j = o.t.indexOf(':');
    if (j > 0 && !/\bhttps?$/.test(o.t.slice(0, j))) { const f = labelF(o.t.slice(0, j), !/[^\s.…_]/.test(o.t.slice(j + 1)), true); if (f) { const bw = lepas[i + 1]; if (/^p\.(kegiatan|kendala|rencana|plus|minus)$/.test(f) && !o.t.slice(j + 1).trim() && bw && !bw.t.trim() && !bw.g) pasang(bw.a, f, 'line'); else pasang(o.a, f, 'after'); } }
    else if (T.kind !== 'pptx' && !grupAda.has('foto') && !o.tc && NOFOTO.test(o.t) && /\d/.test(o.t)) { pasang(o.a, 'foto.img', 'line'); const b = lepas[i + 1]; if (b && (!b.t.trim() || /^ket/i.test(b.t))) pasang(b.a, 'foto.ket', /:/.test(b.t) ? 'after' : 'line'); grupAda.add('foto'); }
  }
  return map;
}
/** Kesalahan peta yang perlu diberitahukan sebelum format dipakai. */
export function periksa(map) {
  const w = []; if (!map.length) w.push('Belum ada isian yang dipasang. Ketuk kotak di format, lalu pilih isinya.');
  const ada = f => map.some(m => m.f === f); if (!ada('foto.img')) w.push('Belum ada tempat untuk foto.'); else if (!ada('foto.ket')) w.push('Tempat foto sudah ada, tapi tempat keterangannya belum.');
  return w;
}
export const isianKhusus = map => [...new Set(map.filter(m => m.f.startsWith('x:')).map(m => m.f.slice(2)))];
export async function terapkan(buf, kind, map, data) { const T = await baca(buf, kind); return T.isi(map, data); }

// ---------- Excel foto bawaan ----------
/** lembar: [{nama, judul, sub, foto:[{no,jam,jenis,ket,img}]}] */
export async function excelFoto(lembar) {
  await skrip('vendor/jszip.min.js'); const z = new window.JSZip(), main = `xmlns="${X.s}" xmlns:r="${X.r}"`, R = (id, t, tg) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${tg}"/>`;
  const f = (n, b, c = 'FF141414') => `<font>${b ? '<b/>' : ''}<sz val="${n}"/><color rgb="${c}"/><name val="Calibri"/></font>`, al = (h, x = '') => `<alignment horizontal="${h}" vertical="center" wrapText="1"${x}/>`;
  const pakai = new Set(), nama = lembar.map(l => { let n = l.nama.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28) || 'Foto', k = n, i = 2; while (pakai.has(k.toLowerCase())) k = n + ' ' + i++; pakai.add(k.toLowerCase()); return k; });
  z.file('[Content_Types].xml', HEAD + `<Types xmlns="${X.ct}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/drawings/drawing${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join('')}</Types>`);
  z.file('_rels/.rels', HEAD + `<Relationships xmlns="${X.rel}">${R('rId1', 'officeDocument', 'xl/workbook.xml')}</Relationships>`);
  z.file('xl/workbook.xml', HEAD + `<workbook ${main}><sheets>${nama.map((n, i) => `<sheet name="${xe(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${nama.map((n, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${xe(n.replace(/'/g, "''"))}'!$4:$4</definedName>`).join('')}</definedNames></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', HEAD + `<Relationships xmlns="${X.rel}">${lembar.map((_, i) => R('rId' + (i + 1), 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('')}${R('rId' + (lembar.length + 1), 'styles', 'styles.xml')}</Relationships>`);
  z.file('xl/styles.xml', HEAD + `<styleSheet xmlns="${X.s}"><fonts count="4">${f(11)}${f(16, 1)}${f(11, 1, 'FFFFFFFF')}${f(11, 0, 'FF55524A')}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF14274E"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left', 'right', 'top', 'bottom'].map(s => `<${s} style="thin"><color rgb="FF8C887C"/></${s}>`).join('')}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${al('center')}</xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">${al('center')}</xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">${al('left')}</xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  const t = (r, s, v) => `<c r="${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`; let n = 0;
  lembar.forEach((l, i) => {
    const W = 47 * 7 + 5, H = 190 * 4 / 3; let dr = '', rl = '';
    const rows = l.foto.map((x, j) => { const r = j + 5; if (x.img) { const k = Math.min((W - 12) / x.img.w, (H - 12) / x.img.h), w = x.img.w * k, h = x.img.h * k, E = v => Math.round(v * 9525); n++; z.file(`xl/media/foto${n}.jpg`, x.img.blob); rl += R('rId' + (j + 1), 'image', `../media/foto${n}.jpg`); dr += `<xdr:oneCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:colOff>${E((W - w) / 2)}</xdr:colOff><xdr:row>${r - 1}</xdr:row><xdr:rowOff>${E((H - h) / 2)}</xdr:rowOff></xdr:from><xdr:ext cx="${E(w)}" cy="${E(h)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${j + 2}" name="Foto ${x.no}" descr="${xe(x.ket)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${j + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(w)}" cy="${E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`; } return `<row r="${r}" ht="190" customHeight="1"><c r="A${r}" s="4"><v>${x.no}</v></c>${x.img ? `<c r="B${r}" s="4"/>` : t('B' + r, 4, 'Foto belum tersedia di perangkat ini')}${t('C' + r, 5, x.ket || '')}${t('D' + r, 4, x.jam || '')}${t('E' + r, 4, x.jenis)}</row>`; }).join('');
    z.file(`xl/worksheets/sheet${i + 1}.xml`, HEAD + `<worksheet ${main}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"${i ? '' : ' tabSelected="1"'}><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="6" customWidth="1"/><col min="2" max="2" width="47" customWidth="1"/><col min="3" max="3" width="46" customWidth="1"/><col min="4" max="4" width="9" customWidth="1"/><col min="5" max="5" width="11" customWidth="1"/></cols><sheetData><row r="1" ht="24" customHeight="1">${t('A1', 1, l.judul)}</row><row r="2">${t('A2', 2, l.sub)}</row><row r="4" ht="24" customHeight="1">${['No', 'Foto', 'Keterangan', 'Jam', 'Jenis'].map((x, c) => t('ABCDE'[c] + 4, 3, x)).join('')}</row>${rows}</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/><drawing r:id="rId1"/></worksheet>`);
    z.file(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, HEAD + `<Relationships xmlns="${X.rel}">${R('rId1', 'drawing', `../drawings/drawing${i + 1}.xml`)}</Relationships>`);
    z.file(`xl/drawings/drawing${i + 1}.xml`, HEAD + `<xdr:wsDr xmlns:xdr="${X.xdr}" xmlns:a="${X.a}" xmlns:r="${X.r}">${dr}</xdr:wsDr>`); z.file(`xl/drawings/_rels/drawing${i + 1}.xml.rels`, HEAD + `<Relationships xmlns="${X.rel}">${rl}</Relationships>`);
  });
  return z.generateAsync({ type: 'blob', mimeType: MIME.xlsx, compression: 'DEFLATE' });
}
