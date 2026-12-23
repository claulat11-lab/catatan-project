// Google Drive: login lewat pengalihan halaman (tanpa server), izin drive.file saja,
// jadi aplikasi hanya bisa menyentuh berkas yang dibuatnya sendiri.
import { GOOGLE_CLIENT_ID } from './config.js';
import { kv, semua, gabung, simpan, projects, get, foto, semuaReim, bukti, blob, all, resume, onChange, tgl, uid } from './core.js';
import * as L from './laporan.js';
import { MIME } from './format.js';

const API = 'https://www.googleapis.com', DOC = 'application/vnd.google-apps.document', SHEET = 'application/vnd.google-apps.spreadsheet', DIR = 'application/vnd.google-apps.folder';
export const adaClient = () => !!GOOGLE_CLIENT_ID;
export const S = { st: 'off', msg: '', at: kv.get('syncAt') }; const dengar = []; export const onStatus = f => dengar.push(f);
const set = (st, msg = '') => { S.st = st; S.msg = msg; dengar.forEach(f => f()); };
export const email = () => kv.get('email', '');
const tok = () => { const t = kv.get('tok'); return t && t.exp > Date.now() + 3e4 ? t.v : null; };
export const siap = () => !!tok();
const cek = () => { if (!email()) set('off'); else if (!tok()) set('login'); else if (S.st === 'off' || S.st === 'login') set('ok'); };

