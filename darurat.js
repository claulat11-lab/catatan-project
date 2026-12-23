// Tab Darurat: nomor nasional dan tempat penting terdekat dari lokasi project atau posisi perangkat.
// Datanya ada di folder darurat/ milik aplikasi ini, jadi lokasi tidak dikirim ke layanan lain.
import { $, esc, get, onChange, projects, kelompok, status, simpan, kv } from './core.js';

const NASIONAL = [['112', 'Darurat umum', 'sirene'], ['110', 'Polisi', 'perisai'], ['119', 'Ambulans', 'medis'], ['113', 'Pemadam', 'api'], ['115', 'SAR', 'pelampung'], ['133', 'Jalan tol', 'jalan']];
// urutannya sama dengan angka jenis di data: [nama, ikon, warna, jarak terjauh dalam km, kata pencarian di peta]
const JENIS = [['Rumah sakit', 'medis', 1, 55, 'rumah sakit'], ['Puskesmas dan klinik', 'medis', 2, 30, 'puskesmas'], ['Apotek', 'obat', 2, 25, 'apotek'], ['Ambulans dan PMI', 'ambulans', 1, 70, 'ambulans'], ['Kantor polisi', 'perisai', 0, 40, 'kantor polisi'], ['Pemadam kebakaran', 'api', 1, 70, 'pemadam kebakaran'], ['SAR dan BPBD', 'pelampung', 4, 120, 'BPBD'], ['Bengkel mobil dan ban', 'alat', 0, 40, 'bengkel mobil'], ['Bengkel motor', 'alat', 3, 30, 'bengkel motor'], ['Mobil derek', 'derek', 4, 80, 'jasa derek mobil'], ['Rental mobil', 'mobil', 0, 50, 'rental mobil'], ['Rental motor', 'motor', 2, 50, 'rental motor']];
const GRUP = [['', 'Semua', [0, 4, 5, 3, 1, 2, 6, 7, 8, 9, 10, 11]], ['sehat', 'Kesehatan', [0, 1, 2, 3]], ['aman', 'Polisi, damkar', [4, 5, 6]], ['bengkel', 'Bengkel', [7, 8, 9]], ['rental', 'Rental', [10, 11]]];
const GANTI = { 0: '119', 3: '119', 4: '110', 5: '113', 6: '115' }, LAIN = ['SPBU', 'ATM', 'Penginapan', 'Minimarket', 'Tambal ban'];
const LIAS = { solo: 'surakarta', jogja: 'yogyakarta', yogya: 'yogyakarta', jogjakarta: 'yogyakarta', jkt: 'jakarta', sby: 'surabaya', bdg: 'bandung', smg: 'semarang', jaksel: 'jakarta selatan', jakbar: 'jakarta barat', jaktim: 'jakarta timur', jakut: 'jakarta utara', jakpus: 'jakarta pusat', tangsel: 'tangerang selatan', ikn: 'nusantara', palangkaraya: 'palangka raya', pangkalpinang: 'pangkal pinang', imip: 'bahodopi', meikarta: 'cikarang' };
// kawasan terkenal yang tidak ada sebagai nama resmi di daftar daerah
const KAWASAN = [['Nusa Dua', -8.8, 115.23, 'Badung'], ['Jimbaran', -8.79, 115.16, 'Badung'], ['Seminyak', -8.69, 115.165, 'Badung'], ['Canggu', -8.65, 115.14, 'Badung'], ['Uluwatu', -8.83, 115.09, 'Badung'], ['Sanur', -8.69, 115.26, 'Denpasar'], ['Mandalika', -8.89, 116.3, 'Lombok Tengah'], ['BSD', -6.3, 106.65, 'Tangerang Selatan'], ['Karawaci', -6.22, 106.61, 'Tangerang'], ['Cikupa', -6.23, 106.51, 'Tangerang'], ['Nusantara', -.97, 116.7, 'Penajam Paser Utara'], ['Likupang', 1.68, 125.05, 'Minahasa Utara'], ['Sentul', -6.56, 106.85, 'Bogor']];
// kata yang juga nama tempat, jadi hanya dihitung kalau kabupaten atau provinsinya ikut disebut
const UMUM = new Set('gudang baru kantor pasar jalan jl toko rumah kota desa utara selatan barat timur tengah raya indah jaya makmur mekar maju proyek lokasi site area pulau gunung sungai tanjung pantai taman pusat cabang pabrik tambang kebun hotel bukit lapangan terminal stasiun bandara pelabuhan kampung sumber mulia sari harapan sentosa kabupaten kecamatan blok plaza mall ruko'.split(' '));
const bersih = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), intiKab = k => bersih(k).replace(/^(kabupaten|kab|kota)( administrasi)? /, '');
const jarak = (a, b) => Math.hypot((a.y - b.y) * 111, (a.x - b.x) * 111 * Math.cos(a.y * Math.PI / 180)), kmT = d => d < .95 ? `${Math.max(1, Math.round(d * 10)) * 100} m` : `${d < 10 ? d.toFixed(1).replace('.', ',') : Math.round(d)} km`;
const DUA = new Set(['21', '22', '24', '31', '61']), panjang = n => n.startsWith('62') && n.length > 8;
/** 62271655772 menjadi (0271) 655772, 6281339403310 menjadi 0813 3940 3310. */
export const tulisNomor = n => { if (!panjang(n)) return n; const s = n.slice(2); if (s[0] === '8') return '0' + s.replace(/^(\d{3})(\d{4})(\d+)$/, '$1 $2 $3'); const k = DUA.has(s.slice(0, 2)) ? 2 : 3; return `(0${s.slice(0, k)}) ${s.slice(k)}`; };
const telp = n => 'tel:' + (panjang(n) ? '+' + n : n), hp = n => /^628(?!00)/.test(n);

