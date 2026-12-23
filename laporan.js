// Menyusun isi laporan dari data project: dokumen bawaan, format sendiri, Excel foto, dan kalender.
import { get, foto, kerja, catatan, uang, hitung, reim, arah, resume, nilai, otomatis, tgl, rentang, rp, D, HARI, diff, due, iso, hm, blob, kecilkan, esc, today, BULAN, all, status, STATUS, add, bentrok } from './core.js';
import { terapkan, excelFoto, isianKhusus, baca, tebak } from './format.js';

let ambilJauh = async () => null; export const pakaiDrive = f => ambilJauh = f;
/** Foto/berkas dari perangkat; kalau dibuat di perangkat lain, ambil dari Drive. */
export async function berkas(x) { let b = await blob.get(x.id); if (!b && x.drive) { b = await ambilJauh(x.drive).catch(() => null); if (b) await blob.put(x.id, b); } return b || null; }
export const umum = () => get('set:umum') || { id: 'set:umum', t: 'set', nama: '', jabatan: '' };
const amanNama = s => s.replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const gambar = async f => { const b = await berkas(f); if (!b) return null; const k = await kecilkan(b, 1000, .8); return { ...k, alt: f.ket || '' }; };
export const perluFoto = p => foto(p.id);

export async function dataLaporan(p, a, b, pakaiGambar) {
  const di = d => d >= a && d <= b, u = uang(p.id), h = hitung(u.filter(x => x.d <= b)), logs = catatan(p.id).filter(x => di(x.d)).reverse(), k = kerja(p.id), o = otomatis(p), g = umum(), satu = a === b;
  const gab = f => logs.filter(x => x[f]).map(x => satu ? x[f] : `${tgl(x.d, { pendek: true, tanpaTahun: true })}: ${x[f]}`).join('\n'), T = (d, x = {}) => ({ text: tgl(d, x), date: d }), N = n => ({ text: rp(n), num: n }), no = i => ({ text: String(i + 1), num: i + 1, polos: 1 }), daftar = l => l.map(x => '• ' + x).join('\n');
  const ff = foto(p.id).filter(x => di(x.d) && (p.struk || x.k !== 'struk')), selesai = k.filter(x => x.done && di(iso(new Date(x.done)))), belum = k.filter(x => !x.done);
  const V = { 'p.nama': p.nama, 'p.lokasi': p.lokasi, 'p.kantor': p.kantor, 'p.catatan': p.ket, 'p.berangkat': T(p.start), 'p.pulang': T(p.end), 'p.durasi': `${diff(p.start, p.end) + 1} hari`, 'p.tgl': satu ? T(a) : { text: rentang(a, b) }, 'p.hari': satu ? HARI[D(a).getDay()] : '', 'p.periode': rentang(a, b), 'p.harike': satu && a >= p.start && a <= p.end ? { text: String(diff(p.start, a) + 1), num: diff(p.start, a) + 1, polos: 1 } : '', 'p.pembuat': g.nama, 'p.jabatan': g.jabatan, 'p.kegiatan': gab('isi'), 'p.kendala': gab('kendala'), 'p.rencana': gab('besok'), 'p.selesai': daftar(selesai.map(x => x.nama)), 'p.belum': daftar(belum.map(x => x.nama)), 'p.jfoto': { text: String(ff.length), num: ff.length, polos: 1 }, 'p.masuk': N(h.masuk), 'p.keluar': N(h.keluar), 'p.sisa': N(h.sisa), 'p.reim': N(h.reim), 'p.reimbelum': N(h.belum), 'p.plus': daftar([...nilai(p.id, 'plus').map(x => x.isi), ...o.plus]), 'p.minus': daftar([...nilai(p.id, 'minus').map(x => x.isi), ...o.minus]) };
  const r = { nilai: f => { const v = f === 'kosong' ? '' : f.startsWith('x:') ? p.x?.[f.slice(2)] : V[f]; return v && typeof v === 'object' ? v : { text: v ?? '' }; }, foto: [], uang: [], log: [], kerja: [], hilang: 0 };
  for (const [i, f] of ff.entries()) { const img = pakaiGambar ? await gambar(f) : null; if (pakaiGambar && !img) r.hilang++; r.foto.push({ 'foto.img': { img }, 'foto.ket': { text: f.ket || (img || !pakaiGambar ? '' : 'Foto belum tersedia') }, 'foto.no': no(i), 'foto.tgl': T(f.d), 'foto.jam': { text: f.jam || '' } }); }
  const urut = u.slice().reverse(); let s = 0; const semuaU = []; for (const x of urut) { s += arah(x); if (di(x.d)) semuaU.push({ j: x.j, reim: reim(x), 'uang.bayar': { text: x.j !== 'out' ? '' : reim(x) ? 'Reimburse' : 'Kantor' }, 'uang.tgl': T(x.d), 'uang.ket': { text: x.ket || x.kat || '' }, 'uang.kat': { text: x.j === 'in' ? 'Dana kantor' : x.j === 'back' ? 'Kembali ke kantor' : x.kat }, 'uang.masuk': x.j === 'in' ? N(x.n) : null, 'uang.keluar': x.j === 'in' ? null : N(x.n), 'uang.saldo': N(s) }); }
  r.uangSemua = semuaU; r.uang = semuaU.filter(x => x.j === 'out'); for (const l of [r.uang]) l.forEach((x, i) => x['uang.no'] = no(i));
  r.log = logs.map((x, i) => ({ 'log.no': no(i), 'log.tgl': T(x.d), 'log.hari': { text: HARI[D(x.d).getDay()] }, 'log.isi': { text: x.isi }, 'log.kendala': { text: x.kendala || '' }, 'log.besok': { text: x.besok || '' } }));
  r.kerja = k.filter(x => !x.done || di(iso(new Date(x.done)))).map((x, i) => ({ 'kerja.no': no(i), 'kerja.nama': { text: x.nama }, 'kerja.due': { text: tgl(x.due.slice(0, 10)) + ' ' + x.due.slice(11, 16), date: x.due.slice(0, 10) }, 'kerja.status': { text: x.done ? 'Selesai' : due(x) < Date.now() ? 'Lewat deadline' : 'Belum selesai' }, 'kerja.ket': { text: x.ket || '' } }));
  return r;
}
export const namaPeriode = (a, b) => a === b ? a : `${a} sd ${b}`;
let _bw; const bawaan = () => _bw ||= (async () => { const r = await fetch('aset/laporan-bawaan.docx'); if (!r.ok) throw Error('Format bawaan belum termuat.'); const b = await r.blob(); return { b, map: tebak(await baca(await b.arrayBuffer(), 'docx')) }; })().catch(e => { _bw = null; throw e; });
/** Format milik pengguna yang dipakai project ini, atau null kalau laporannya dibuatkan otomatis. */
export const formatP = p => { const t = p.tpl && get(p.tpl); return t && !t.del ? t : null; };
/** Bentuk file hasil: pilihan pengguna, atau mengikuti formatnya kalau belum memilih. */
export const bentukP = (p, tpl) => p.bentuk || (tpl ? tpl.kind : p.tpl === 'ppt' ? 'pptx' : 'docx');
export async function pakaiFormat(p, tpl, a, b, bentuk = '') {
  bentuk ||= tpl ? tpl.kind : bentukP(p); const r = await isiFormat(p, tpl, a, b, bentuk); if (bentuk === r.kind) return r;
  const { ubah } = await import('./konversi.js'), x = await ubah(new File([r.blob], r.nama), bentuk); return { ...r, blob: x.blob, nama: x.nama, kind: bentuk };
}
async function isiFormat(p, tpl, a, b, bentuk) {
  if (!tpl && bentuk === 'xlsx') { const r = await (await import('./buku.js')).bukuProject(p, a, b); return { ...r, info: {}, kind: 'xlsx', kosong: [], nama: amanNama(`Laporan ${namaPeriode(a, b)} - ${p.nama}`) + '.xlsx' }; }
  if (!tpl && bentuk === 'pptx') { const r = await (await import('./presentasi.js')).pptProject(p, a, b, p.tema); return { ...r, info: {}, kind: 'pptx', kosong: [], nama: amanNama(`Presentasi ${namaPeriode(a, b)} - ${p.nama}`) + '.pptx' }; }
  const bw = tpl ? null : await bawaan(); tpl ||= { kind: 'docx', map: bw.map }; const f = bw ? bw.b : await berkas(tpl); if (!f) throw Error(`Berkas format "${tpl.nama}" belum ada di perangkat ini. Hubungkan Google Drive, atau upload lagi.`);
  const map = tpl.map || [], d = await dataLaporan(p, a, b, map.some(m => m.f === 'foto.img'));
  if (map.some(m => /^uang\.(masuk|saldo)$/.test(m.f))) d.uang = d.uangSemua.map((x, i) => ({ ...x, 'uang.no': { text: String(i + 1), num: i + 1, polos: 1 } }));
  if (!map.some(m => m.f === 'uang.bayar')) d.uang.forEach(x => { if (x.reim) x['uang.ket'] = { text: x['uang.ket'].text + ' (reimburse)' }; });
  const r = await terapkan(await f.arrayBuffer(), tpl.kind, map, d);
  return { ...r, kind: tpl.kind, hilang: d.hilang, nama: amanNama(`Laporan ${namaPeriode(a, b)} - ${p.nama}`) + '.' + tpl.kind, kosong: isianKhusus(map).filter(k => !p.x?.[k]) };
}
export async function fotoExcel(p, days) {
  const L = []; let hilang = 0;
  for (const d of days) { const ff = foto(p.id, d), l = []; for (const [i, f] of ff.entries()) { const img = await gambar(f); if (!img) hilang++; l.push({ no: i + 1, jam: f.jam, jenis: f.k === 'struk' ? 'Struk' : 'Kegiatan', ket: f.ket, img }); } if (l.length) L.push({ nama: d, judul: `Foto project: ${p.nama}`, sub: `${tgl(d, { hari: 1 })} · ${p.lokasi} · ${l.length} foto`, foto: l }); }
  if (!L.length) throw Error('Belum ada foto untuk dijadikan Excel.');
  return { blob: await excelFoto(L), hilang, nama: amanNama(`Foto ${days.length === 1 ? days[0] : 'semua hari'} - ${p.nama}`) + '.xlsx' };
}

