// Laporan Excel yang disusun otomatis dari data satu project, lengkap dengan rumus, grafik, dan fotonya.
import { foto, kerja, catatan, uang, hitung, nilai, otomatis, tgl, rentang, diff, due, iso, kecilkan, HARI, D } from './core.js';
import { tulisXlsx } from './konversi.js';
import { berkas, umum } from './laporan.js';

const RP = '"Rp"#,##0;[Red]-"Rp"#,##0', TG = 'd mmm yyyy', BALIK = 'Kembali ke kantor';
const seri = (d, j = '00:00') => (Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), +j.slice(0, 2), +j.slice(3, 5)) - Date.UTC(1899, 11, 30)) / 864e5;
const baris = (t, w) => String(t || '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length * 1.08 / w)), 0), tinggi = (...l) => Math.min(409, Math.max(...l.map(([t, w]) => baris(t, w))) * 15 + 7);

export async function bukuProject(p, a, b) {
  const styles = [], kunci = new Map(), garis = { s: 'thin', cl: 'D3DCEB' }, kotak = [garis, garis, garis, garis];
  const gy = (o = {}) => { const s = { font: { sz: o.sz || 11, b: o.b, cl: o.cl || '10192E', nama: 'Calibri' }, fill: o.fill, bd: o.bd || [], fmt: o.fmt || 0, h: o.h, v: o.v || 'center', wrap: o.wrap, ind: o.h === 'left' || o.h === 'right' ? 1 : 0 }, k = JSON.stringify(s); if (!kunci.has(k)) { kunci.set(k, styles.length); styles.push(s); } return kunci.get(k); };
  gy(); const kepala = gy({ b: 1, cl: 'FFFFFF', fill: '14274E', bd: kotak, h: 'center', wrap: 1 }), sel = (o = {}) => gy({ bd: kotak, wrap: 1, h: o.fmt ? 'right' : 'left', ...o }), atas = h => ({ v: h > 22 ? 'top' : 'center' }), total = (o = {}) => gy({ bd: kotak, b: 1, fill: 'EEF3FB', h: o.fmt ? 'right' : 'left', ...o });
  const buat = (nama, lebar, o = {}) => { const S = { nama, cells: [], merges: [], cols: lebar.map((w, i) => ({ a: i, b: i, w })), rows: {}, dw: 9, dh: 16, imgs: [], polos: 1, kaki: p.nama, ...o }; S.isi = (r, c, v, s, f) => S.cells.push({ r, c, s, f, t: v == null || v === '' ? 'z' : typeof v === 'number' ? 'n' : 's', v }); S.gabung = (r, c1, c2, v, s, f) => { for (let c = c1; c <= c2; c++) S.isi(r, c, c === c1 ? v : null, s, c === c1 ? f : undefined); S.merges.push([r, c1, r, c2]); }; return S; };
  /** Lembar tabel: judul di atas, kepala tabel beku di baris 4, data mulai baris 5. */
  const tabel = (nama, judul, kol, o) => { const S = buat(nama, kol.map(k => k[1]), { beku: 4, land: 1, ...o }); S.isi(0, 0, judul, gy({ sz: 16, b: 1, cl: '14274E' })); S.isi(1, 0, `${p.nama}, ${p.lokasi}. ${rentang(a, b)}`, gy({ cl: '55607A' })); S.rows[0] = { h: 26 }; S.rows[3] = { h: 24 }; kol.forEach((k, i) => S.isi(3, i, k[0], kepala)); return S; };

  const di = d => d >= a && d <= b, g = umum(), U = uang(p.id).filter(x => x.d <= b).reverse(), h = hitung(U), L = catatan(p.id).filter(x => di(x.d)).reverse(), o = otomatis(p);
  const K = kerja(p.id).filter(x => !x.done || di(iso(new Date(x.done)))), ff = foto(p.id).filter(x => di(x.d) && (p.struk || x.k !== 'struk')); let hilang = 0; const lembar = [];

  // ---- Keuangan ----
  const dulu = hitung(U.filter(x => x.d < a)), M = [...[['Dana masuk sebelum periode ini', 'Dana kantor', dulu.masuk, 0], ['Pengeluaran sebelum periode ini', 'Sebelum periode', 0, dulu.keluar], ['Dikembalikan sebelum periode ini', BALIK, 0, dulu.balik]].filter(x => x[2] || x[3]).map(x => [null, ...x]), ...U.filter(x => di(x.d)).map(x => [x.d, x.ket || x.kat || '', x.j === 'in' ? 'Dana kantor' : x.j === 'back' ? BALIK : x.kat || 'Lain-lain', x.j === 'in' ? x.n : 0, x.j === 'in' ? 0 : x.n])];
  const n1 = 5, n2 = 4 + M.length, nT = n2 + 1; let uangS = null;
  if (M.length) {
    const S = uangS = tabel('Keuangan', 'Catatan keuangan', [['No', 6], ['Tanggal', 14], ['Uraian', 40], ['Kategori', 20], ['Masuk', 17], ['Keluar', 17], ['Saldo', 18]]); let s = 0, no = 0;
    M.forEach(([d, u, k, i, q], j) => { const r = 4 + j, x = r + 1, t = tinggi([u, 38], [k, 18]), v = atas(t); s += i - q; S.isi(r, 0, d ? ++no : null, sel({ h: 'center', ...v })); S.isi(r, 1, d ? seri(d) : null, sel({ fmt: TG, h: 'left', ...v })); S.isi(r, 2, u, sel(v)); S.isi(r, 3, k, sel(v)); S.isi(r, 4, i || null, sel({ fmt: RP, ...v })); S.isi(r, 5, q || null, sel({ fmt: RP, ...v })); S.isi(r, 6, s, sel({ fmt: RP, ...v }), j ? `G${x - 1}+E${x}-F${x}` : `E${x}-F${x}`); S.rows[r] = { h: t }; });
    S.gabung(nT - 1, 0, 3, 'Total', total({ h: 'right' })); S.isi(nT - 1, 4, h.masuk, total({ fmt: RP }), `SUM(E${n1}:E${n2})`); S.isi(nT - 1, 5, h.keluar + h.balik, total({ fmt: RP }), `SUM(F${n1}:F${n2})`); S.isi(nT - 1, 6, h.sisa, total({ fmt: RP }), `E${nT}-F${nT}`); S.rows[nT - 1] = { h: 24 }; S.saring = `A4:G${n2}`; lembar.push(S);
  }
  // ---- Catatan harian ----
  if (L.length) { const S = tabel('Catatan harian', 'Catatan harian', [['Tanggal', 14], ['Hari', 11], ['Kegiatan', 54], ['Kendala', 34], ['Rencana berikutnya', 34]]); L.forEach((x, j) => { const r = 4 + j, h = tinggi([x.isi, 52], [x.kendala, 32], [x.besok, 32]), v = atas(h); S.isi(r, 0, seri(x.d), sel({ fmt: TG, h: 'left', ...v })); S.isi(r, 1, HARI[D(x.d).getDay()], sel(v)); [x.isi, x.kendala, x.besok].forEach((t, c) => S.isi(r, c + 2, t || '', sel(v))); S.rows[r] = { h }; }); lembar.push(S); }
  // ---- Foto ----
  if (ff.length) {
    const S = tabel('Foto', 'Dokumentasi foto', [['No', 6], ['Foto', 46], ['Keterangan', 44], ['Tanggal', 14], ['Jam', 9], ['Jenis', 12]], { land: 0 }), W = 46 * 7 + 5, H = 176 * 4 / 3;
    for (const [j, f] of ff.entries()) {
      const r = 4 + j, q = await berkas(f), im = q && await kecilkan(q, 1000, .8), t = { h: 'center', v: 'center' }; if (!im) hilang++;
      S.isi(r, 0, j + 1, sel(t)); S.isi(r, 1, im ? null : 'Foto belum tersedia di perangkat ini', sel(t)); S.isi(r, 2, f.ket || '', sel()); S.isi(r, 3, seri(f.d), sel({ ...t, fmt: TG })); S.isi(r, 4, f.jam || '', sel(t)); S.isi(r, 5, f.k === 'struk' ? 'Struk' : 'Kegiatan', sel(t)); S.rows[r] = { h: im ? 176 : 30 };
      if (im) { const k = Math.min((W - 12) / im.w, (H - 12) / im.h), w = im.w * k, t2 = im.h * k; S.imgs.push({ blob: im.blob, c1: 1, r1: r, x: (W - w) / 2, y: (H - t2) / 2, w, h: t2, alt: f.ket }); }
    } lembar.push(S);
  }
  // ---- Pekerjaan ----
  const k2 = 4 + K.length, st = x => x.done ? 'Selesai' : due(x) < Date.now() ? 'Lewat deadline' : 'Belum selesai', WS = { Selesai: { fill: 'D9F2E4', cl: '0B5D3B' }, 'Lewat deadline': { fill: 'FDE3DF', cl: '9C1C12' }, 'Belum selesai': {} };
  if (K.length) { const S = tabel('Pekerjaan', 'Daftar pekerjaan', [['No', 6], ['Pekerjaan', 48], ['Deadline', 20], ['Status', 18], ['Selesai pada', 16], ['Keterangan', 36]]); K.forEach((x, j) => { const r = 4 + j, h = tinggi([x.nama, 46], [x.ket, 34]), v = atas(h); S.isi(r, 0, j + 1, sel({ h: 'center', ...v })); S.isi(r, 1, x.nama, sel(v)); S.isi(r, 2, seri(x.due.slice(0, 10), x.due.slice(11, 16)), sel({ fmt: TG + ' hh:mm', h: 'left', ...v })); S.isi(r, 3, st(x), sel({ ...WS[st(x)], ...v })); S.isi(r, 4, x.done ? seri(iso(new Date(x.done))) : null, sel({ fmt: TG, h: 'left', ...v })); S.isi(r, 5, x.ket || '', sel(v)); S.rows[r] = { h }; }); S.saring = `A4:F${k2}`; lembar.push(S); }

  // ---- Ringkasan ----
  const R = buat('Ringkasan', [30, 22, 14, 16, 16]), putih = gy({ sz: 20, b: 1, cl: 'FFFFFF', fill: '14274E', wrap: 1, h: 'left' }), muda = gy({ sz: 12, cl: 'A9CDFF', fill: '14274E', h: 'left' }), nm = v => gy({ cl: '55607A', v }), jd = gy({ sz: 13, b: 1, cl: '14274E', bd: [, , , { s: 'medium', cl: '3B7DDD' }] }); let r = 0;
  R.gabung(r, 0, 4, p.nama, putih); R.rows[r++] = { h: baris(p.nama, 50) * 27 + 12 }; R.gabung(r, 0, 4, `${p.lokasi}, laporan ${rentang(a, b)}`, muda); R.rows[r++] = { h: 24 };
  const judul = t => { R.rows[r++] = { h: 12 }; R.gabung(r, 0, 4, t, jd); R.rows[r++] = { h: 24 }; }, data = (n, v, x = {}, f) => { const t = tinggi([typeof v === 'string' ? v : '', 64]), z = atas(t).v; R.isi(r, 0, n, nm(z)); R.gabung(r, 1, 4, v, gy({ h: 'left', v: z, wrap: 1, ...x }), f); R.rows[r] = { h: t }; return 'B' + ++r; };
  judul('Data project'); data('Tempat', p.lokasi); const c1 = data('Berangkat', seri(p.start), { fmt: TG }), c2 = data('Pulang', seri(p.end), { fmt: TG }); data('Lama', diff(p.start, p.end) + 1, { fmt: '0" hari"' }, `${c2}-${c1}+1`); if (p.kantor) data('Untuk', p.kantor); if (g.nama) data('Dibuat oleh', [g.nama, g.jabatan].filter(Boolean).join(', ')); if (p.ket) data('Keterangan', p.ket);
  judul(`Keuangan sampai ${tgl(b)}`); const mk = uangS && `Keuangan!$D$${n1}:$D$${n2}`, mv = uangS && `Keuangan!$F$${n1}:$F$${n2}`, F = f => uangS ? f : undefined;
  const cM = data('Dana dari kantor', h.masuk, { fmt: RP }, F(`Keuangan!E${nT}`)), cK = data('Pengeluaran', h.keluar, { fmt: RP }, F(`Keuangan!F${nT}-SUMIF(${mk},"${BALIK}",${mv})`)), cB = h.balik ? data('Dikembalikan ke kantor', h.balik, { fmt: RP }, `SUMIF(${mk},"${BALIK}",${mv})`) : ''; data('Sisa dana', h.sisa, { fmt: RP, b: 1, sz: 13 }, `${cM}-${cK}${cB && '-' + cB}`); if (h.masuk) data('Dana terpakai', h.keluar / h.masuk, { fmt: '0%' }, `IF(${cM}=0,0,${cK}/${cM})`);
  const kat = Object.entries(M.reduce((q, x) => { if (x[4] && x[2] !== BALIK) q[x[2]] = (q[x[2]] || 0) + x[4]; return q; }, {})).sort((x, y) => y[1] - x[1]);
  if (kat.length) {
    judul('Pengeluaran per kategori'); R.rows[r++] = { h: 6 }; ['Kategori', 'Jumlah', 'Porsi'].forEach((t, c) => R.isi(r, c, t, kepala)); R.rows[r++] = { h: 22 }; const k1 = r + 1, kz = r + kat.length;
    for (const [n, v] of kat) { R.isi(r, 0, n, sel()); R.isi(r, 1, v, sel({ fmt: RP }), `SUMIF(${mk},A${r + 1},${mv})`); R.isi(r, 2, v / h.keluar, sel({ fmt: '0%' }), `B${r + 1}/B$${kz + 1}`); R.rows[r++] = { h: 20 }; }
    R.isi(r, 0, 'Total', total()); R.isi(r, 1, h.keluar, total({ fmt: RP }), `SUM(B${k1}:B${kz})`); R.isi(r, 2, 1, total({ fmt: '0%' }), `SUM(C${k1}:C${kz})`); R.rows[r++] = { h: 22 }; R.rows[r++] = { h: 10 };
    const t = Math.ceil((40 + kat.length * 34) / (16 * 4 / 3)), r2 = r + t - 1; R.merges.push([r, 0, r2, 4]); for (let i = r; i <= r2; i++) R.rows[i] = { h: 16 };
    R.grafik = [{ r1: r, c1: 0, r2: r2 + 1, c2: 5, nama: 'Pengeluaran', cat: { ref: `Ringkasan!$A$${k1}:$A$${kz}`, v: kat.map(x => x[0]) }, val: { ref: `Ringkasan!$B$${k1}:$B$${kz}`, v: kat.map(x => x[1]), fmt: RP }, warna: '3B7DDD', alt: 'Grafik pengeluaran per kategori' }]; r = r2 + 1;
  }
  judul('Kegiatan pada periode ini'); data('Catatan harian', L.length, { fmt: '0' }); data('Foto', ff.length, { fmt: '0' });
  if (K.length) { const q = `Pekerjaan!$D$5:$D$${k2}`, s = K.filter(x => x.done).length, c = data('Pekerjaan selesai', s, { fmt: '0' }, `COUNTIF(${q},"Selesai")`); data('Pekerjaan belum selesai', K.length - s, { fmt: '0' }, `COUNTA(${q})-${c}`); }
  for (const [j, n] of [['plus', 'Kelebihan'], ['minus', 'Kelemahan']]) { const l = [...nilai(p.id, j).map(x => x.isi), ...o[j]]; if (!l.length) continue; judul(n); for (const t of l) { R.gabung(r, 0, 4, '• ' + t, gy({ wrap: 1, ...atas(tinggi([t, 90])) })); R.rows[r++] = { h: tinggi([t, 90]) }; } }
  R.satu = r <= 64; return { blob: await tulisXlsx({ sheets: [R, ...lembar], styles }), hilang };
}