// ---- data ----
const SIMPAN = 'tempat-darurat-1', memo = new Map();
/** Berkas data disimpan di perangkat begitu pernah dibuka, supaya tetap ada saat sinyal hilang. */
export const ambil = f => { if (!memo.has(f)) memo.set(f, (async () => {
  const u = new URL('darurat/' + f, import.meta.url).href; let c; try { c = await caches.open(SIMPAN); const r = await c.match(u); if (r) return await r.json(); } catch { /* tanpa cache */ }
  const r = await fetch(u); if (!r.ok) throw Error(r.status); c?.put(u, r.clone()).catch(() => {}); return r.json();
})().catch(e => { memo.delete(f); throw e; })); return memo.get(f); };
let daerahL; const daerah = () => daerahL ||= ambil('daerah.json').then(g => { const kb = g.kab.map(intiKab), pv = g.prov.map(bersih), k = i => g.kab[i].replace(/^Kab /, 'Kab. ');
  const isi = g.isi.map(([n, r, y, x, p, q]) => ({ n, r, y, x, s: bersih(n), kb: kb[q], pv: pv[p], ket: r ? `${k(q)}, ${g.prov[p]}` : g.prov[p] }));
  for (const [n, y, x, q] of KAWASAN) { const i = g.kab.findIndex((_, j) => kb[j] === bersih(q)), w = isi.find(z => z.kb === bersih(q)); isi.push({ n, r: 1, y, x, s: bersih(n), kb: bersih(q), pv: w?.pv || '', ket: `${i < 0 ? q : k(i)}${w ? ', ' + w.ket.split(', ').pop() : ''}` }); }
  return { isi, kb, k, pvKab: new Map(isi.map(z => [z.kb, z])) }; }).catch(e => { daerahL = null; throw e; });
