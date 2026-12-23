// Email dari pengirim pilihan: dibaca langsung dari Gmail pengguna, hanya baca, dan hanya disimpan di memori.
import { kv, get, simpan, esc } from './core.js';
import * as G from './drive.js';

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
export const atur = () => get('set:surat') || { id: 'set:surat', t: 'set', dari: [] };
export const S = { l: [], st: '', at: 0, baru: 0 }; const dengar = []; export const onSurat = f => dengar.push(f); const kabar = b => dengar.forEach(f => f(b));
export const siap = () => G.siap() && G.punya('gmail');
const b64 = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const kepala = (p, n) => p.headers?.find(h => h.name.toLowerCase() === n)?.value || '';
export const orang = s => { const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>/.exec(s); return m ? { nama: m[1] || m[2], email: m[2].toLowerCase() } : { nama: s.trim(), email: s.trim().toLowerCase() }; };
const J = u => G.panggil(API + u);
export async function muat(paksa) {
  const dari = atur().dari; if (!siap() || !dari.length) { S.l = []; kabar(); return; } if (S.jalan || (!paksa && Date.now() - S.at < 9e4)) return; S.jalan = true; if (!S.at) { S.st = 'busy'; kabar(); }
  try {
    const r = await J('/messages?' + new URLSearchParams({ q: `from:(${dari.join(' OR ')}) newer_than:180d`, maxResults: '30' })), ada = new Map(S.l.map(x => [x.id, x])), l = [];
    for (let i = 0; i < (r.messages || []).length; i += 8) l.push(...await Promise.all(r.messages.slice(i, i + 8).map(async m => { const d = await J(`/messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`), o = orang(kepala(d.payload, 'from')); return { ...ada.get(m.id), id: m.id, ...o, judul: kepala(d.payload, 'subject') || '(tanpa judul)', at: +d.internalDate, cuplik: d.snippet || '', baru: d.labelIds?.includes('UNREAD') && !kv.get('sb', []).includes(m.id) }; })));
    // Gmail mencocokkan bagian nama juga, jadi alamatnya dipastikan lagi di sini
    S.l = l.filter(x => dari.some(d => d.startsWith('@') ? x.email.endsWith(d) : x.email === d)).sort((a, b) => b.at - a.at); S.st = ''; S.at = Date.now(); const lihat = kv.get('sl', 0), br = S.l.filter(x => x.baru && x.at > lihat); if (S.l[0]) kv.set('sl', Math.max(lihat, S.l[0].at)); S.baru = S.l.filter(x => x.baru).length; kabar(lihat ? br : []);
  } catch (e) { S.st = e.code === 401 ? 'login' : e.code === 403 ? 'Gmail menolak. Pastikan Gmail API sudah aktif di Google Cloud dan izinnya dicentang.' : e.message; S.at = Date.now(); kabar(); } finally { S.jalan = false; }
}
export const dibaca = id => { kv.set('sb', [id, ...kv.get('sb', []).filter(x => x !== id)].slice(0, 300)); const x = S.l.find(x => x.id === id); if (x) x.baru = false; S.baru = S.l.filter(x => x.baru).length; kabar(); };
export async function isi(id) {
  const d = await J(`/messages/${id}?format=full`), r = { html: '', teks: '', lampiran: [], cid: {} }, jalan = p => { const n = p.filename, c = kepala(p, 'content-id').replace(/[<>]/g, ''); if (p.parts) return p.parts.forEach(jalan); if (n || p.body?.attachmentId) { const o = { nama: n || 'lampiran', mime: p.mimeType, id: p.body.attachmentId, data: p.body.data, besar: p.body.size || 0, pesan: id }; if (c && /^image\//.test(p.mimeType)) r.cid[c] = o; if (n && !(c && /inline/i.test(kepala(p, 'content-disposition')))) r.lampiran.push(o); return; } if (!p.body?.data) return; const cs = /charset="?([^";]+)/i.exec(kepala(p, 'content-type'))?.[1] || 'utf-8', t = (() => { try { return new TextDecoder(cs).decode(b64(p.body.data)); } catch { return new TextDecoder().decode(b64(p.body.data)); } })(); if (p.mimeType === 'text/html') r.html += t; else if (p.mimeType === 'text/plain') r.teks += t; };
  jalan(d.payload); for (const [c, o] of Object.entries(r.cid)) if (r.html.includes('cid:' + c) && o.besar < 4e6) { const b = await lampiran(o), u = await new Promise(a => { const f = new FileReader(); f.onload = () => a(f.result); f.readAsDataURL(b); }); r.html = r.html.split('cid:' + c).join(u); } r.jauh = /<img[^>]+src\s*=\s*["']?https?:/i.test(r.html); r.kepada = kepala(d.payload, 'to'); return r;
}
export async function lampiran(o) { const d = o.data || (await J(`/messages/${o.pesan}/attachments/${o.id}`)).data; return new Blob([b64(d)], { type: o.mime || 'application/octet-stream' }); }
/** Isi email tampil di bingkai terkunci: tanpa skrip, tanpa gambar pelacak dari luar. */
export const bingkai = r => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><meta name="viewport" content="width=device-width"><base target="_blank"><style>body{margin:14px;font:16px/1.5 Arial,sans-serif;color:#10192e;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}pre{white-space:pre-wrap;font:inherit;margin:0}</style></head><body>${r.html || `<pre>${esc(r.teks || 'Email ini tidak berisi tulisan.').replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" rel="noopener">${u}</a>`)}</pre>`}</body></html>`;
export const tambah = l => simpan({ ...atur(), dari: [...new Set([...atur().dari, ...l])] });
export const kurangi = e => simpan({ ...atur(), dari: atur().dari.filter(x => x !== e) });
setInterval(() => { if (!document.hidden) muat(); }, 12e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) muat(); });
