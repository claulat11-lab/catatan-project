// Tab Kalender dan tab Cuti. Keduanya membaca data yang sama, jadi cuti langsung terlihat di kalender.
import { $, esc, rp, uid, BULAN, HARI, iso, today, D, add, diff, tgl, rentang, hariHari, simpan, get, all, projects, status, uang, hitung, due, kerja, catatan, foto, resume, cuti, cutiDi, projectDi, bentrok, perluTahu, batasTahu, tanggalKosong } from './core.js';
import * as L from './laporan.js';

const JENIS = ['Cuti tahunan', 'Cuti sakit', 'Izin', 'Lainnya'], INGAT = [[3, '3 hari sebelumnya'], [7, '1 minggu sebelumnya'], [14, '2 minggu sebelumnya'], [30, '1 bulan sebelumnya']];
const LAJUR = 3, hariN = (a, b) => diff(a, b) + 1, potong = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const lagi = d => { const n = diff(today(), d); return n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : n === -1 ? 'Kemarin' : n > 0 ? `${n} hari lagi` : `${-n} hari lalu`; };
const namaP = l => l.map(p => `<a href="#p-${p.id}">${esc(p.nama)}</a> (${rentang(p.start, p.end)})`).join(', ');

export default ({ U, ik, ikb, btn, bulat, kosong, fld, buatForm, toast, render }) => {
  U.bln ||= today().slice(0, 7); U.tglK ||= today(); U.fc = {};
  // Warna mengikuti urutan project dibuat, jadi tidak berubah saat ada project baru.
  const warnaP = () => { const w = {}; projects().sort((a, b) => (a.c || 0) - (b.c || 0)).forEach((p, i) => w[p.id] = 'w' + [0, 4, 3, 1][i % 4]); return w; };
  const kotakTgl = (d, k = '') => `<span class="ktgl ${k}"><b>${D(d).getDate()}</b>${BULAN[D(d).getMonth()].slice(0, 3)}</span>`;

  // ---- isi satu hari ----
  function isiHari(d) {
    const P = projectDi(d, d), l = all('log').filter(x => x.d === d && get(x.pid)), f = all('foto').filter(x => x.d === d && x.k !== 'struk' && get(x.pid)), u = projects().map(p => [p, uang(p.id).filter(x => x.d === d && x.j === 'out')]).filter(x => x[1].length), k = all('kerja').filter(x => get(x.pid));
    return { P, C: cutiDi(d, d), l, f, u, tempo: k.filter(x => !x.done && x.due.slice(0, 10) === d), beres: k.filter(x => x.done && iso(new Date(x.done)) === d), rencana: all('log').filter(x => x.besok && add(x.d, 1) === d && get(x.pid)) };
  }
  const adaIsi = h => h.l.length || h.f.length || h.u.length || h.beres.length;
  /** Ringkasan pendek satu hari yang sudah berjalan. */
  const intiHari = h => [h.f.length && `${h.f.length} foto`, h.u.length && `keluar ${rp(h.u.flatMap(x => x[1]).reduce((a, x) => a + x.n, 0))}`, h.beres.length && `${h.beres.length} pekerjaan selesai`].filter(Boolean).join(', ');

  // ---- kalender ----
  function petak(bln) {
    const a = bln + '-01', z = iso(new Date(+bln.slice(0, 4), +bln.slice(5), 0)), w = warnaP(), t = today(), mg = [];
    const acara = [...cuti().map(c => ({ a: c.a, b: c.b, nama: perluTahu(c).length ? 'Cuti, bentrok' : 'Cuti', k: perluTahu(c).length ? 'cutiB btr' : 'cutiB', u: 0 })), ...projects().map(p => ({ a: p.start, b: p.end, nama: p.nama, k: w[p.id], u: 1 }))];
    for (let s = add(a, -D(a).getDay()); s <= z; s = add(s, 7)) {
      const e = add(s, 6), lajur = [], ev = acara.filter(x => x.a <= e && x.b >= s).sort((x, y) => x.u - y.u || x.a.localeCompare(y.a) || y.b.localeCompare(x.b));
      for (const x of ev) { let i = lajur.findIndex(l => l < x.a); if (i < 0) i = lajur.length; lajur[i] = x.b; x.l = i; }
      const n = Math.min(LAJUR, Math.max(1, lajur.length));
      const hari = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = add(s, i), h = isiHari(d), lebih = ev.filter(x => x.l >= LAJUR && x.a <= d && x.b >= d).length;
        const ket = [tgl(d, { hari: 1 }), ...h.C.map(c => 'cuti' + (perluTahu(c).length ? ', bentrok dengan project' : '')), ...h.P.map(p => 'project ' + p.nama), h.tempo.length && `${h.tempo.length} deadline`, adaIsi(h) && 'ada kegiatan tercatat'].filter(Boolean).join(', ');
        return `<button type="button" class="hk${d.slice(0, 7) !== bln ? ' luar' : ''}${d === t ? ' kini' : ''}${d === U.tglK ? ' pilih1' : ''}${i ? '' : ' mgg'}" style="grid-column:${i + 1}" data-act="hariK" data-d="${d}" aria-pressed="${d === U.tglK}" aria-label="${esc(ket)}"><b>${D(d).getDate()}</b><span class="tt">${h.tempo.length ? '<i class="dl"></i>' : ''}${adaIsi(h) ? '<i class="ct"></i>' : ''}${lebih ? `<small>+${lebih}</small>` : ''}</span></button>`; }).join('');
      const bar = ev.filter(x => x.l < LAJUR).map(x => { const m = x.a < s ? 0 : diff(s, x.a), k = x.b > e ? 6 : diff(s, x.b); return `<span class="bar ${x.k}${x.a >= s ? ' awalB' : ''}${x.b <= e ? ' akhirB' : ''}" style="grid-column:${m + 1}/${k + 2};grid-row:${x.l + 2}" aria-hidden="true">${esc(x.nama)}</span>`; }).join('');
      mg.push(`<div class="mg" style="--n:${n}">${hari}${bar}</div>`);
    }
    return `<div class="kal"><div class="mg kepalaH" aria-hidden="true">${HARI.map(h => `<span>${h.slice(0, 3)}</span>`).join('')}</div>${mg.join('')}</div><p class="legK"><span><i class="w0"></i>Project</span><span><i class="cutiB"></i>Cuti</span><span><i class="dl"></i>Deadline</span><span><i class="ct"></i>Ada kegiatan</span></p>`;
  }
  function kartuHari(d) {
    const h = isiHari(d), w = warnaP(), t = today(), p = h.P.find(x => status(x) === 'jalan') || h.P[0], di = x => h.P.length > 1 || !h.P.some(y => y.id === x.pid) ? esc(get(x.pid).nama) : '';
    const baris = (i, wr, judul, ket, act, id) => `<li>${bulat(i, wr)}${act ? `<button type="button" class="isiK" data-act="${act}" data-id="${id}">` : id ? `<a class="isiK" href="#${id}">` : '<span class="isiK">'}<b>${judul}</b>${ket ? `<span>${ket}</span>` : ''}${act ? '</button>' : id ? '</a>' : '</span>'}</li>`;
    const lakukan = [...h.l.map(x => baris('pena', 0, esc(potong(x.isi, 170)), [x.kendala && 'Kendala: ' + esc(potong(x.kendala, 90)), di(x)].filter(Boolean).join('<br>'), 'u-log', x.id)), ...h.beres.map(x => baris('cek', 2, esc(x.nama), ['Pekerjaan selesai', di(x)].filter(Boolean).join(', '), 'u-kerja', x.id)), ...h.u.map(([q, l]) => baris('dompet', 1, 'Pengeluaran ' + rp(l.reduce((a, x) => a + x.n, 0)), esc(potong(l.map(x => x.ket || x.kat).join(', '), 90)) + (h.P.length > 1 || !h.P.includes(q) ? '<br>' + esc(q.nama) : ''), '', `p-${q.id}-keuangan`)), ...[...new Set(h.f.map(x => x.pid))].map(i => baris('kamera', 2, `${h.f.filter(x => x.pid === i).length} foto`, esc(potong(h.f.filter(x => x.pid === i).map(x => x.ket).filter(Boolean).join(', '), 90)), '', `p-${i}-foto`))];
    const rencana = [...h.tempo.map(x => baris('jam', 1, esc(x.nama), [`Deadline jam ${x.due.slice(11)}`, di(x)].filter(Boolean).join(', '), 'u-kerja', x.id)), ...h.rencana.map(x => baris('kalender', 4, esc(potong(x.besok, 120)), `Rencana dari catatan ${tgl(x.d, { tanpaTahun: 1 })}`, 'u-log', x.id))];
    return `<section class="hariK" id="hariK"><h2>${tgl(d, { hari: 1 })}</h2>${d === t || Math.abs(diff(t, d)) < 60 ? `<p class="redup">${lagi(d)}</p>` : ''}
${h.C.length || h.P.length ? `<ul class="daftar">${h.C.map(c => baris('cuti', 2, esc(c.j), perluTahu(c).length ? `<em class="awas">Bentrok dengan ${esc(perluTahu(c).map(x => x.nama).join(', '))}</em>` : `${rentang(c.a, c.b)}${c.ket ? ', ' + esc(c.ket) : ''}`, '', 'cuti')).join('')}${h.P.map(x => `<li><span class="bulat ${w[x.id]}" aria-hidden="true">${ik('project')}</span><a class="isiK" href="#p-${x.id}"><b>${esc(x.nama)}</b><span>${esc(x.lokasi)}\u00a0· ${d === x.start ? 'Berangkat' : d === x.end ? 'Pulang' : `Hari ke-${diff(x.start, d) + 1} dari ${hariN(x.start, x.end)}`}</span></a></li>`).join('')}</ul>` : ''}
${lakukan.length ? `<h3>Yang dilakukan</h3><ul class="daftar">${lakukan.join('')}</ul>` : ''}${rencana.length ? `<h3>Rencana</h3><ul class="daftar">${rencana.join('')}</ul>` : ''}
${h.C.length || h.P.length || lakukan.length || rencana.length ? '' : kosong(d < t ? 'Tidak ada kegiatan yang tercatat di hari ini.' : 'Belum ada rencana di tanggal ini.')}
<div class="aksi">${p && d <= t ? btn(ik('plus') + 'Catatan', 'hr-log', { p: p.id, d }) : ''}${projects().length && d >= t ? btn(ik('plus') + 'Pekerjaan', 'hr-kerja', { p: p?.id || '', d }) : ''}${d >= t ? btn(ik('plus') + 'Cuti', 'hr-cuti', { d }) + btn(ik('plus') + 'Project', 'hr-project', { d }) : ''}</div></section>`;
  }
  /** Semua yang akan datang, dari yang paling dekat. Pekerjaan yang terlambat ikut di atas. */
  function berikut() {
    const t = today(), r = [];
    for (const p of projects()) { if (p.start > t) r.push({ d: p.start, j: 'Berangkat: ' + p.nama, k: esc(p.lokasi), h: `p-${p.id}`, w: 'pj' }); if (p.end >= t) r.push({ d: p.end, j: 'Pulang: ' + p.nama, k: esc(p.lokasi), h: `p-${p.id}`, w: 'pj' }); }
    for (const x of all('kerja')) if (!x.done && get(x.pid)) r.push({ d: x.due.slice(0, 10), j: x.nama, k: `Deadline jam ${x.due.slice(11)}\u00a0· ${esc(get(x.pid).nama)}`, act: 'u-kerja', id: x.id, w: due(x) < Date.now() ? 'telat' : 'dl', telat: due(x) < Date.now() });
    for (const c of cuti()) if (c.b >= t) { r.push({ d: c.a < t ? t : c.a, j: c.j, k: `${rentang(c.a, c.b)}, ${hariN(c.a, c.b)} hari`, h: 'cuti', w: 'ct' }); if (perluTahu(c).length) { const b = batasTahu(c); r.push({ d: b < t ? t : b, j: 'Beri tahu kantor soal cuti', k: `Bentrok dengan ${esc(perluTahu(c).map(x => x.nama).join(', '))}`, h: 'cuti', w: 'telat' }); } }
    return r.sort((a, b) => a.d.localeCompare(b.d));
  }
  const barisA = x => `<li>${kotakTgl(x.d, x.w)}${x.act ? `<button type="button" class="isiK" data-act="${x.act}" data-id="${x.id}">` : `<a class="isiK" href="#${x.h}">`}<b>${esc(x.j)}</b><span>${x.k}</span>${x.act ? '</button>' : '</a>'}<span class="sw">${x.telat && x.d < today() ? 'Lewat ' + diff(x.d, today()) + ' hari' : lagi(x.d)}</span></li>`;
  const daftarN = (l, n, k, fn) => l.length ? `<ul class="daftar">${l.slice(0, U[k] ? undefined : n).map(fn).join('')}</ul>${l.length > n && !U[k] ? btn(`Tampilkan semua ${l.length}`, 'buka-semua', { k }) : ''}` : '';

  const untukHp = () => [projects().filter(p => p.end >= today()), cuti().filter(c => c.b >= today()), all('kerja').filter(k => !k.done && due(k) > Date.now() && get(k.pid))];
  function kalender() {
    const b = U.bln, a = b + '-01', z = iso(new Date(+b.slice(0, 4), +b.slice(5), 0)), N = `${BULAN[+b.slice(5) - 1]} ${b.slice(0, 4)}`, t = today(), r = resume(b), nx = berikut(), jc = cuti().reduce((n, c) => n + hariHari(c.a < a ? a : c.a, c.b > z ? z : c.b).length, 0);
    const lalu = hariHari(a, z).filter(d => d <= t).map(d => ({ d, h: isiHari(d) })).filter(x => adaIsi(x.h)).reverse(), jf = lalu.reduce((n, x) => n + x.h.f.length, 0), jl = lalu.reduce((n, x) => n + x.h.l.length, 0), jk = r.keluar;
    const angka = [r.rows.length && [r.rows.length, 'project'], jl && [jl, 'catatan'], jf && [jf, 'foto'], jk && [rp(jk), 'keluar'], r.selesai && [r.selesai, 'pekerjaan selesai'], jc && [jc, 'hari cuti']].filter(Boolean);
    return `<div class="isi sect kalH"><div class="kepala"><h1>Kalender</h1>${b === t.slice(0, 7) && U.tglK === t ? '' : btn('Hari ini', 'bln-kini')}</div>
<div class="kalDua"><section class="kalK"><div class="kepalaB">${ikb('kiri', 'Bulan sebelumnya', 'bln', { n: -1 })}<h2 aria-live="polite">${N}</h2>${ikb('kanan', 'Bulan berikutnya', 'bln', { n: 1 })}</div>${petak(b)}</section>${kartuHari(U.tglK)}</div>
<div class="kolom"><section><h2>Kegiatan berikutnya <em>${nx.length || ''}</em></h2>${daftarN(nx, 7, 'semuaN', barisA) || kosong('Belum ada rencana. Project, deadline, dan cuti yang kamu isi muncul di sini.')}</section>
<section><h2>Yang sudah dilakukan</h2>${angka.length ? `<p class="ringkas">${N}: ${angka.map(([n, k]) => `<b>${n}</b> ${k}`).join(', ')}.</p>` : ''}${daftarN(lalu, 7, 'semuaL', x => `<li>${kotakTgl(x.d)}<button type="button" class="isiK" data-act="hariK" data-d="${x.d}" data-g="1"><b>${esc(potong(x.h.l[0]?.isi || x.h.beres[0]?.nama || x.h.u[0]?.[1].map(y => y.ket || y.kat).join(', ') || 'Foto kegiatan', 110))}</b><span>${[[...new Set([...x.h.l, ...x.h.f, ...x.h.beres].map(y => get(y.pid).nama).concat(x.h.u.map(y => y[0].nama)))].map(esc).join(', '), intiHari(x.h)].filter(Boolean).join('\u00a0· ')}</span></button></li>`) || kosong(a > t ? 'Bulan ini belum berjalan.' : 'Belum ada kegiatan yang tercatat bulan ini.')}<div class="aksi">${btn('Resume bulanan dan tahunan', 'kal-resume')}</div></section></div>
<section class="kotak"><h2>Pasang ke kalender HP</h2><p>Project, cuti, dan deadline yang akan datang bisa dipasang ke kalender HP atau Google Calendar. Kalau ada yang berubah, pasang lagi.</p>${untukHp().some(x => x.length) ? btn(ik('kalender') + 'Unduh untuk kalender (.ics)', 'ics-jadwal') : '<p class="redup">Belum ada yang bisa dipasang.</p>'}</section></div>`;
  }

  // ---- cuti ----
  const nilaiF = f => ({ a: f.elements.ca.value, b: f.elements.cb.value, lead: +f.elements.lead.value, id: f.dataset.id });
  const tawaran = (a, b, id, act, awal = '') => ['maju', 'mundur'].map(k => tanggalKosong(a, hariN(a, b), k === 'maju' ? 1 : -1, id)).filter(Boolean).sort().map(d => { const e = add(d, hariN(a, b) - 1); return btn(awal + rentang(d, e), act, { a: d, b: e, id: id || '' }); }).join('');
  /** Hasil pengecekan tanggal, diperbarui selama tanggalnya diisi. */
  function hasilCek({ a, b, lead, id }) {
    if (!a || !b) return ''; if (b < a) return '<p class="awas">Tanggal terakhir harus sama atau setelah tanggal mulai.</p>';
    const sama = cutiDi(a, b, id), P = projectDi(a, b), n = hariN(a, b), bt = add(a, -lead);
    if (sama.length) return `<div class="cekT btr"><p><b>Sudah ada cuti di tanggal ini.</b> ${sama.map(c => `${esc(c.j)}, ${rentang(c.a, c.b)}`).join('. ')}.</p></div>`;
    if (!P.length) return `<div class="cekT aman"><p><b>Aman, tidak ada project.</b> ${rentang(a, b)}, ${n} hari.</p></div>`;
    const tw = tawaran(a, b, id, 'cuti-pakai');
    return `<div class="cekT btr"><p><b>Bentrok dengan project.</b> ${P.map(p => `${esc(p.nama)}, ${rentang(p.start, p.end)}`).join('. ')}.</p>${tw ? `<p>Tanggal kosong terdekat:</p><div class="aksi">${tw}</div>` : ''}<p>Kalau tetap di tanggal ini, beri tahu kantor ${bt <= today() ? 'secepatnya' : `paling lambat ${tgl(bt)}`}.</p></div>`;
  }
  function kartuCuti(c) {
    const P = bentrok(c), pr = perluTahu(c), lalu = c.b < today(), bt = batasTahu(c), n = hariN(c.a, c.b);
    return `<article class="cutiK${pr.length ? ' btr' : ''}">${kotakTgl(c.a, pr.length ? 'telat' : 'ct')}<div><h3>${rentang(c.a, c.b)}</h3><p>${esc(c.j)}, ${n} hari${lalu ? '' : `\u00a0· ${c.a <= today() ? 'Sedang cuti' : lagi(c.a)}`}${c.demo ? '\u00a0· Contoh' : ''}</p>${c.ket ? `<p>${esc(c.ket)}</p>` : ''}
${lalu ? '' : pr.length ? `<p class="awas">Bentrok dengan ${namaP(pr)}. Pindahkan tanggalnya, atau beri tahu kantor ${bt <= today() ? 'secepatnya' : `paling lambat ${tgl(bt)}`}.</p>` : P.length ? `<p class="cip beres">Bentrok dengan ${esc(P.map(p => p.nama).join(', '))}, sudah diberi tahu</p>` : '<p class="cip beres">Tidak ada project di tanggal ini</p>'}
<div class="aksi">${lalu ? '' : `${btn(pr.length ? 'Beri tahu sekarang' : 'Beri tahu', 'cuti-tahu', { id: c.id }, pr.length ? 'utama' : '')}${pr.length ? tawaran(c.a, c.b, c.id, 'cuti-pindah', 'Pindah ke ') : ''}`}${btn('Ubah', 'cuti-ubah', { id: c.id })}${lalu ? '' : ikb('jam', 'Pasang di kalender HP', 'cuti-hp', { id: c.id })}</div></div></article>`;
  }
  function halCuti() {
    const t = today(), c = get(U.fc.id) || {}, C = cuti(), nanti = C.filter(x => x.b >= t), lalu = C.filter(x => x.b < t).reverse(), th = t.slice(0, 4), jml = (a, b) => C.reduce((n, x) => n + hariHari(x.a < a ? a : x.a, x.b > b ? b : x.b).length, 0), diambil = jml(th + '-01-01', t), rencana = jml(add(t, 1), '9999-12-31');
    const a0 = U.fc.a || c.a || tanggalKosong(add(t, 14), 1, 1) || add(t, 14), b0 = U.fc.b || c.b || a0, lead = c.lead ?? 14;
    return `<div class="isi sect cutiH"><h1>Cuti</h1><p class="redup">Isi kapan kamu mau cuti. Tanggalnya langsung masuk <a href="#kalender">Kalender</a> dan dicek dengan jadwal project.</p>
<div class="kolom"><section><h2>${c.id ? 'Ubah cuti' : 'Isi jadwal cuti'}</h2><form id="fcuti" data-id="${c.id || ''}" novalidate><div class="dua">${fld('ca', 'Mulai', a0, { wajib: 1, tipe: 'date' })}${fld('cb', 'Sampai', b0, { wajib: 1, tipe: 'date' })}</div><div id="cekC" role="status">${hasilCek({ a: a0, b: b0, lead, id: c.id })}</div>${fld('j', 'Jenis', c.j || JENIS[0], { tanpa: 1, pilih: JENIS.map(j => [j, j]) })}${fld('lead', 'Ingatkan untuk memberi tahu kantor', lead, { tanpa: 1, pilih: INGAT, bantu: 'Dipakai kalau tanggalnya bentrok dengan project.' })}${fld('ket', 'Keterangan', c.ket)}<div class="aksi"><button class="btn utama" type="submit">${c.id ? 'Simpan perubahan' : 'Simpan cuti'}</button>${c.id ? btn('Batal', 'cuti-batal') + btn('Hapus', 'cuti-hapus', { id: c.id }, 'bahaya') : ''}</div></form></section>
<section><h2>Jadwal cuti <em>${nanti.length || ''}</em></h2>${C.length ? `<p class="ringkas"><b>${diambil}</b> hari sudah diambil tahun ini, <b>${rencana}</b> hari dijadwalkan.</p>` : ''}${nanti.map(kartuCuti).join('') || kosong('Belum ada cuti yang dijadwalkan.')}${lalu.length ? `<h3>Cuti sebelumnya</h3>${lalu.slice(0, 5).map(kartuCuti).join('')}` : ''}</section></div></div>`;
  }
  const pesanCuti = c => { const P = bentrok(c), n = L.umum().nama; return ['Halo, saya mau memberi tahu rencana cuti saya.', '', `Tanggal: ${rentang(c.a, c.b)} (${hariN(c.a, c.b)} hari)`, `Jenis: ${c.j}`, ...(c.ket ? [`Keterangan: ${c.ket}`] : []), ...(P.length ? ['', `Di tanggal itu ada project ${P.map(p => `${p.nama} di ${p.lokasi}, ${rentang(p.start, p.end)}`).join('; ')}. Mohon bantuannya untuk pengganti atau penyesuaian jadwal.`] : []), '', 'Terima kasih.', ...(n ? [n] : [])].join('\n'); };
  const A = {
    hariK(d) { U.tglK = d.d; U.bln = d.d.slice(0, 7); render(); const e = $('#hariK'); if (d.g || e.getBoundingClientRect().top > innerHeight - 200) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
    bln(d) { U.bln = iso(new Date(+U.bln.slice(0, 4), +U.bln.slice(5) - 1 + +d.n, 1)).slice(0, 7); U.tglK = U.bln === today().slice(0, 7) ? today() : U.bln + '-01'; U.semuaL = 0; render(); },
    'bln-kini'() { U.bln = today().slice(0, 7); U.tglK = today(); render(); }, 'buka-semua'(d) { U[d.k] = 1; render(); }, 'kal-resume'() { U.per = U.bln; location.hash = '#resume'; },
    'hr-cuti'(d) { U.fc = { a: d.d, b: d.d }; location.hash = '#cuti'; },
    'ics-jadwal': () => unduhIcs(L.icsJadwal(...untukHp()), 'jadwal-project.ics'),
    'cuti-pakai'(d) { const f = $('#fcuti'); f.elements.ca.value = d.a; f.elements.cb.value = d.b; cek(f); },
    async 'cuti-pindah'(d) { const c = get(d.id); await simpan({ ...c, a: d.a, b: d.b, tahu: [] }); toast(`Cuti dipindah ke ${rentang(d.a, d.b)}`, 'Batalkan', () => simpan({ ...c })); },
    'cuti-ubah'(d) { $('#fcuti')?.reset(); U.fc = { id: d.id }; render(); $('#fcuti').scrollIntoView({ block: 'center' }); $('#f-ca').focus({ preventScroll: true }); }, 'cuti-batal'() { $('#fcuti').reset(); U.fc = {}; render(); },
    async 'cuti-tandai'(d) { const c = get(d.id); await simpan({ ...c, tahu: bentrok(c).map(p => p.id) }); },
    'cuti-hp'(d) { const c = get(d.id); buatForm({ judul: 'Pasang di kalender', simpanTeks: '', isi: `<p>${esc(c.j)}, ${rentang(c.a, c.b)}.</p><div class="aksi">${btn('Kalender HP (.ics)', 'cuti-ics', { id: c.id }, 'utama')}<a class="btn" target="_blank" rel="noopener" href="${esc(L.gcalCuti(c))}">Google Calendar</a></div>` }); },
    'cuti-ics': d => unduhIcs(L.icsJadwal([], [get(d.id)], []), 'cuti.ics'),
    'cuti-tahu'(d) {
      const c = get(d.id), P = bentrok(c), k = [...new Map(P.flatMap(p => all('kontak', p.id)).map(x => [x.nama + x.wa + x.email, x])).values()].filter(x => L.nomorWa(x.wa) || x.email).slice(0, 8);
      buatForm({ judul: 'Beri tahu soal cuti', simpanTeks: P.length ? 'Tandai sudah diberi tahu' : '', batal: 'Tutup', isi: `<label class="fld" for="f-pesan"><span>Pesan</span><textarea id="f-pesan" rows="9">${esc(pesanCuti(c))}</textarea></label><div class="aksi"><a class="btn wa" target="_blank" rel="noopener" data-wa="" href="#">${ik('wa')}WhatsApp</a><a class="btn" data-em="" href="#">${ik('surat')}Email</a></div>${k.length ? `<h3>Kontak project</h3><ul class="daftar">${k.map(x => `<li>${bulat('orang', 0)}<span class="isiK"><b>${esc(x.nama)}</b><span>${esc(x.peran || '')}</span></span>${L.nomorWa(x.wa) ? `<a class="ikb" target="_blank" rel="noopener" data-wa="${L.nomorWa(x.wa)}" href="#" aria-label="WhatsApp ke ${esc(x.nama)}">${ik('wa')}</a>` : ''}${x.email ? `<a class="ikb" data-em="${esc(x.email)}" href="#" aria-label="Email ke ${esc(x.nama)}">${ik('surat')}</a>` : ''}</li>`).join('')}</ul>` : ''}<p class="kecil">Pesannya baru terkirim setelah kamu menekan kirim di WhatsApp atau email.</p>` }, () => A['cuti-tandai']({ id: c.id }));
      const i = $('#f-pesan'), pasang = () => { const m = encodeURIComponent(i.value); $('#dlg').querySelectorAll('[data-wa]').forEach(e => e.href = `https://wa.me/${e.dataset.wa}?text=${m}`); $('#dlg').querySelectorAll('[data-em]').forEach(e => e.href = `mailto:${encodeURIComponent(e.dataset.em).replace('%40', '@')}?subject=${encodeURIComponent('Rencana cuti ' + rentang(c.a, c.b))}&body=${encodeURIComponent(i.value.replace(/\n/g, '\r\n'))}`); }; i.addEventListener('input', pasang); pasang();
    }
  };
  const unduhIcs = (t, n) => { const u = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })), a = document.createElement('a'); a.href = u; a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
  const cek = f => { const v = nilaiF(f); $('#cekC').innerHTML = hasilCek(v); };
  async function kirimCuti(f, salah) {
    const v = nilaiF(f); if (!v.a) return salah('ca', 'Bagian ini perlu diisi.'); if (!v.b) return salah('cb', 'Bagian ini perlu diisi.'); if (v.b < v.a) return salah('cb', 'Tanggal terakhir harus sama atau setelah tanggal mulai.');
    if (cutiDi(v.a, v.b, v.id).length) return salah('ca', 'Sudah ada cuti di tanggal ini. Pilih tanggal lain, atau ubah cuti yang lama.');
    const lama = get(v.id) || {}, x = { ...lama, id: lama.id || uid(), t: 'cuti', a: v.a, b: v.b, j: f.elements.j.value, ket: f.elements.ket.value.trim(), lead: v.lead, tahu: lama.a === v.a && lama.b === v.b ? lama.tahu || [] : [], c: lama.c || Date.now() };
    f.reset(); U.fc = {}; await simpan(x); const pr = perluTahu(x);
    toast(pr.length ? `Tersimpan, tapi bentrok dengan ${pr[0].nama}. Beri tahu kantor lebih awal.` : 'Cuti tersimpan dan masuk kalender', pr.length ? 'Beri tahu' : 'Lihat kalender', () => { if (pr.length) return A['cuti-tahu']({ id: x.id }); U.bln = v.a.slice(0, 7); U.tglK = v.a; location.hash = '#kalender'; });
  }

  // ---- hubungan dengan project ----
  /** Peringatan di formulir project kalau tanggalnya kena cuti. */
  function cekProject(a, b) {
    const C = a && b && b >= a ? cutiDi(a, b).filter(c => c.b >= today()) : []; if (!C.length) return '';
    let d = null; for (let x = add(C[0].a, 1), i = 0; i < 400; i++, x = add(x, 1)) if (!cutiDi(x, add(x, diff(a, b))).length) { d = x; break; }
    return `<div class="cekT btr"><p><b>Kena jadwal cuti.</b> ${C.map(c => `${esc(c.j)}, ${rentang(c.a, c.b)}`).join('. ')}. Geser tanggalnya, atau beri tahu kantor lebih awal.</p>${d ? `<div class="aksi">${btn('Pakai ' + rentang(d, add(d, diff(a, b))), 'pr-pakai', { a: d, b: add(d, diff(a, b)) })}</div>` : ''}</div>`;
  }
  A['pr-pakai'] = d => { const f = $('#cekP').closest('form'); f.elements.start.value = d.a; f.elements.end.value = d.b; $('#cekP').innerHTML = cekProject(d.a, d.b); };
  function saatIsi(e) {
    const f = e.target.form; if (!f) return;
    if (f.id === 'fcuti' && ['ca', 'cb', 'lead'].includes(e.target.name)) { if (e.target.name === 'ca' && f.elements.ca.value > f.elements.cb.value) f.elements.cb.value = f.elements.ca.value; cek(f); }
    else if (['start', 'end'].includes(e.target.name) && f.querySelector('#cekP')) f.querySelector('#cekP').innerHTML = cekProject(f.elements.start.value, f.elements.end.value);
  }
  /** Satu baris cuti terdekat untuk halaman awal. */
  function barisCuti() {
    const C = cuti().filter(c => c.b >= today()); if (!C.length) return ''; const c = C.find(x => perluTahu(x).length) || C[0], pr = perluTahu(c);
    return `<a class="reimL cutiL${pr.length ? ' btr' : ''}" href="#cuti">${bulat('cuti', pr.length ? 1 : 2)}<span><b>${esc(c.j)} ${rentang(c.a, c.b)}</b><br>${pr.length ? `Bentrok dengan ${esc(pr.map(p => p.nama).join(', '))}. Beri tahu kantor lebih awal.` : c.a <= today() ? 'Sedang cuti' : lagi(c.a)}</span>${ik('kanan')}</a>`;
  }
  const cutiProject = p => { const C = cutiDi(p.start, p.end).filter(c => c.b >= today()); return C.length ? `<a class="reimL cutiL${C.some(c => perluTahu(c).some(x => x.id === p.id)) ? ' btr' : ''}" href="#cuti">${bulat('cuti', 1)}<span>Ada cuti di tengah project ini: <b>${C.map(c => rentang(c.a, c.b)).join(', ')}</b></span>${ik('kanan')}</a>` : ''; };
  /** Cuti yang bentrok dan sudah masuk waktunya untuk diberitahukan. */
  const perluDiingatkan = () => cuti().filter(c => !c.demo && perluTahu(c).length && batasTahu(c) <= today());
  return { H: { kalender, cuti: halCuti }, A, cekProject, saatIsi, kirimCuti, barisCuti, cutiProject, perluDiingatkan, jumlah: () => cuti().filter(c => perluTahu(c).length).length };
};