const desa = async a => { const G = await daerah(); try { return (await ambil(`desa_${a}.json`)).map(([n, y, x, q]) => { const w = G.pvKab.get(G.kb[q]); return { n, r: 4, y, x, s: bersih(n), kb: G.kb[q], pv: w?.pv || '', ket: `${G.k(q)}${w ? ', ' + w.ket.split(', ').pop() : ''}` }; }); } catch (e) { if (e.message === '404') return []; throw e; } };
const nilaiD = (T, L) => { const o = []; for (const z of L) { if (!T.includes(` ${z.s} `)) continue; const kab = z.kb !== z.s && T.includes(` ${z.kb} `), pv = z.pv && z.pv !== z.s && T.includes(` ${z.pv} `); if (UMUM.has(z.s) && !kab && !pv) continue; o.push({ ...z, v: [6, 3, 3, 2, 1][z.r] + (kab ? 5 : 0) + (pv ? 2 : 0) + z.s.length * .05 }); } return o.filter(z => !o.some(w => w.s !== z.s && ` ${w.s} `.includes(` ${z.s} `) && w.v > z.v - 5)).sort((a, b) => b.v - a.v); };
/** Mengenali daerah dari tulisan lokasi project. Hasilnya dugaan terbaik dan pilihan lain yang sama kuat. */
export async function kenali(teks) {
  const T = ` ${bersih(teks).split(' ').map(w => LIAS[w] || w).join(' ')} `, G = await daerah(); let L = nilaiD(T, G.isi);
  if (!L.length) { const h = [...new Set(T.trim().split(' ').filter(w => w.length > 2 && !UMUM.has(w) && /^[a-z]/.test(w)).map(w => w[0]))].slice(0, 5); L = nilaiD(T, (await Promise.all(h.map(desa))).flat()); }
  if (!L.length) { const w = G.isi.find(z => z.r === 0 && z.pv && T.includes(` ${z.pv} `)); if (w) L = [w]; }
  const a = L[0]; if (!a) return { a: null, lain: [] }; const lain = []; for (const z of L.slice(1)) if (z.v > a.v - 1.2 && [a, ...lain].every(w => jarak(w, z) > 15) && lain.length < 5) lain.push(z);
  return { a, lain };
}
/** Saran saat mengetik nama daerah. */
export async function cariDaerah(q) {
  const s = bersih(q), t = LIAS[s] || s; if (t.length < 2) return []; const G = await daerah(), w = t.split(' '), cocok = z => z.s.startsWith(t) || w.length > 1 && z.s.startsWith(w[0]) && w.every(k => ` ${z.s} ${z.kb} ${z.pv}`.includes(' ' + k)), urut = (a, b) => (b.s === t) - (a.s === t) || a.r - b.r || a.s.length - b.s.length;
  let L = G.isi.filter(cocok).sort(urut); if (L.length < 8 && t.length > 2) L = [...L, ...(await desa(t[0]).catch(() => [])).filter(cocok).sort(urut)]; return L.slice(0, 8);
}
const KHUSUS = /\b(ibu|anak|bersalin|rsia|mata|jiwa|rsj|gigi|paru|kanker|jantung|kusta|bedah|khusus|holistic)\b/i;
/** Tempat di sekitar titik, per jenis, dari yang terdekat. Yang tidak punya nomor sedikit diturunkan. */
export async function sekitar(t) {
  const u = await ambil('umum.json'), K = new Set(u.kotak), a = Math.floor(t.x * 2), b = Math.floor(t.y * 2), f = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (K.has(`${a + i}_${b + j}`)) f.push(`${a + i}_${b + j}.json`);
  const O = JENIS.map(() => []); for (const [j, n, y, x, al, ...p] of [...u.isi, ...(await Promise.all(f.map(ambil))).flat()]) { const d = jarak(t, { y, x }); if (d <= JENIS[j][3]) O[j].push({ j, n, y, x, al, p, d, v: d + (p.length ? 0 : 4) + (j === 0 && KHUSUS.test(n) ? 4 : 0) }); }
  O.forEach(l => l.sort((p, q) => p.v - q.v)); return O;
}