const alamat = () => location.origin + location.pathname.replace(/index\.html$/, '');
/** Izin yang benar-benar diberikan pada sesi ini, misalnya punya('gmail'). */
export const punya = x => (kv.get('tok')?.s || '').includes(x);
export function masuk(e, surat = kv.get('surat')) {
  if (!GOOGLE_CLIENT_ID) throw Error('Sambungan Google belum diaktifkan oleh pemilik aplikasi.');
  kv.set('emailBaru', e); const state = uid() + uid(); kv.set('state', { v: state, h: location.hash });
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: alamat(), response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.file' + (surat ? ' https://www.googleapis.com/auth/gmail.readonly' : ''), login_hint: e, state, include_granted_scopes: 'true' }));
}
/** Dipanggil sekali saat halaman dibuka, sebelum membaca hash untuk navigasi. */
export async function kembali() {
  const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') || !(h.has('access_token') || h.has('error'))) { cek(); return null; }
  const s = kv.get('state'); kv.set('state', null); history.replaceState(null, '', location.pathname + (s?.h && !/access_token/.test(s.h) ? s.h : '#drive'));
  const mau = kv.get('emailBaru', ''); kv.set('emailBaru', null);
  if (!s || s.v !== h.get('state')) { cek(); return { err: 'Login tidak dikenali. Coba hubungkan sekali lagi.' }; }
  if (h.has('error')) { cek(); return { err: h.get('error') === 'access_denied' ? 'Izin Google tidak diberikan, jadi Drive belum terhubung.' : 'Google menolak login: ' + h.get('error') }; }
  if (!/drive\.file/.test(h.get('scope') || '')) { cek(); return { err: 'Izin Google Drive belum dicentang. Hubungkan lagi dan centang izinnya.' }; }
  const t = { v: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1e3, s: h.get('scope') };
  let me; try { const r = await fetch(API + '/drive/v3/about?fields=user(emailAddress)', { headers: { Authorization: 'Bearer ' + t.v } }); if (!r.ok) throw 0; me = (await r.json()).user.emailAddress.toLowerCase(); } catch { cek(); return { err: 'Google Drive belum bisa dihubungi. Cek koneksi lalu hubungkan lagi.' }; }
  const n = x => { const [a, b] = x.toLowerCase().split('@'); return /^(gmail|googlemail)\.com$/.test(b) ? a.replace(/\./g, '').replace(/\+.*/, '') + '@g' : a + '@' + b; };
  if (n(me) !== n(mau)) { cek(); return { err: `Kamu mengisi ${mau}, tapi yang login di Google adalah ${me}. Hubungkan lagi dan pilih akun yang sama.` }; }
  if (email() && n(email()) !== n(me)) lupa(); kv.set('email', me); kv.set('tok', t); set('ok'); return { ok: me };
}
const lupa = () => { ['h:', 'tr:', 'sb', 'sl'].forEach(k => kv.keys(k).forEach(x => kv.set(x, null))); kv.set('syncAt', null); S.at = null; ids.clear(); };
export function putus() { const t = tok(); if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST' }).catch(() => {}); kv.set('tok', null); kv.set('email', null); kv.set('surat', null); lupa(); set('off'); }

// ---- panggilan Drive ----
class Err extends Error { constructor(m, c) { super(m); this.code = c; } }
async function api(url, o = {}, mentah) {
  const t = tok(); if (!t) throw new Err('login', 401); let r;
  for (let i = 0; ; i++) {
    try { r = await fetch(url.startsWith('http') ? url : API + url, { ...o, headers: { Authorization: 'Bearer ' + t, ...o.headers } }); } catch { throw new Err('Tidak ada koneksi internet.', 0); }
    if (r.ok) break; const j = await r.clone().json().catch(() => ({})), alasan = j.error?.errors?.[0]?.reason || '';
    if (r.status === 401) { kv.set('tok', null); throw new Err('login', 401); }
    if (i < 3 && (r.status === 429 || r.status >= 500 || /rateLimit/i.test(alasan) && alasan !== 'sharingRateLimitExceeded')) { await new Promise(a => setTimeout(a, 800 * 2 ** i)); continue; }
    throw new Err({ storageQuotaExceeded: 'Penyimpanan Google Drive penuh.', sharingRateLimitExceeded: 'Batas kirim email Google hari ini sudah habis.', accessNotConfigured: 'Google Drive API belum diaktifkan di Google Cloud.' }[alasan] || j.error?.message || 'Google Drive menjawab kode ' + r.status, r.status);
  }
  return mentah ? r : r.status === 204 ? null : r.json();
}
export const panggil = api;
/** Ubah berkas lama lewat Drive pengguna: unggah sebagai dokumen Google, unduh hasilnya, lalu hapus. */
export async function ubahDrive(b, mime, jadi) {
  const T = { docx: DOC, xlsx: SHEET, pptx: 'application/vnd.google-apps.presentation' }[jadi], bd = 'cp' + uid(), f = await api('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body: new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: 'Konversi sementara', mimeType: T })}\r\n--${bd}\r\nContent-Type: ${mime}\r\n\r\n`, b, `\r\n--${bd}--`]) });
  try { return await (await api(`/drive/v3/files/${f.id}/export?mimeType=${encodeURIComponent(MIME[jadi])}`, {}, true)).blob(); } finally { api('/drive/v3/files/' + f.id, { method: 'DELETE' }).catch(() => {}); }
}
const ids = new Map(), F = 'fields=id,webViewLink', J = { 'Content-Type': 'application/json; charset=UTF-8' };
async function cari(key) { if (ids.has(key)) return ids.get(key); const r = await api('/drive/v3/files?' + new URLSearchParams({ q: `appProperties has { key='cp' and value='${key.replace(/'/g, "\\'")}' } and trashed=false`, fields: 'files(id,webViewLink)', orderBy: 'createdTime', pageSize: '1' })); const f = r.files[0] || null; if (f) ids.set(key, f); return f; }
async function map(key, nama, parent) { const f = await cari(key); if (f) { if (kv.get('h:n' + key) !== nama) { await api(`/drive/v3/files/${f.id}?${F}`, { method: 'PATCH', headers: J, body: JSON.stringify({ name: nama }) }); kv.set('h:n' + key, nama); } return f; } const n = await api('/drive/v3/files?' + F, { method: 'POST', headers: J, body: JSON.stringify({ name: nama, mimeType: DIR, parents: parent ? [parent] : undefined, appProperties: { cp: key } }) }); ids.set(key, n); kv.set('h:n' + key, nama); return n; }
async function taruh(key, nama, parent, body, mime, jadi, ulang) {
  const f = await cari(key), b = body instanceof Blob ? body : new Blob([body], { type: mime }), meta = f ? { name: nama } : { name: nama, parents: [parent], appProperties: { cp: key }, ...(jadi ? { mimeType: jadi } : {}) }, path = '/upload/drive/v3/files' + (f ? '/' + f.id : ''), m = f ? 'PATCH' : 'POST';
  try {
    let r;
    if (b.size > 45e5) { const s = await api(`${path}?uploadType=resumable&${F}`, { method: m, headers: { ...J, 'X-Upload-Content-Type': mime }, body: JSON.stringify(meta) }, true); r = await api(s.headers.get('Location'), { method: 'PUT', headers: { 'Content-Type': mime }, body: b }); }
    else { const bd = 'cp' + uid(); r = await api(`${path}?uploadType=multipart&${F}`, { method: m, headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body: new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: ${mime}\r\n\r\n`, b, `\r\n--${bd}--`]) }); }
    ids.set(key, r); return r;
  } catch (e) { if (e.code === 404 && f && !ulang) { ids.delete(key); return taruh(key, nama, parent, body, mime, jadi, true); } throw e; }
}
export const ambil = async id => (await api(`/drive/v3/files/${encodeURIComponent(id)}?alt=media`, {}, true)).blob();
L.pakaiDrive(async id => tok() ? ambil(id) : null);
const sampah = id => api(`/drive/v3/files/${id}`, { method: 'PATCH', headers: J, body: '{"trashed":true}' }).catch(e => { if (e.code !== 404 && e.code !== 403) throw e; });
const akar = () => map('akar', 'Catatan Project');
const mapP = async p => map('p:' + p.id, `${p.nama} - ${p.lokasi}`, (await akar()).id);
const sidik = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = a * 33 ^ c; b = b * 31 + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length; };

// ---- sinkronisasi ----
const dikirim = () => semua().filter(x => !x.demo).sort((a, b) => a.id < b.id ? -1 : 1), beda = x => sidik(JSON.stringify(x)); let jalan = null, lagi = false, tm;
export function sinkron(paksa) { if (jalan) { lagi = true; return jalan; } if (!email() || !tok()) { cek(); return Promise.resolve(false); } jalan = kerja(paksa).catch(e => { e.code === 401 ? set('login') : set('err', e.message); return false; }).finally(() => { jalan = null; if (lagi) { lagi = false; nanti(); } }); return jalan; }
const nanti = () => { clearTimeout(tm); tm = setTimeout(() => sinkron(), 4e3); };
async function data() {
  const a = await akar(); const f = await cari('data'); let jauh = null;
  if (f) { try { jauh = JSON.parse(await (await ambil(f.id)).text()); } catch (e) { if (e.code === 404) ids.delete('data'); else if (e.code != null) throw e; else throw Error('Berkas data di Drive rusak. Pulihkan versi lamanya dari Google Drive, lalu coba lagi.'); } if (jauh) await gabung(jauh.items); }
  const l = dikirim(); if (!jauh || beda(jauh.items) !== beda(l)) await taruh('data', 'data-aplikasi (jangan dihapus).json', a.id, JSON.stringify({ app: 'catatan-project', v: 1, items: l }), 'application/json');
}
async function kerja(paksa) {
  set('busy', 'Menyamakan data'); if (paksa) lupa(); await data(); let ubahan = false;
  // format laporan milik pengguna
  for (const t of all('tpl')) if (!t.drive && !t.demo) { const b = await blob.get(t.id); if (b) { const r = await taruh('t:' + t.id, t.nama, (await map('format', 'Format laporan', (await akar()).id)).id, b, MIME[t.kind]); await simpan({ ...get(t.id), drive: r.id }, 'drive'); ubahan = true; } }
  for (const p of projects().filter(p => !p.demo)) {
    const ff = foto(p.id), belum = ff.filter(f => !f.drive); let n = 0, dirF;
    const folderFoto = async d => { dirF ||= (await map('pf:' + p.id, 'Foto', (await mapP(p)).id)).id; return d ? (await map(`pf:${p.id}:${d}`, d, dirF)).id : dirF; };
    for (const f of ff) {
      const nm = `${f.d}${f.jam ? ' ' + f.jam.replace(':', '.') : ''} ${(f.ket || 'foto').replace(/[\\/:*?"<>|\n]+/g, ' ').slice(0, 70)}.jpg`;
      if (!f.drive) { const b = await blob.get(f.id); if (!b) continue; set('busy', `Mengirim foto ${++n} dari ${belum.length}`); const r = await taruh('f:' + f.id, nm, await folderFoto(f.d), b, 'image/jpeg'); kv.set('h:f' + f.id, nm); if (get(f.id)) { await simpan({ ...get(f.id), drive: r.id }, 'drive'); ubahan = true; } }
      else if (kv.get('h:f' + f.id) !== nm) { await api(`/drive/v3/files/${f.drive}?${F}`, { method: 'PATCH', headers: J, body: JSON.stringify({ name: nm, description: f.ket || '' }) }).catch(e => { if (e.code !== 404) throw e; }); kv.set('h:f' + f.id, nm); }
    }
    // satu Excel foto per hari
    const hari = new Set([...foto(p.id).map(f => f.d), ...kv.keys(`h:x${p.id}:`).map(k => k.split(':').pop())]);
    for (const d of hari) {
      const l = foto(p.id, d), k = `h:x${p.id}:${d}`, s = beda([p.nama, p.lokasi, l.map(f => [f.id, f.ket, f.jam, f.k])]); if (kv.get(k) === s) continue;
      if (!l.length) { const x = await cari(`x:${p.id}:${d}`); if (x) { await sampah(x.id); ids.delete(`x:${p.id}:${d}`); } kv.set(k, null); continue; }
      set('busy', `Menyusun Excel foto ${tgl(d)}`); const x = await L.fotoExcel(p, [d]); await taruh(`x:${p.id}:${d}`, x.nama, await folderFoto(), x.blob, MIME.xlsx); if (!x.hilang) kv.set(k, s);
    }
    // PDF nota reimburse
    for (const f of all('nota', p.id)) if (!f.drive) { const b = await blob.get(f.id); if (!b) continue; set('busy', 'Mengirim nota'); const r = await taruh('n:' + f.id, `${f.d} ${f.nama}`, (await map('pn:' + p.id, 'Nota', (await mapP(p)).id)).id, b, 'application/pdf'); if (get(f.id)) { await simpan({ ...get(f.id), drive: r.id }, 'drive'); ubahan = true; } }
    const html = L.docCatatan(p), cs = L.csvUang(p); let k = 'h:d' + p.id, s = sidik(html); if (kv.get(k) !== s) { set('busy', 'Menulis catatan ' + p.nama); await taruh('d:' + p.id, 'Catatan harian - ' + p.nama, (await mapP(p)).id, html, 'text/html', DOC); kv.set(k, s); }
    k = 'h:u' + p.id; s = sidik(cs); if (kv.get(k) !== s) { set('busy', 'Menulis keuangan ' + p.nama); await taruh('u:' + p.id, 'Keuangan - ' + p.nama, (await mapP(p)).id, cs, 'text/csv', SHEET); kv.set(k, s); }
  }
  await reimburse();
  for (const x of semua()) if (x.del && x.drive && ['foto', 'nota', 'tpl'].includes(x.t) && Date.now() - x.u > 6e4 && !kv.get('tr:' + x.id)) { await sampah(x.drive); kv.set('tr:' + x.id, 1); }
  await otomatisKirim(); if (ubahan || all('kirim').length) await data();
  S.at = Date.now(); kv.set('syncAt', S.at); set('ok'); return true;
}
/** Satu Excel untuk semua reimburse, ditulis ulang di berkas yang sama setiap kali isinya berubah. */
async function reimburse(wajib) {
  const l = semuaReim().filter(x => !x.demo), s = beda(l.map(x => [x.id, x.d, x.ket, x.kat, x.n, x.ganti, get(x.pid).nama, get(x.pid).lokasi, bukti(x.id).map(f => [f.id, f.drive])])), k = 'h:reim'; if (kv.get(k) === s && !wajib) return; const ada = await cari('reim'); if (!l.length && !ada) { if (wajib) throw Error('Belum ada reimburse yang bisa disimpan. Data contoh tidak dikirim ke Drive.'); return; }
  if (kv.get(k) === s && ada) return ada; set('busy', 'Menulis Reimburse.xlsx'); const r = await (await import('./buku.js')).bukuReimburse(l), f = await taruh('reim', r.nama, (await akar()).id, r.blob, MIME.xlsx); if (!r.hilang) kv.set(k, s); return f;
}
export async function fileReimburse() { await sinkron(); if (S.st === 'login') throw new Err('login', 401); if (S.st === 'err') throw Error(S.msg); return reimburse(true); }
export async function kirimReimburse(ke) {
  ke = valid(ke); if (!ke.length) throw Error('Isi email penerima yang berbeda dari email Drive kamu. Google tidak mengirim email ke pemilik berkasnya sendiri.');
  const { rp } = await import('./core.js'), f = await fileReimburse(), l = semuaReim().filter(x => !x.demo), b = l.filter(x => !x.ganti), jml = a => rp(a.reduce((n, x) => n + x.n, 0)), pesan = `Daftar reimburse\n\nBelum diganti: ${jml(b)} (${b.length} catatan)\nSudah diganti: ${jml(l.filter(x => x.ganti))}\n\n` + b.slice(0, 20).map(x => `${tgl(x.d, { pendek: 1 })}, ${x.ket || x.kat}, ${rp(x.n)} (${get(x.pid).nama})`).join('\n') + '\n\nFoto bon dan nota ada di lembar Bon dan nota.', gagal = [];
  for (const e of ke) try { await bagi(f.id, e, pesan); } catch (x) { if (x.code === 401 || x.code === 0) throw x; gagal.push(`${e}: ${x.message}`); } if (gagal.length === ke.length) throw Error(gagal[0]); return { ...f, gagal };
}
export const folder = async p => (p ? mapP(p) : akar());

// ---- laporan ke Drive + email ----
/** Google sendiri yang mengirim emailnya, lewat undangan berbagi berkas dengan pesan. */
const bagi = (id, ke, pesan) => api(`/drive/v3/files/${id}/permissions?` + new URLSearchParams({ sendNotificationEmail: String(!!pesan), ...(pesan ? { emailMessage: pesan.slice(0, 2000) } : {}), fields: 'id' }), { method: 'POST', headers: J, body: JSON.stringify({ type: 'user', role: 'reader', emailAddress: ke }) });
export async function simpanLaporan(p, tpl, a, b, bentuk = p?.bentuk) {
  const dir = (await map('lap', 'Laporan', (await akar()).id)).id, tag = uid();
  if (p) { const r = await L.pakaiFormat(p, tpl, a, b, bentuk); return { ...await taruh('l:' + tag, r.nama, dir, r.blob, MIME[r.kind]), nama: r.nama }; }
  const d = L.docResume([a, b]), nama = d.judul; return { ...await taruh('l:' + tag, nama, dir, d.html, 'text/html', DOC), nama };
}
const valid = l => l.filter(e => e.toLowerCase() !== email());
/** bentuk: daftar bentuk file; kosong berarti mengikuti pilihan di project. */
export async function kirim(ke, a, b, p, tpl, bentuk = []) {
  ke = valid(ke); if (!ke.length) throw Error('Isi email penerima yang berbeda dari email Drive kamu. Google tidak mengirim email ke pemilik berkasnya sendiri.');
  const r = resume([a, b], p?.id), L2 = []; for (const k of p && bentuk.length ? bentuk : [undefined]) L2.push(await simpanLaporan(p, tpl, a, b, k)); const f = L2[0], { rp } = await import('./core.js');
  const pesan = `${f.nama}\n\n` + (r.rows.map(x => `${x.p.nama} (${x.p.lokasi})\nDana ${rp(x.masuk)}, keluar ${rp(x.keluar)}${x.reim ? ` (reimburse ${rp(x.reim)})` : ''}, sisa ${rp(x.kum)}\nCatatan ${x.log.length}, foto ${x.foto.length}, sisa pekerjaan ${x.sisaKerja.length}`).join('\n\n') || 'Tidak ada kegiatan pada periode ini.') + (L2.length > 1 ? '\n\nSemua file:\n' + L2.map(x => `${x.nama}\nhttps://drive.google.com/file/d/${x.id}/view`).join('\n') : '');
  const gagal = []; for (const e of ke) try { await bagi(f.id, e, pesan); for (const x of L2.slice(1)) await bagi(x.id, e).catch(y => { if (y.code === 401 || y.code === 0) throw y; return bagi(x.id, e, x.nama); }); } catch (x) { if (x.code === 401 || x.code === 0) throw x; gagal.push(`${e}: ${x.message}`); }
  if (gagal.length === ke.length) throw Error(gagal[0]); return { ...f, gagal };
}
async function otomatisKirim() {
  const m = L.surel(), T = L.jatuhTempo(m); if (!T.length) return;
  for (const [a, b] of T) {
    const r = resume([a, b]), isi = r.rows.filter(x => !x.p.demo && (x.log.length || x.uang.length || x.foto.length || x.selesai.length)), id = `kirim:${m.freq}:${b}`, catat = x => simpan({ id, t: 'kirim', a, b, at: Date.now(), ...x }, 'drive');
    if (!isi.length) { await catat({ kosong: 1 }); continue; }
    set('busy', 'Mengirim laporan ' + tgl(b)); const g = [], ada = new Set(get('set:mail')?.proses?.[id] || []);
    for (const x of isi) { if (ada.has(x.p.id)) continue; const f = await kirim(m.ke, a, b, x.p, L.formatP(x.p), m.bentuk); g.push(...f.gagal); ada.add(x.p.id); await simpan({ ...L.surel(), proses: { [id]: [...ada] } }, 'drive'); }
    await catat({ n: isi.length, ke: m.ke, gagal: g });
  }
}
onChange(src => { if (src === 'user' && tok()) nanti(); });
addEventListener('online', () => sinkron()); document.addEventListener('visibilitychange', () => { if (!document.hidden && tok() && Date.now() - (S.at || 0) > 6e4) sinkron(); else cek(); });
setInterval(() => { cek(); if (tok() && (Date.now() - (S.at || 0) > 3e5 || L.jatuhTempo(L.surel()).length) && !jalan && !document.hidden && S.st !== 'err') sinkron(); }, 6e4);
