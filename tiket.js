// Tab Tiket. Isiannya diteruskan ke Traveloka, tiket.com, dan KAI lewat alamat pencarian masing-masing.
import { $, esc, BULAN, today, D, add, tgl, get, projects, kv } from './core.js';
import { STASIUN, BANDARA, KOTA } from './tempat.js';

const MODA = { kereta: ['Kereta', 'kereta', 'stasiun'], bus: ['Bus', 'bus', 'kota'], pesawat: ['Pesawat', 'pesawat', 'bandara'] }, DATA = { kereta: STASIUN, bus: KOTA, pesawat: BANDARA };
const KELAS = [['ECONOMY', 'Ekonomi'], ['PREMIUM_ECONOMY', 'Ekonomi premium'], ['BUSINESS', 'Bisnis'], ['FIRST', 'First']];
const cariK = (m, k) => DATA[m].find(x => x.k === k), namaT = (m, x) => m === 'bus' ? x.c : m === 'pesawat' ? `${x.c} (${x.k === 'JKT' ? 'semua bandara' : x.k})` : x.n.includes(x.c) ? `${x.n} (${x.k})` : `${x.n}, ${x.c} (${x.k})`;
const dmy = d => d.split('-').reverse().join('-'), kueri = o => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

/** Alamat pencarian tiap situs. t = { m, dari, ke, a, b, d, n, i, kls }, b kosong kalau sekali jalan. */
export const ALAMAT = {
  traveloka(t) {
    const A = cariK(t.m, t.dari), B = cariK(t.m, t.ke), U = 'https://www.traveloka.com/id-id/', kt = k => k === 'JKT' ? 'JKTA' : k;
    if (t.m === 'pesawat') return `${U}flight/${t.b ? 'fulltwosearch' : 'fullsearch'}?ap=${kt(A.k)}.${kt(B.k)}&dt=${dmy(t.a)}.${t.b ? dmy(t.b) : 'NA'}&ps=${t.d}.${t.n}.${t.i}&sc=${t.kls}`;
    if (t.m === 'kereta') return `${U}kereta-api/search?st=${A.k}.${B.k}&dt=${dmy(t.a)}.${t.b ? dmy(t.b) : 'null'}&ps=${t.d}.${t.i}&pd=KAI`;
    return `${U}bus-and-shuttle/search?st=${A.k}.${B.k}&stt=CITY_GEO.CITY_GEO&stn=${encodeURIComponent(A.c)}.${encodeURIComponent(B.c)}&dt=${dmy(t.a)}.${t.b ? dmy(t.b) : 'null'}&ps=${t.d}&stc=.`;
  },
  tiket(t) {
    const A = cariK(t.m, t.dari), B = cariK(t.m, t.ke), U = 'https://www.tiket.com/', kt = x => x.k === 'JKT' ? 'JKTC' : x.k, jn = x => x.k === 'JKT' ? 'CITY' : 'AIRPORT';
    if (t.m === 'pesawat') return `${U}pesawat/search?${kueri({ d: kt(A), a: kt(B), date: t.a, ret_date: t.b, adult: t.d, child: t.n, infant: t.i, class: t.kls.toLowerCase(), dType: jn(A), aType: jn(B), dLabel: A.c, aLabel: B.c, type: 'depart' })}`;
    if (t.m === 'kereta') return `${U}kereta-api/cari?${kueri({ d: A.k, dt: 'STATION', a: B.k, at: 'STATION', date: t.a, ret_date: t.b, adult: t.d, infant: t.i })}`;
    return `${U}bus-travel`;
  },
  kai(t) {
    const A = cariK(t.m, t.dari), B = cariK(t.m, t.ke), nm = x => x.n.toUpperCase().replace(/ \(.*/, ''), [y, m, d] = t.a.split('-');
    return `https://booking.kai.id/?${kueri({ origination: A.k, 'flexdatalist-origination': nm(A), destination: B.k, 'flexdatalist-destination': nm(B), tanggal: `${d}-${BULAN[m - 1]}-${y}`, adult: t.d, infant: t.i, submit: 'Cari & Pesan Tiket' })}`;
  }
};
const SITUS = { traveloka: 'Traveloka', tiket: 'tiket.com', kai: 'KAI' }, JUAL_KERETA = 45;
const alat = () => /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /mac/i.test(navigator.platform) ? 'ios' : '';
/** Kereta lokal dijual di menu Lokal aplikasi resmi KAI. */
const aplikasiKai = () => ({ android: 'https://play.google.com/store/apps/details?id=com.kai.kaiticketing', ios: 'https://apps.apple.com/id/app/access-by-kai/id901804734' })[alat()] || '';
/** Di Android, alamat ini memanggil aplikasinya langsung dan kembali ke web kalau belum terpasang.
 *  Di iPhone tidak perlu, karena alamat webnya sendiri sudah terdaftar ke aplikasinya. */
const PAKET = { traveloka: 'com.traveloka.android', tiket: 'com.tiket.gits' };
export const keAplikasi = (situs, url) => PAKET[situs] ? `intent://${url.slice(8)}#Intent;scheme=https;action=android.intent.action.VIEW;package=${PAKET[situs]};S.browser_fallback_url=${encodeURIComponent(url)};end` : url;

/** Cocokkan ketikan: awal kota dulu, lalu awal nama, lalu isi kata carinya. */
export function saring(m, q) {
  q = q.toLowerCase().replace(/\(.*?\)|,/g, ' ').replace(/\s+/g, ' ').trim(); const nilai = x => { const c = x.c.toLowerCase(), n = x.n.toLowerCase(); return x.k.toLowerCase() === q ? 0 : c.startsWith(q) ? 1 : n.startsWith(q) ? 2 : (' ' + x.q).includes(' ' + q) ? 3 : q.split(' ').every(w => x.q.includes(w)) ? 4 : 9; };
  return DATA[m].map((x, i) => [x, q ? nilai(x) : 1, i]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || !!a[0].lokal - !!b[0].lokal || a[2] - b[2]).map(x => x[0]);
}
/** Tempat yang disebut di dalam lokasi project, misalnya "Gudang Cibitung, Bekasi". */
export function dariLokasi(m, lok = '') {
  const l = ` ${lok.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `, ada = s => s && l.includes(` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `);
  const pas = DATA[m].filter(x => ada(x.c)).sort((a, b) => b.c.length - a.c.length); // nama terpanjang menang: Tangerang Selatan, bukan Tangerang
  return (pas[0] || DATA[m].find(x => ada(x.n)) || DATA[m].find(x => x.q.split(x.c.toLowerCase()).pop().trim().split(' ').some(w => w.length > 3 && ada(w))))?.k || '';
}

export default ({ U, ik, ikb, btn, bulat, fld, render }) => {
  const T = U.tk = { m: 'kereta', kota: { dari: '', ke: '' }, kode: { kereta: {}, bus: {}, pesawat: {} }, a: '', b: '', pp: 0, d: 1, n: 0, i: 0, kls: 'ECONOMY', pid: '', ...kv.get('tiket', {}) };
  const simpanT = () => kv.set('tiket', T), riwayat = () => kv.get('tiketR', []).filter(r => DATA[r.m] && cariK(r.m, r.dari) && cariK(r.m, r.ke)), kode = s => T.kode[T.m][s] || '';
  const atur = (s, k) => { T.kode[T.m][s] = k; const x = cariK(T.m, k); if (x) T.kota[s] = x.c; };
  /** Saat ganti kendaraan, kota yang sudah dipilih ikut dibawa. */
  const bawa = () => { for (const s of ['dari', 'ke']) { const x = cariK(T.m, kode(s)); if (T.kota[s] && x?.c !== T.kota[s]) T.kode[T.m][s] = DATA[T.m].find(y => y.c === T.kota[s])?.k || dariLokasi(T.m, T.kota[s]); } };
  const P = () => projects().filter(p => p.end >= today());
  function pakaiProject(id) {
    T.pid = id; const p = get(id); if (!p) return; const t = today(), k = dariLokasi(T.m, p.lokasi), kt = cariK(T.m, k)?.c || p.lokasi;
    if (p.start >= t) { T.kota.ke = kt; T.kode[T.m].ke = k; T.a = p.start; T.b = p.end; T.pp = p.end > p.start ? 1 : 0; }
    else { if (T.kota.ke === kt) { T.kota.ke = T.kota.dari; T.kode[T.m].ke = kode('dari'); } T.kota.dari = kt; T.kode[T.m].dari = k; T.a = p.end; T.pp = 0; }
  }
  const lokalkah = () => T.m === 'kereta' && ['dari', 'ke'].some(s => cariK('kereta', kode(s))?.lokal);
  /** Yang belum benar, berupa [id isian, pesan]. */
  function kurang() {
    const n = MODA[T.m][2]; if (!kode('dari')) return ['tk-dari', `Pilih ${n} asal dari daftar.`]; if (!kode('ke')) return ['tk-ke', `Pilih ${n} tujuan dari daftar.`];
    if (kode('dari') === kode('ke')) return ['tk-ke', 'Tujuan harus berbeda dengan asal.']; if (!T.a || T.a < today()) return ['tk-a', 'Tanggal berangkat paling cepat hari ini.']; if (T.pp && (!T.b || T.b < T.a)) return ['tk-b', 'Tanggal pulang harus sama atau setelah berangkat.'];
    if (T.i > T.d) return ['tk-i', 'Jumlah bayi tidak boleh lebih dari orang dewasa.'];
  }
  const isian = () => ({ m: T.m, dari: kode('dari'), ke: kode('ke'), a: T.a, b: T.pp ? T.b : '', d: T.d, n: T.m === 'pesawat' ? T.n : 0, i: T.m === 'bus' ? 0 : T.i, kls: T.kls });
  function tombol() {
    const s = lokalkah() ? ['kai'] : T.m === 'kereta' ? ['traveloka', 'tiket', 'kai'] : ['traveloka', 'tiket'], k = kurang(), t = isian(), x = cariK(T.m, t.dari), y = cariK(T.m, t.ke);
    const nm = z => esc(z.n.includes(z.c) && T.m === 'kereta' ? z.n : T.m === 'kereta' ? `${z.n}, ${z.c}` : z.c), org = [`${t.d} ${T.m === 'bus' ? 'penumpang' : 'dewasa'}`, t.n && `${t.n} anak`, t.i && `${t.i} bayi`].filter(Boolean).join(', ');
    return `${k ? `<p class="redup">Lengkapi isiannya, lalu pilih mau dibuka di mana.</p>` : `<p><b>${nm(x)} ke ${nm(y)}</b><br>${tgl(t.a, { hari: 1 })}${t.b ? `, pulang ${tgl(t.b, { hari: 1 })}` : ''}<br>${org}</p>`}${lokalkah() ? `<p class="info">Stasiun ini dilayani kereta lokal, jadi tiketnya dicari di KAI. Kalau jadwalnya tidak muncul di web, buka aplikasi Access by KAI lalu pilih menu Lokal.</p>` : !k && T.m === 'kereta' && T.a > add(today(), JUAL_KERETA) ? `<p class="info">Tiket kereta umumnya baru dijual ${JUAL_KERETA} hari sebelum berangkat, jadi jadwal tanggal ini mungkin belum muncul.</p>` : ''}<div class="tkSitus">${s.map((n, i) => { const isi = `<span>${alat() ? 'Buka di' : 'Cari di'}<b>${SITUS[n]}</b></span>${ik('luar')}`, c = `btn ${n === 'kai' && s.length > 1 ? 'tkKai' : 'utama'}`; return k ? `<button type="button" class="${c}" data-act="tk-kurang">${isi}</button>` : `<a class="${c}"${alat() === 'android' && PAKET[n] ? '' : ' target="_blank"'} rel="noopener noreferrer" href="${esc(alat() === 'android' ? keAplikasi(n, ALAMAT[n](t)) : ALAMAT[n](t))}">${isi}</a>`; }).join('')}${lokalkah() && aplikasiKai() ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${aplikasiKai()}"><span>Buka aplikasi<b>Access by KAI</b></span>${ik('luar')}</a>` : ''}</div>${T.m === 'bus' ? '<p class="redup kecil">Di tiket.com, rute dan tanggal bus masih perlu diisi lagi di halamannya.</p>' : ''}${!k && projects().length ? btn(ik('dompet') + 'Sudah beli? Catat biayanya', 'tk-catat', {}, 'tautan') : ''}`;
  }
  const segarkan = () => { simpanT(); const e = $('#tkB'); if (e) e.innerHTML = tombol(); };

  /** Isi awal formulir pengeluaran untuk tiket yang sudah dibeli. */
  const biaya = () => { const t = isian(), n = k => cariK(T.m, k).c; return { j: 'out', kat: 'Transportasi', ket: `${MODA[T.m][0]} ${n(t.dari)} ke ${n(t.ke)}, ${tgl(t.a)}${t.b ? ' (pulang pergi)' : ''}` }; };
  const barisR = (r, i) => `<li><button type="button" data-act="tk-lagi" data-i="${i}">${bulat(MODA[r.m][1], { kereta: 0, bus: 1, pesawat: 4 }[r.m])}<span class="isiK"><b>${esc(cariK(r.m, r.dari).c)} ke ${esc(cariK(r.m, r.ke).c)}</b><small>${MODA[r.m][0]}, ${tgl(r.a)}</small></span>${ik('kanan')}</button></li>`;
  const pilihan = (s, t) => { const x = cariK(T.m, kode(s)); return `<div class="fld tkP"><label for="tk-${s}">${t}</label><input id="tk-${s}" data-s="${s}" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="tkl-${s}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ketik ${T.m === 'bus' ? 'kota' : `kota atau ${MODA[T.m][2]}`}" value="${x ? esc(namaT(T.m, x)) : ''}"><ul id="tkl-${s}" role="listbox" aria-label="${t}" hidden></ul></div>`; };
  const jumlah = (k, t, min) => `<div class="tkJ"><span id="tkn-${k}">${t}</span><div role="group" aria-labelledby="tkn-${k}">${ikb('kurang', `Kurangi ${t.toLowerCase()}`, 'tk-jml', { k, n: -1, min })}<output id="tk-${k}" tabindex="-1">${T[k]}</output>${ikb('plus', `Tambah ${t.toLowerCase()}`, 'tk-jml', { k, n: 1, min })}</div></div>`;
  function tiket() {
    const t = today(), l = P(); if (T.pid && !l.some(p => p.id === T.pid)) T.pid = ''; if (!T.a || T.a < t) T.a = add(t, 1); if (!T.b || T.b < T.a) T.b = add(T.a, 1);
    const p = T.pid && get(T.pid), tanpa = p && ['dari', 'ke'].find(s => T.kota[s] && !kode(s));
    return `<div class="isi sect sempitK"><h1>Tiket</h1><p class="ringkas">${alat() ? 'Isi sekali di sini, lalu pindah ke aplikasi Traveloka atau tiket.com dengan data yang sama. Kalau aplikasinya belum terpasang, yang terbuka webnya.' : 'Isi sekali di sini, lalu buka di Traveloka atau tiket.com dengan data yang sudah terisi.'} Untuk kereta lokal, bukanya di KAI.</p>
<div class="kotak tkK"><div class="seg" role="group" aria-label="Kendaraan">${Object.entries(MODA).map(([k, [n, i]]) => `<button type="button" data-act="tk-moda" data-k="${k}" aria-pressed="${k === T.m}">${ik(i)}${n}</button>`).join('')}</div>
${l.length ? `<label class="fld" for="tk-pid"><span>Untuk project <i>opsional</i></span><select id="tk-pid"><option value="">Tanpa project</option>${l.map(x => `<option value="${x.id}"${x.id === T.pid ? ' selected' : ''}>${esc(x.nama)}</option>`).join('')}</select><small>Tempat dan tanggalnya diambil dari project.</small></label>` : ''}
<div class="tkRute">${pilihan('dari', 'Dari')}${ikb('tukar', 'Tukar asal dan tujuan', 'tk-tukar')}${pilihan('ke', 'Ke')}</div>${tanpa ? `<p class="info">Belum ada ${MODA[T.m][2]} yang cocok dengan ${esc(T.kota[tanpa])}. Pilih yang terdekat, atau coba kendaraan lain.</p>` : ''}
<div class="dua"><label class="fld" for="tk-a"><span>Berangkat</span><input id="tk-a" type="date" min="${t}" value="${T.a}"></label><label class="fld" for="tk-b"${T.pp ? '' : ' hidden'}><span>Pulang</span><input id="tk-b" type="date" min="${T.a}" value="${T.b}"></label></div>
<label class="saklar"><input type="checkbox" id="tk-pp"${T.pp ? ' checked' : ''}><span>Pulang pergi</span></label>
<div class="tkO">${jumlah('d', T.m === 'bus' ? 'Penumpang' : 'Dewasa', 1)}${T.m === 'pesawat' ? jumlah('n', 'Anak 2–11 tahun', 0) : ''}${T.m === 'bus' ? '' : jumlah('i', T.m === 'kereta' ? 'Bayi di bawah 3 tahun' : 'Bayi di bawah 2 tahun', 0)}</div>
${T.m === 'pesawat' ? `<label class="fld" for="tk-kls"><span>Kelas</span><select id="tk-kls">${KELAS.map(([k, n]) => `<option value="${k}"${k === T.kls ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
<div id="tkB" class="tkB" aria-live="polite">${tombol()}</div></div>
${riwayat().length ? `<h2>Pencarian terakhir</h2><ul class="daftar tkR">${riwayat().map(barisR).join('')}</ul>` : ''}
<p class="redup kecil">Jadwal, harga, dan pembayaran ada di situs yang dibuka. Aplikasi ini hanya meneruskan isian pencarian, tanpa data project.</p></div>`;
  }

  // ---- kotak pilihan tempat ----
  let kini = -1; const daftar = i => $('#tkl-' + i.dataset.s), tutup = i => { const u = daftar(i); if (u) { u.hidden = true; u.innerHTML = ''; } i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); kini = -1; };
  function buka(i, q) {
    const l = saring(T.m, q).slice(0, q ? 12 : 40), u = daftar(i); kini = q && l.length ? 0 : -1;
    u.innerHTML = l.length ? l.map((x, n) => `<li role="option" id="tko-${i.dataset.s}-${n}" data-k="${x.k}" aria-selected="${n === kini}"><b>${esc(T.m === 'bus' ? x.c : x.n)}</b><span>${T.m === 'bus' ? '' : esc(x.c)}${x.lokal ? ' · kereta lokal' : ''}</span>${T.m === 'bus' ? '' : `<em>${x.k === 'JKT' ? '' : x.k}</em>`}</li>`).join('') : `<li class="nihil">Tidak ada ${MODA[T.m][2]} yang cocok.</li>`;
    u.hidden = false; u.scrollTop = 0; i.setAttribute('aria-expanded', 'true'); kini < 0 ? i.removeAttribute('aria-activedescendant') : i.setAttribute('aria-activedescendant', `tko-${i.dataset.s}-0`);
  }
  const pilih = (i, k) => { atur(i.dataset.s, k); i.value = namaT(T.m, cariK(T.m, k)); tutup(i); document.querySelectorAll('.tkK .salah').forEach(x => x.remove()); segarkan(); };
  /** Keluar dari kotak: pakai pilihan teratas kalau ketikannya cocok, kalau tidak kembalikan isi sebelumnya. */
  const lepas = i => { if (!i.isConnected || daftar(i)?.hidden) return; const l = i.value.trim() && i.dataset.ketik ? saring(T.m, i.value) : [], x = l[0]; delete i.dataset.ketik; if (x) return pilih(i, x.k); if (!i.value.trim()) { T.kode[T.m][i.dataset.s] = ''; T.kota[i.dataset.s] = ''; } const y = cariK(T.m, kode(i.dataset.s)); i.value = y ? namaT(T.m, y) : ''; tutup(i); segarkan(); };
  const kotakT = e => e.target.closest?.('.tkP input');
  document.addEventListener('focusin', e => { const i = kotakT(e); if (i) { i.select(); buka(i, ''); } });
  document.addEventListener('focusout', e => { const i = kotakT(e); if (i) lepas(i); });
  document.addEventListener('pointerdown', e => { const o = e.target.closest?.('.tkP li'); if (o) e.preventDefault(); });
  document.addEventListener('click', e => { if (e.target.closest?.('.tkSitus a')) { const t = isian(), s = r => [r.m, r.dari, r.ke].join(); if (cariK(t.m, t.dari) && cariK(t.m, t.ke)) kv.set('tiketR', [t, ...riwayat().filter(r => s(r) !== s(t))].slice(0, 5)); return; } const o = e.target.closest?.('.tkP li[data-k]'); if (o) { const i = o.closest('.tkP').querySelector('input'); delete i.dataset.ketik; pilih(i, o.dataset.k); i.blur(); } else { const i = kotakT(e); if (i && !i.dataset.ketik) { i.select(); if (daftar(i).hidden) buka(i, ''); } } });
  document.addEventListener('keydown', e => {
    const i = kotakT(e); if (!i) return; const u = daftar(i), l = [...u.querySelectorAll('[data-k]')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (u.hidden) return buka(i, ''); if (!l.length) return; kini = (kini + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l.forEach((x, n) => x.setAttribute('aria-selected', n === kini)); l[kini].scrollIntoView({ block: 'nearest' }); i.setAttribute('aria-activedescendant', l[kini].id); }
    else if (e.key === 'Enter' && !u.hidden && l[kini]) { e.preventDefault(); delete i.dataset.ketik; pilih(i, l[kini].dataset.k); } else if (e.key === 'Escape' && !u.hidden) { e.preventDefault(); delete i.dataset.ketik; const y = cariK(T.m, kode(i.dataset.s)); i.value = y ? namaT(T.m, y) : ''; tutup(i); }
  });
  const ulang = () => { simpanT(); render(); };
  document.addEventListener('input', e => { const i = kotakT(e); if (i) { i.dataset.ketik = 1; buka(i, i.value); } });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.id?.startsWith('tk-') || kotakT(e)) return; document.querySelectorAll('.tkK .salah').forEach(x => x.remove());
    if (t.id === 'tk-pid') { pakaiProject(t.value); ulang(); } else if (t.id === 'tk-pp') { T.pp = t.checked ? 1 : 0; if (T.b < T.a) T.b = add(T.a, 1); $('#tk-b').closest('label').hidden = !T.pp; $('#tk-b').value = T.b; segarkan(); }
    else if (t.id === 'tk-a') { T.a = t.value; const b = $('#tk-b'); b.min = T.a; if (T.a && T.b < T.a) b.value = T.b = add(T.a, 1); segarkan(); } else if (t.id === 'tk-b') { T.b = t.value; segarkan(); } else if (t.id === 'tk-kls') { T.kls = t.value; segarkan(); }
  });

  const A = {
    'tk-moda'(d) { T.m = d.k; bawa(); if (T.pid) { const p = get(T.pid), s = p && p.start >= today() ? 'ke' : 'dari'; if (p && !kode(s)) T.kode[T.m][s] = dariLokasi(T.m, p.lokasi); } ulang(); $(`[data-act=tk-moda][data-k=${d.k}]`)?.focus(); },
    'tk-tukar'() { const k = T.kode[T.m]; [k.dari, k.ke] = [k.ke, k.dari]; [T.kota.dari, T.kota.ke] = [T.kota.ke, T.kota.dari]; ulang(); $('[data-act=tk-tukar]')?.focus(); },
    'tk-jml'(d) { T[d.k] = Math.max(+d.min, Math.min(T.m === 'pesawat' ? 7 : 4, T[d.k] + +d.n)); $('#tk-' + d.k).textContent = T[d.k]; document.querySelectorAll('.tkK .salah').forEach(x => x.remove()); segarkan(); },
    'tk-kurang'() { const k = kurang(); document.querySelectorAll('.tkK .salah').forEach(x => x.remove()); if (!k) return segarkan(); const e = $('#' + k[0]); (e.closest('.tkJ') || e).insertAdjacentHTML('afterend', `<small class="salah" role="alert">${esc(k[1])}</small>`); e.focus(); if (e.matches('.tkP input')) tutup(e); },
    'tk-lagi'(d) { const r = riwayat()[+d.i], t = today(); if (!r) return; T.m = r.m; T.pid = ''; atur('dari', r.dari); atur('ke', r.ke); T.a = r.a < t ? add(t, 1) : r.a; T.pp = r.b ? 1 : 0; T.b = r.b && r.b >= T.a ? r.b : add(T.a, 1); T.d = r.d; T.n = r.n; T.i = r.i; T.kls = r.kls; ulang(); scrollTo(0, 0); },
    'tk-project'(d) { pakaiProject(d.id); simpanT(); location.hash = '#tiket'; }
  };
  /** Tombol di halaman project. */
  const tombolProject = p => p.end >= today() ? btn(ik('tiket') + 'Cari tiket', 'tk-project', { id: p.id }) : '';
  return { H: { tiket }, A, tombolProject, biaya };
};