export default function darurat({ U, ik, btn, bulat, toast }) {
  const D = U.dr = { m: 'project', pid: '', g: '', lebih: {}, cari: false, ...kv.get('darurat', {}) }, ingat = () => kv.set('darurat', { m: D.m, pid: D.pid, t: D.t });
  let urut = 0, kini = { kunci: '', html: '' };
  const daftarP = () => { const g = kelompok(); return [...g.jalan, ...g.akan]; }, projectD = () => { const p = D.pid && get(D.pid); return p?.t === 'project' && status(p) !== 'selesai' ? p : daftarP()[0] || null; };
  const geo = p => p?.geo && p.geo.l === p.lokasi ? p.geo : null;
  const lacak = baru => new Promise((ok, g) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ y: p.coords.latitude, x: p.coords.longitude, at: Date.now() }), g, { timeout: 15e3, maximumAge: baru ? 0 : 6e4 }) : g({ code: 0 }));
  const dekat = async t => { const G = await daerah(); let a, m = 1e9; for (const z of G.isi) { const d = jarak(t, z); if (d < m) { m = d; a = z; } } return a && m < 60 ? a : null; };
  /** Titik yang sedang dipakai: posisi perangkat, daerah pilihan, atau lokasi project. */
  async function titik() {
    if (D.m === 'gps') { if (!D.pos || Date.now() - D.pos.at > 12e4) { const b = D.baca; D.baca = false; D.pos = await lacak(b); } const z = await dekat(D.pos); return { ...D.pos, n: z ? z.n : 'Lokasimu', ket: z?.ket || '', luar: !z }; }
    const p = projectD(); if (!p) return D.t || null; if (geo(p)) return { ...p.geo, p }; const { a, lain } = await kenali(p.lokasi); return a ? { y: a.y, x: a.x, n: a.n, ket: a.ket, p, lain } : { p, gagal: 1 };
  }
  const peta = (q, t) => `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${t.y.toFixed(4)},${t.x.toFixed(4)},14z`, petaT = (h, t) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([h.n, h.al, t.n].filter(Boolean).join(', '))}`;
  const keluar = (h, isi, k = 'btn', l = '') => `<a class="${k}" target="_blank" rel="noopener noreferrer" href="${esc(h)}"${l ? ` aria-label="${esc(l)}" title="${esc(l.split(' ')[0])}"` : ''}>${isi}</a>`;
  const baris = (h, t) => { const w = h.p.find(hp); return `<li class="drB"><span class="drT"><b>${esc(h.n)}</b><span>${kmT(h.d)}${h.al ? ` ·\u00a0 ${esc(h.al)}` : ''}</span></span><span class="aksi">${h.p.length ? h.p.map((n, i) => `<a class="btn${i ? '' : ' telp'}" href="${telp(n)}" aria-label="Telepon ${esc(h.n)}, ${tulisNomor(n)}">${ik('telp')}${tulisNomor(n)}</a>`).join('') + (w ? keluar(`https://wa.me/${w}`, ik('wa'), 'ikb wa', `WhatsApp ${h.n}`) : '') + keluar(petaT(h, t), ik('pin'), 'ikb', `Peta ${h.n}`) : keluar(petaT(h, t), ik('pin') + 'Cari di Google Maps')}</span></li>`; };
  const bagian = (j, l, t, n) => { const [nm, i, w, r, q] = JENIS[j], m = D.lebih[j] || n; return `<section class="drS"><h3>${bulat(i, w)}${nm}</h3>${l.length ? `<ul class="daftar">${l.slice(0, m).map(h => baris(h, t)).join('')}</ul>${l.length > m ? btn(`Tampilkan lagi`, 'dr-lebih', { j, n: m + 8 }, 'tautan') : ''}` : `<p class="redup">Belum ada datanya dalam ${r} km. ${GANTI[j] ? `Hubungi <a href="tel:${GANTI[j]}">${GANTI[j]}</a>, atau ` : ''}${keluar(peta(q, t), GANTI[j] ? 'cari di Google Maps' : 'Cari di Google Maps', '')}.</p>`}</section>`; };
  const pesan = (t, O) => `Kontak darurat sekitar ${t.n}\n\n${NASIONAL.map(([n, k]) => `${n} ${k}`).join('\n')}\n${O.map((l, j) => { const x = l.filter(h => h.p.length).slice(0, j ? 1 : 2); return x.length ? `\n${JENIS[j][0]}\n${x.map(h => `${h.n}, ${tulisNomor(h.p[0])} (${kmT(h.d)})`).join('\n')}` : ''; }).filter(Boolean).join('\n')}`;
  const isian = (t, O) => { const g = GRUP.find(x => x[0] === D.g) || GRUP[0]; return `<div class="seg drG" role="group" aria-label="Jenis tempat">${GRUP.map(([k, n]) => `<button type="button" data-act="dr-grup" data-k="${k}" aria-pressed="${D.g === k}">${n}</button>`).join('')}</div><div class="drL">${g[2].map(j => bagian(j, O[j], t, D.g ? 6 : 2)).join('')}</div>