// ---- dokumen bawaan (HTML, diubah Drive menjadi Google Docs) ----
const br = s => esc(s).replace(/\n/g, '<br>'), ul = (l, k = 'Belum ada.') => l.length ? `<ul>${l.map(x => `<li>${br(x)}</li>`).join('')}</ul>` : `<p>${k}</p>`;
const tb = (h, rows) => `<table border="1" cellpadding="6" style="border-collapse:collapse;width:100%"><tr>${h.map(x => `<th align="left" style="background:#14274e;color:#ffffff">${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${br(x)}</td>`).join('')}</tr>`).join('')}</table>`;
const bungkus = (j, b) => `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(j)}</title></head><body style="font-family:Arial,sans-serif;color:#141414">${b}</body></html>`;
export const linkFoto = f => f.drive ? `https://drive.google.com/file/d/${encodeURIComponent(f.drive)}/view` : '';
const daftarFoto = l => l.length ? `<ol>${l.map(f => `<li>${esc(f.ket || 'Tanpa keterangan')}${f.drive ? ` (<a href="${linkFoto(f)}">lihat foto</a>)` : ''}</li>`).join('')}</ol>` : '';
export function docCatatan(p) {
  const L = catatan(p.id).slice().reverse(), hari = [...new Set([...L.map(x => x.d), ...foto(p.id).map(x => x.d)])].sort();
  return bungkus(p.nama, `<h1>${esc(p.nama)}</h1><p>${esc(p.lokasi)}<br>Berangkat ${tgl(p.start)}, pulang ${tgl(p.end)}${p.kantor ? '<br>' + esc(p.kantor) : ''}</p>${p.ket ? `<p>${br(p.ket)}</p>` : ''}<h2>Catatan harian</h2>` + (hari.map(d => `<h3>${tgl(d, { hari: 1 })}</h3>` + L.filter(x => x.d === d).map(x => `<p>${br(x.isi)}</p>${x.kendala ? `<p><b>Kendala:</b> ${br(x.kendala)}</p>` : ''}${x.besok ? `<p><b>Rencana berikutnya:</b> ${br(x.besok)}</p>` : ''}`).join('') + daftarFoto(foto(p.id, d))).join('') || '<p>Belum ada catatan.</p>') + `<h2>Kelebihan</h2>${ul([...nilai(p.id, 'plus').map(x => x.isi), ...otomatis(p).plus])}<h2>Kelemahan</h2>${ul([...nilai(p.id, 'minus').map(x => x.isi), ...otomatis(p).minus])}<h2>Pekerjaan</h2>` + (kerja(p.id).length ? tb(['Pekerjaan', 'Deadline', 'Status'], kerja(p.id).map(x => [x.nama, tgl(x.due.slice(0, 10)) + ' ' + x.due.slice(11, 16), x.done ? 'Selesai ' + tgl(iso(new Date(x.done))) : 'Belum selesai'])) : '<p>Belum ada pekerjaan.</p>'));
}
export const namaPer = per => Array.isArray(per) ? rentang(...per) : per.length === 4 ? per : BULAN[+per.slice(5) - 1] + ' ' + per.slice(0, 4);
export function docResume(per, pid, judul = 'Resume project') {
  const r = resume(per, pid), J = `${judul} ${namaPer(per)}`;
  return { judul: J, html: bungkus(J, `<h1>${esc(J)}</h1><p>Dana dari kantor: <b>${rp(r.masuk)}</b><br>Pengeluaran: <b>${rp(r.keluar)}</b>${r.reim ? `, termasuk reimburse <b>${rp(r.reim)}</b> (belum diganti ${rp(r.belum)})` : ''}${r.balik ? `<br>Dikembalikan ke kantor: <b>${rp(r.balik)}</b>` : ''}<br>Sisa dana per ${tgl(r.b)}: <b>${rp(r.kum)}</b><br>Pekerjaan selesai: <b>${r.selesai}</b>, belum selesai: <b>${r.sisaKerja}</b></p>` + (r.rows.length ? tb(['Project', 'Tempat', 'Hari', 'Dana', 'Keluar', 'Sisa'], r.rows.map(x => [x.p.nama, x.p.lokasi, String(x.hari), rp(x.masuk), rp(x.keluar), rp(x.kum)])) : '<p>Tidak ada kegiatan project pada periode ini.</p>') + r.rows.map(x => { const o = otomatis(x.p); return `<h2>${esc(x.p.nama)}</h2>${x.log.slice().reverse().map(l => `<p><b>${tgl(l.d, { hari: 1 })}</b><br>${br(l.isi)}${l.kendala ? `<br>Kendala: ${br(l.kendala)}` : ''}${l.besok ? `<br>Rencana berikutnya: ${br(l.besok)}` : ''}</p>`).join('')}${x.foto.length ? `<h3>Foto</h3>${daftarFoto(x.foto)}` : ''}${x.uang.length ? `<h3>Keuangan</h3>${tb(['Tanggal', 'Uraian', 'Masuk', 'Keluar'], x.uang.slice().reverse().map(u => [tgl(u.d, { pendek: 1 }), (u.ket || u.kat || '') + (reim(u) ? ' (reimburse)' : ''), u.j === 'in' ? rp(u.n) : '', u.j === 'in' ? '' : rp(u.n)]))}` : ''}<h3>Kelebihan</h3>${ul([...nilai(x.p.id, 'plus').map(n => n.isi), ...o.plus])}<h3>Kelemahan</h3>${ul([...nilai(x.p.id, 'minus').map(n => n.isi), ...o.minus])}<h3>Sisa pekerjaan</h3>${ul(x.sisaKerja.map(k => `${k.nama} (deadline ${tgl(k.due.slice(0, 10))} ${k.due.slice(11, 16)})`), 'Tidak ada.')}`; }).join('')) };
}
const cs = v => typeof v === 'number' ? String(v) : '"' + String(v ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
export const csv = rows => '\ufeff' + rows.map(r => r.map(cs).join(',')).join('\r\n');
export function csvUang(p) { const u = uang(p.id).slice().reverse(), h = hitung(u); let s = 0; return csv([['Project', p.nama], ['Tempat', p.lokasi], ['Berangkat', p.start, 'Pulang', p.end], ['Dana dari kantor', h.masuk], ['Pengeluaran', h.keluar], ...(h.reim ? [['Di antaranya reimburse', h.reim], ['Reimburse belum diganti', h.belum]] : []), ['Dikembalikan ke kantor', h.balik], ['Sisa dana', h.sisa], [], ['Tanggal', 'Uraian', 'Kategori', 'Masuk', 'Keluar', 'Saldo', 'Dibayar'], ...u.map(x => { s += arah(x); return [x.d, x.ket || '', x.j === 'in' ? 'Dana kantor' : x.j === 'back' ? 'Kembali ke kantor' : x.kat, x.j === 'in' ? x.n : '', x.j === 'in' ? '' : x.n, s, x.j !== 'out' ? '' : !reim(x) ? 'Kantor' : x.ganti ? 'Reimburse, sudah diganti' : 'Reimburse, belum diganti']; })]); }
export function csvResume(per) { const r = resume(per); return csv([['Resume', namaPer(per)], [], ['Project', 'Tempat', 'Berangkat', 'Pulang', 'Status', 'Hari dalam periode', 'Dana masuk', 'Pengeluaran', 'Di antaranya reimburse', 'Reimburse belum diganti', 'Dikembalikan', 'Sisa dana', 'Pekerjaan selesai', 'Sisa pekerjaan', 'Kelebihan', 'Kelemahan'], ...r.rows.map(x => { const o = otomatis(x.p); return [x.p.nama, x.p.lokasi, x.p.start, x.p.end, STATUS[status(x.p)], x.hari, x.masuk, x.keluar, x.reim, x.belum, x.balik, x.kum, x.selesai.length, x.sisaKerja.length, [...nilai(x.p.id, 'plus').map(n => n.isi), ...o.plus].join('; '), [...nilai(x.p.id, 'minus').map(n => n.isi), ...o.minus].join('; ')]; }), ['Total', '', '', '', '', r.hari, r.masuk, r.keluar, r.reim, r.belum, r.balik, r.kum, r.selesai, r.sisaKerja, '', '']]); }

// ---- alarm di kalender HP ----
const it = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'), lok = d => iso(d).replace(/-/g, '') + 'T' + hm(d).replace(':', '') + '00';
const lipat = l => { const r = []; let s = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { r.push(s); s = ' '; n = 1; } s += c; n += b; } r.push(s); return r.join('\r\n'); };
const cap = () => 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), polos = d => d.replace(/-/g, ''), alarmI = (teks, kapan) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + it(teks), 'TRIGGER:' + kapan, 'END:VALARM'];
const berkasI = l => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Catatan Project//ID', ...l, 'END:VCALENDAR'].map(lipat).join('\r\n') + '\r\n';
const icsKerja = t => { const p = get(t.pid), d = new Date(t.due), e = new Date(+d + 18e5); return ['BEGIN:VEVENT', `UID:${t.id}@catatan-project`, cap(), 'DTSTART:' + lok(d), 'DTEND:' + lok(e), 'SUMMARY:' + it('Deadline: ' + t.nama), 'DESCRIPTION:' + it([p?.nama, t.ket].filter(Boolean).join('\n')), 'LOCATION:' + it(p?.lokasi || ''), ...[...new Set([t.lead || 0, 0])].flatMap(m => alarmI(t.nama, `-PT${m}M`)), 'END:VEVENT']; };
const icsHari = (id, a, b, judul, ket, tempat, alarm = []) => ['BEGIN:VEVENT', `UID:${id}@catatan-project`, cap(), 'DTSTART;VALUE=DATE:' + polos(a), 'DTEND;VALUE=DATE:' + polos(add(b, 1)), 'SUMMARY:' + it(judul), 'DESCRIPTION:' + it(ket || ''), 'LOCATION:' + it(tempat || ''), 'TRANSP:TRANSPARENT', ...alarm, 'END:VEVENT'];
export const ics = l => berkasI(l.flatMap(icsKerja));
/** Project, cuti, dan deadline dalam satu berkas kalender. */
export const icsJadwal = (P, C, K) => berkasI([...P.flatMap(p => icsHari(p.id, p.start, p.end, 'Project: ' + p.nama, p.ket, p.lokasi, alarmI('Berangkat besok: ' + p.nama, '-PT15H'))), ...C.flatMap(c => icsHari(c.id, c.a, c.b, c.j, c.ket, '', bentrok(c).length ? alarmI('Beri tahu kantor soal cuti', `-P${c.lead ?? 14}D`) : [])), ...K.flatMap(icsKerja)]);
export const gcalCuti = c => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: c.j, dates: polos(c.a) + '/' + polos(add(c.b, 1)), details: c.ket || '' });
export const gcal = t => { const p = get(t.pid), d = new Date(t.due); return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Deadline: ' + t.nama, dates: lok(d) + '/' + lok(new Date(+d + 18e5)), details: [p?.nama, t.ket].filter(Boolean).join('\n'), location: p?.lokasi || '' }); };

// ---- kontak ----
/** Nomor lokal 08… menjadi 628…; nomor luar negeri ditulis dengan +. */
export const nomorWa = s => { s = String(s || '').trim(); const luar = /^(\+|00)/.test(s); let d = s.replace(/\D/g, ''); if (!d) return ''; if (s.startsWith('00')) d = d.slice(2); else if (!luar) d = d[0] === '0' ? '62' + d.slice(1) : d[0] === '8' ? '62' + d : d; d = d.replace(/^620/, '62'); return d.length >= 9 && d.length <= 15 ? d : ''; };
export const linkWa = (wa, teks) => `https://wa.me/${nomorWa(wa)}${teks ? '?text=' + encodeURIComponent(teks) : ''}`;
export const pesanProject = p => { const h = hitung(uang(p.id)), k = kerja(p.id), s = k.filter(x => !x.done), l = catatan(p.id)[0]; return [`*${p.nama}*`, `${p.lokasi}, ${rentang(p.start, p.end)}`, '', ...(l ? [`Kegiatan ${tgl(l.d)}:`, l.isi, ...(l.kendala ? ['Kendala: ' + l.kendala] : []), ''] : []), `Dana ${rp(h.masuk)}, terpakai ${rp(h.pakai)}, sisa ${rp(h.sisa)}`, ...(h.belum ? [`Reimburse belum diganti ${rp(h.belum)}`] : []), s.length ? `Sisa pekerjaan (${s.length}):\n` + s.slice(0, 8).map(x => `- ${x.nama}, deadline ${tgl(x.due.slice(0, 10))}`).join('\n') : 'Tidak ada pekerjaan yang tersisa.'].join('\n'); };

// ---- jadwal email ----
export const surel = () => get('set:mail') || { id: 'set:mail', t: 'set', on: 0, ke: [], freq: 'hari', jam: '20:00', sejak: today() };
/** Periode laporan yang sudah waktunya dikirim dan belum pernah terkirim. */
export function jatuhTempo(m, now = new Date()) {
  if (!m.on || !m.ke.length) return []; const r = [], t = iso(now), siap = d => d < t || (d === t && hm(now) >= m.jam);
  const w = d => { const x = new Date(d); x.setDate(x.getDate() + (7 - x.getDay()) % 7); return iso(x); };
  let d = D(m.sejak); for (let i = 0; i < 800; i++) {
    const s = iso(d); let a = s, b = s; if (m.freq === 'minggu') { b = w(d); const x = D(b); x.setDate(x.getDate() - 6); a = iso(x); } else if (m.freq === 'bulan') { a = s.slice(0, 7) + '-01'; b = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }
    if (!siap(b)) break; r.push([a, b]); d = D(b); d.setDate(d.getDate() + 1);
  }
  return r.filter(([a, b]) => !get(`kirim:${m.freq}:${b}`)).slice(m.freq === 'hari' ? -7 : -2);
}
export { all };
