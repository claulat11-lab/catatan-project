// Data, tanggal, dan perhitungan. Tidak menyentuh tampilan.
export const $ = (s, r = document) => r.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const rp = n => (n < 0 ? '−' : '') + 'Rp' + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
export const rpS = n => {
  const a = Math.abs(n), s = n < 0 ? '−' : '', f = (x, u) => s + x.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + u;
  return a >= 1e9 ? f(a / 1e9, ' M') : a >= 1e6 ? f(a / 1e6, ' jt') : a >= 1e3 ? f(a / 1e3, ' rb') : s + a;
};
export const KATEGORI = ['Transportasi', 'Penginapan', 'Makan', 'Bahan & alat', 'Upah & jasa', 'Komunikasi', 'Lain-lain'];
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const today = () => iso(new Date());
export const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const tgl = (s, o = {}) => { if (!s) return ''; const d = D(s); return (o.hari ? HARI[d.getDay()] + ', ' : '') + d.getDate() + ' ' + (o.pendek ? BULAN[d.getMonth()].slice(0, 3) : BULAN[d.getMonth()]) + (o.tanpaTahun ? '' : ' ' + d.getFullYear()); };
export const rentang = (a, b) => a === b ? tgl(a) : a.slice(0, 7) === b.slice(0, 7) ? D(a).getDate() + '–' + tgl(b) : tgl(a, { tanpaTahun: a.slice(0, 4) === b.slice(0, 4), pendek: true }) + ' – ' + tgl(b, { pendek: true });
export const hariHari = (a, b) => { const r = []; for (let d = a, i = 0; d <= b && i < 1500; d = add(d, 1), i++) r.push(d); return r; };
export const sisaWaktu = ms => {
  const l = ms < 0, m = Math.floor(Math.abs(ms) / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
  const t = d >= 2 ? `${d} hari` : d ? `1 hari ${h % 24} jam` : h ? `${h} jam ${m % 60} menit` : `${Math.max(m, l ? 1 : 0)} menit`;
  return l ? 'Lewat ' + t : t + ' lagi';
};

// ---- penyimpanan (IndexedDB) ----
/** true kalau browser menolak penyimpanan, jadi data hanya bertahan selama halaman terbuka. */
export let sementara = false; const mem = new Map();
let db; const items = new Map(); const subs = [];
const req = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
const st = (n, m = 'readonly') => db.transaction(n, m).objectStore(n);
export const kv = {
  get(k, d = null) { try { const v = localStorage.getItem('cp:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { v == null ? localStorage.removeItem('cp:' + k) : localStorage.setItem('cp:' + k, JSON.stringify(v)); } catch { /* penyimpanan penuh */ } },
  keys(pre) { try { return Object.keys(localStorage).filter(k => k.startsWith('cp:' + pre)).map(k => k.slice(3)); } catch { return []; } }
};
const bc = 'BroadcastChannel' in self ? new BroadcastChannel('catatan-project') : null;
export async function buka() {
  try {
    const o = indexedDB.open('catatan-project', 1);
    o.onupgradeneeded = () => { o.result.createObjectStore('items', { keyPath: 'id' }); o.result.createObjectStore('blobs'); };
    db = await req(o); await muat();
  } catch (e) { console.warn('Penyimpanan perangkat tidak tersedia', e); db = null; sementara = true; }
  navigator.storage?.persist?.().catch(() => {});
  if (bc) bc.onmessage = async () => { await muat(); subs.forEach(f => f('tab')); };
}
async function muat() { if (!db) return; const a = await req(st('items').getAll()); items.clear(); a.forEach(x => items.set(x.id, x)); }
export const onChange = f => subs.push(f);
export async function simpan(list, src = 'user') {
  list = [].concat(list); if (!list.length) return;
  const now = Date.now();
  const s = db ? st('items', 'readwrite') : { put() {} };
  for (const x of list) { if (!x.id) x.id = uid(); if (src !== 'sync') x.u = Math.max(now, (items.get(x.id)?.u || 0) + 1); s.put(x); items.set(x.id, x); }
  if (db) await new Promise((a, b) => { s.transaction.oncomplete = a; s.transaction.onerror = s.transaction.onabort = () => b(s.transaction.error || Error('Gagal menyimpan')); });
  bc?.postMessage(1); subs.forEach(f => f(src));
}
export const get = id => { const x = items.get(id); return x && !x.del ? x : null; };
export const all = (t, pid) => [...items.values()].filter(x => !x.del && x.t === t && (!pid || x.pid === pid));
export const semua = () => [...items.values()];
/** Tandai terhapus beserta isinya; mengembalikan fungsi untuk membatalkan. */
export async function hapus(ids) {
  const s = new Set([].concat(ids));
  const kena = semua().filter(x => !x.del && (s.has(x.id) || s.has(x.pid) || s.has(x.ref)));
  await simpan(kena.map(x => ({ ...x, del: 1 })));
  return () => simpan(kena.map(x => ({ ...x })));
}
export const blob = {
  put: (k, b) => !db ? Promise.resolve(mem.set(k, b)) : req(st('blobs', 'readwrite').put(b, k)),
  get: k => !db ? Promise.resolve(mem.get(k)) : req(st('blobs').get(k)),
  del: k => !db ? Promise.resolve(mem.delete(k)) : req(st('blobs', 'readwrite').delete(k))
};
export async function kosongkan() {
  if (db) { await req(st('items', 'readwrite').clear()); await req(st('blobs', 'readwrite').clear()); } mem.clear(); items.clear();
  Object.keys(localStorage).filter(k => k.startsWith('cp:')).forEach(k => localStorage.removeItem(k));
  bc?.postMessage(1);
}
/** Gabungkan data dari Drive / cadangan: versi terbaru tiap catatan yang menang. */
export async function gabung(list) {
  const baru = (Array.isArray(list) ? list : []).filter(x => x && typeof x.id === 'string' && typeof x.t === 'string' && (x.u || 0) > (items.get(x.id)?.u || 0));
  await simpan(baru, 'sync'); return baru.length;
}

// ---- perhitungan ----
export const projects = () => all('project').sort((a, b) => b.start.localeCompare(a.start));
export const status = p => { const t = today(); return t < p.start ? 'akan' : t > p.end ? 'selesai' : 'jalan'; };
/** Project per keadaan. Yang akan datang diurutkan dari yang paling dekat. */
export const kelompok = () => { const g = { jalan: [], akan: [], selesai: [] }; for (const p of projects()) g[status(p)].push(p); g.akan.reverse(); return g; };
/** Yang berjalan dulu, lalu yang akan datang, lalu yang sudah selesai. */
export const urut = () => { const g = kelompok(); return [...g.jalan, ...g.akan, ...g.selesai]; };
export const STATUS = { akan: 'Akan berangkat', jalan: 'Berjalan', selesai: 'Selesai' };
export const uang = pid => {
  const p = get(pid), l = all('uang', pid);
  if (p?.budget) l.push({ id: 'awal-' + pid, pid, t: 'uang', awal: 1, j: 'in', n: p.budget, d: p.start, ket: 'Budget awal dari kantor' });
  return l.sort((a, b) => b.d.localeCompare(a.d) || (b.c || 0) - (a.c || 0));
};
/** Pengeluaran yang dibayar uang pribadi dan perlu diganti kantor. Tidak mengurangi dana kantor. */
export const reim = x => x.j === 'out' && x.bayar === 'reim';
/** Pengaruh satu catatan ke saldo dana kantor. */
export const arah = x => x.j === 'in' ? x.n : reim(x) ? 0 : -x.n;
/** keluar = semua pengeluaran, reim = bagian yang memakai uang pribadi, belum = reimburse yang belum diganti, pakai = yang memakai dana kantor. */
export const hitung = l => {
  const r = { masuk: 0, keluar: 0, balik: 0, reim: 0, belum: 0, kat: {} };
  for (const x of l) if (x.j === 'in') r.masuk += x.n; else if (x.j === 'back') r.balik += x.n; else { r.keluar += x.n; if (reim(x)) { r.reim += x.n; if (!x.ganti) r.belum += x.n; } r.kat[x.kat || 'Lain-lain'] = (r.kat[x.kat || 'Lain-lain'] || 0) + x.n; }
  r.pakai = r.keluar - r.reim; r.sisa = r.masuk - r.pakai - r.balik; return r;
};
export const semuaReim = pid => all('uang', pid).filter(x => reim(x) && get(x.pid)).sort((a, b) => a.d.localeCompare(b.d) || (a.c || 0) - (b.c || 0));
/** Bon dan nota yang menempel pada satu catatan uang. */
export const bukti = id => [...all('foto'), ...all('nota')].filter(f => f.ref === id).sort((a, b) => (a.c || 0) - (b.c || 0));
export const namaBukti = l => { const f = l.filter(x => x.t === 'foto').length, n = l.length - f; return [f && (f > 1 ? `${f} foto bon` : 'Foto bon'), n && (n > 1 ? `${n} PDF nota` : 'PDF nota')].filter(Boolean).join(', ') || 'Catatan saja'; };
export const due = t => new Date(t.due).getTime();
export const kerja = pid => all('kerja', pid).sort((a, b) => !!a.done - !!b.done || (a.done ? b.done - a.done : a.due.localeCompare(b.due)));
export const catatan = pid => all('log', pid).sort((a, b) => b.d.localeCompare(a.d) || (b.c || 0) - (a.c || 0));
export const foto = (pid, d) => all('foto', pid).filter(x => !d || x.d === d).sort((a, b) => a.d.localeCompare(b.d) || (a.jam || '99').localeCompare(b.jam || '99') || (a.c || 0) - (b.c || 0));
export const nilai = (pid, j) => all('nilai', pid).filter(x => x.j === j).sort((a, b) => (a.c || 0) - (b.c || 0));

// ---- cuti ----
export const cuti = () => all('cuti').sort((x, y) => x.a.localeCompare(y.a));
export const cutiDi = (a, b, kecuali) => cuti().filter(c => c.id !== kecuali && c.a <= b && c.b >= a);
export const projectDi = (a, b) => projects().filter(p => p.start <= b && p.end >= a).reverse();
export const bentrok = c => projectDi(c.a, c.b);
/** Project yang kena cuti ini dan belum diberitahukan. */
export const perluTahu = c => c.b < today() ? [] : bentrok(c).filter(p => !(c.tahu || []).includes(p.id));
export const batasTahu = c => add(c.a, -(c.lead ?? 14));
/** Tanggal mulai terdekat yang bebas dari project dan cuti lain selama n hari. arah 1 = setelah, -1 = sebelum. */
export const tanggalKosong = (a, n, arah = 1, kecuali) => { const t = today(); for (let d = a, i = 0; i < 400 && d >= t; i++, d = add(d, arah)) { const b = add(d, n - 1); if (!projectDi(d, b).length && !cutiDi(d, b, kecuali).length) return d; } return null; };

/** Kelebihan/kelemahan yang bisa dibaca langsung dari angka. */
export function otomatis(p) {
  const r = { plus: [], minus: [] }, h = hitung(uang(p.id)), k = kerja(p.id), sel = status(p) === 'selesai';
  if (h.masuk && h.sisa < 0) r.minus.push(`Pengeluaran melebihi dana kantor sebesar ${rp(-h.sisa)}`);
  else if (h.masuk && h.pakai && sel) r.plus.push(`Pengeluaran masih di dalam dana kantor (${Math.round(h.pakai / h.masuk * 100)}% terpakai)`);
  const telat = k.filter(x => x.done && x.done > due(x)).length, lewat = k.filter(x => !x.done && due(x) < Date.now()).length;
  if (telat) r.minus.push(`${telat} pekerjaan selesai setelah deadline`);
  if (lewat) r.minus.push(`${lewat} pekerjaan lewat deadline dan belum selesai`);
  if (k.length && !telat && k.every(x => x.done)) r.plus.push(`Semua ${k.length} pekerjaan selesai sebelum deadline`);
  const akhir = today() < p.end ? add(today(), -1) : p.end;
  if (akhir >= p.start) {
    const ada = new Set(catatan(p.id).map(x => x.d)), hh = hariHari(p.start, akhir), kosong = hh.filter(d => !ada.has(d)).length;
    if (kosong && ada.size) r.minus.push(`${kosong} dari ${hh.length} hari belum ada catatannya`); else if (!kosong) r.plus.push('Catatan harian terisi lengkap');
  }
  return r;
}
/** Resume periode: per = 'YYYY-MM', 'YYYY', atau [awal, akhir]. */
export function resume(per, pid) {
  const [a, b] = Array.isArray(per) ? per : per.length === 4 ? [per + '-01-01', per + '-12-31'] : [per + '-01', iso(new Date(+per.slice(0, 4), +per.slice(5), 0))];
  const di = d => d >= a && d <= b, rows = [];
  for (const p of projects()) {
    if (pid && p.id !== pid) continue;
    const u = uang(p.id), up = u.filter(x => di(x.d)), log = catatan(p.id).filter(x => di(x.d)), f = foto(p.id).filter(x => di(x.d));
    if (!(p.start <= b && p.end >= a) && !up.length && !log.length && !f.length) continue;
    const s = p.start > a ? p.start : a, e = p.end < b ? p.end : b, k = kerja(p.id);
    rows.push({ p, ...hitung(up), kum: hitung(u.filter(x => x.d <= b)).sisa, hari: e >= s ? diff(s, e) + 1 : 0, log, foto: f, uang: up,
      selesai: k.filter(x => x.done && di(iso(new Date(x.done)))), sisaKerja: k.filter(x => !x.done && x.due.slice(0, 10) <= b) });
  }
  const sum = f => rows.reduce((n, r) => n + f(r), 0), kat = {};
  rows.forEach(r => Object.entries(r.kat).forEach(([k, v]) => kat[k] = (kat[k] || 0) + v));
  return { a, b, rows, masuk: sum(r => r.masuk), keluar: sum(r => r.keluar), balik: sum(r => r.balik), reim: sum(r => r.reim), belum: sum(r => r.belum), kum: sum(r => r.kum), hari: sum(r => r.hari), selesai: sum(r => r.selesai.length), sisaKerja: sum(r => r.sisaKerja.length), kat };
}

export async function kecilkan(file, max = 1600, q = .82) {
  let w, h, src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); w = src.width; h = src.height; }
  catch {
    const url = URL.createObjectURL(file);
    try { src = await new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = () => b(Error('Foto ini tidak bisa dibaca browser. Simpan sebagai JPG dulu.')); i.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 5e3); }
    w = src.naturalWidth; h = src.naturalHeight;
  }
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height); src.close?.();
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (!b) throw Error('Foto gagal diproses');
  return { blob: b, w: c.width, h: c.height };
}
export const skrip = src => skrip[src] ||= new Promise((a, b) => { const s = document.createElement('script'); s.src = src; s.onload = a; s.onerror = () => { skrip[src] = null; b(Error('Komponen belum termuat. Cek koneksi lalu coba lagi.')); }; document.head.append(s); });