<div class="aksi drK">${keluar('https://wa.me/?text=' + encodeURIComponent(pesan(t, O)), ik('wa') + 'Kirim daftar ini ke tim')}</div><h3>Lainnya di sekitar ${esc(t.n)}</h3><div class="aksi">${LAIN.map(q => keluar(peta(q, t), ik('pin') + q)).join('')}</div>`; };
  const kotakCari = () => `<div class="drC"><label class="fld" for="dr-cari"><span>Nama kota, kecamatan, atau desa</span><input id="dr-cari" type="search" autocomplete="off" placeholder="Misalnya Solo atau Cikarang"></label><ul class="daftar" id="drH" aria-live="polite"></ul></div>`;
  /** Kartu lokasi: dari mana titiknya, dan cara menggantinya. */
  const lokasi = t => {
    const P = daftarP(), p = projectD(), g = D.m === 'gps', nm = t && !t.gagal ? `<b>${esc(t.n)}</b><span>${esc(t.ket || '')}</span>` : g ? '<b>Mencari lokasimu</b>' : p ? `<b>${esc(p.lokasi)}</b><span>Daerahnya belum dikenali. Pilih dari daftar.</span>` : '<b>Pilih daerahnya</b><span>Cari nama daerah, atau pakai lokasimu sekarang.</span>';
    return `<div class="drP">${bulat('pin', 1)}<span class="drT">${nm}</span></div>${t?.lain?.length ? `<p class="redup kecil">Ada beberapa tempat dengan nama ini. Bukan yang di atas?</p><div class="aksi">${t.lain.map(z => btn(`${esc(z.n)}, ${esc(z.ket)}`, 'dr-pilih', { n: z.n, k: z.ket, y: z.y, x: z.x })).join('')}</div>` : ''}
${!g && P.length > 1 ? `<label class="fld" for="dr-pid"><span>Project</span><select id="dr-pid">${P.map(q => `<option value="${q.id}"${q.id === p?.id ? ' selected' : ''}>${esc(q.nama)} (${esc(q.lokasi)})</option>`).join('')}</select></label>` : ''}
<div class="aksi">${g ? btn(ik('pin') + 'Baca ulang lokasiku', 'dr-gps', {}, 'utama') + (p ? btn(`Pakai lokasi project`, 'dr-ikut') : '') : btn(ik('pin') + 'Pakai lokasiku sekarang', 'dr-gps') + (D.cari || !t || t.gagal ? '' : btn('Ganti daerah', 'dr-cari'))}</div>${!g && (D.cari || !t || t.gagal) ? kotakCari() : ''}`;
  };
  const susun = (t, O, x = '') => `<div class="drA">${lokasi(t)}${x}</div>${O ? isian(t, O) : ''}`;
  /** Isi halaman disusun setelah datanya siap; hasil terakhir dipakai dulu supaya tidak berkedip. */
  async function segar() {
    const n = ++urut, e = () => n === urut && $('#drIsi'), pasang = h => { const b = e(); if (!b) return; kini = { kunci: kunci(), html: h }; const f = document.activeElement?.id === 'dr-cari' ? $('#dr-cari').value : null; b.innerHTML = h; if (f != null && $('#dr-cari')) { $('#dr-cari').value = f; $('#dr-cari').focus(); saran(); } };
    let t = null; try {
      t = await titik(); if (!t || t.gagal) return pasang(susun(t)); const O = await sekitar(t); if (O.every(l => !l.length)) return pasang(susun(t, null, '<p class="info">Daftar tempat baru tersedia untuk wilayah Indonesia.</p>')); pasang(susun(t, O));
    } catch (x) {
      const g = D.m === 'gps' && !D.pos; pasang(susun(t, null, `<p class="info">${g ? x.code === 1 ? 'Izin lokasi ditolak. Nyalakan izin lokasi untuk situs ini di pengaturan browser, atau pakai lokasi project.' : 'Lokasimu belum terbaca. Pastikan GPS menyala, lalu coba lagi.' : 'Data daerah ini belum tersimpan di perangkat dan perlu internet sekali. Nomor nasional di atas tetap bisa dihubungi.'}${g ? '' : ' ' + btn('Coba lagi', 'dr-ulang')}</p>`));
    }
  }
  const kunci = () => { const p = projectD(); return D.m === 'gps' ? 'gps' : p ? [p.id, p.lokasi, p.geo?.at].join() : 'pilih'; };
  const saran = async () => { const i = $('#dr-cari'), u = $('#drH'); if (!i || !u) return; const q = i.value; let L; try { L = await cariDaerah(q); } catch { L = null; } if ($('#dr-cari') !== i || i.value !== q) return; u.innerHTML = !L ? '<li class="redup">Perlu internet untuk mencari daerah.</li>' : L.length ? L.map(z => `<li><button type="button" class="isiK" data-act="dr-pilih" data-n="${esc(z.n)}" data-k="${esc(z.ket)}" data-y="${z.y}" data-x="${z.x}"><b>${esc(z.n)}</b><span>${esc(z.ket)}</span></button></li>`).join('') : bersih(q).length > 2 ? '<li class="redup">Tidak ditemukan. Coba nama kota atau kecamatannya.</li>' : ''; };
  document.addEventListener('input', e => { if (e.target.id === 'dr-cari') saran(); });
  document.addEventListener('change', e => { if (e.target.id === 'dr-pid') { D.pid = e.target.value; D.lebih = {}; D.cari = false; ingat(); segar(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#drIsi') && D.m === 'gps') segar(); });
  /** Data untuk project yang berjalan dan yang akan datang diambil lebih awal, supaya tetap ada tanpa sinyal. */
  let sudah = '', tunda; const siapkan = async () => { const s = daftarP().slice(0, 4).map(p => p.lokasi + (geo(p)?.at || '')).join('|'); if (!navigator.onLine || s === sudah) return; sudah = s; for (const p of daftarP().slice(0, 4)) try { const a = geo(p) || (await kenali(p.lokasi)).a; if (a) await sekitar(a); } catch { sudah = ''; return; } };
  onChange(() => { clearTimeout(tunda); tunda = setTimeout(siapkan, 1500); }); addEventListener('online', siapkan);
  const H = { darurat() {
    setTimeout(segar); const h = kini.kunci === kunci() ? kini.html : `<div class="drA"><p>Memuat daftar tempat terdekat…</p></div>`;
    return `<div class="isi sect sempitK drH"><h1>Kontak darurat</h1><div class="drN">${NASIONAL.map(([n, k, i], w) => `<a href="tel:${n}" class="${w ? '' : 'satu'}" aria-label="Telepon ${n}, ${k}">${ik(i)}<b>${n}</b><span>${k}</span></a>`).join('')}</div><p class="redup kecil">Berlaku di seluruh Indonesia. 112 belum aktif di semua daerah, jadi kalau tidak tersambung, langsung ke nomor lainnya. 133 untuk ruas tol Jasa Marga.</p><h2>Terdekat dari lokasi</h2><div id="drIsi">${h}</div><p class="redup kecil">Daftar tempat berasal dari data terbuka terbitan Desember 2026, jadi belum tentu lengkap dan nomornya bisa berubah. Coba dulu sebelum berangkat. Sumber: Overture Maps Foundation dan © kontributor OpenStreetMap.</p></div>`;
  } };
  const A = {
    'dr-grup'(d) { D.g = d.k; segar(); }, 'dr-lebih'(d) { D.lebih[d.j] = +d.n; segar(); }, 'dr-ulang': () => segar(),
    'dr-cari'() { D.cari = true; segar().then(() => $('#dr-cari')?.focus()); },
    'dr-gps'() { D.m = 'gps'; D.pos = null; D.baca = true; D.cari = false; D.lebih = {}; ingat(); kini.kunci = ''; const b = $('#drIsi .drP b'); if (b) b.textContent = 'Mencari lokasimu'; segar(); },
    'dr-ikut'() { D.m = 'project'; D.lebih = {}; ingat(); segar(); },
    async 'dr-pilih'(d) { const z = { n: d.n, ket: d.k, y: +d.y, x: +d.x, at: Date.now() }, p = projectD(); D.m = 'project'; D.cari = false; D.lebih = {}; if (p) await simpan({ ...p, geo: { ...z, l: p.lokasi } }); else { D.t = z; } ingat(); toast(`Kontak darurat memakai ${z.n}`); if (location.hash !== '#darurat') location.hash = '#darurat'; else segar(); },
    'dr-project'(d) { D.m = 'project'; D.pid = d.id; D.cari = false; D.lebih = {}; ingat(); location.hash = '#darurat'; }
  };
  /** Baris pintasan di halaman awal dan halaman project. */
  const pintas = p => p && status(p) !== 'selesai' ? `<button type="button" class="reimL drJ" data-act="dr-project" data-id="${p.id}">${bulat('sirene', 1)}<span><b>Kontak darurat di ${esc(geo(p)?.n || p.lokasi)}</b><br><small>Rumah sakit, polisi, damkar, bengkel, rental</small></span>${ik('kanan')}</button>` : '';
  return { H, A, pintas, siapkan };
}
