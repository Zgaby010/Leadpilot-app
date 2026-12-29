// LeadPilot – bowling bar: spoločné funkcie (spojenie, formátovanie, PDF)
export const URL_ = 'https://dwthyhgwpcqrsyrshini.supabase.co', KEY = 'sb_publishable_t9AN0UpH2InYXzwVEu0jmw_9C14DZm4', TZ = 'Europe/Prague';
export const $ = s => document.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const eur = c => (c < 0 ? '−' : '') + (Math.abs(c) / 100).toFixed(2).replace('.', ',') + ' €';
export const hm = d => new Intl.DateTimeFormat('sk-SK', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(d));
export const dkey = d => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date(d));
export const addD = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dname = (k, today) => (k === today ? 'Dnes, ' : k === addD(today, 1) ? 'Zajtra, ' : k === addD(today, -1) ? 'Včera, ' : '') + new Intl.DateTimeFormat('sk-SK', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'numeric' }).format(new Date(k + 'T12:00:00Z'));
export const btn = (a, l, c = '', x = '') => `<button type="button" data-a="${a}" class="${c}" ${x}>${l}</button>`;
export const opt = (a, v) => a.map(x => `<option value="${esc(x[0])}" ${String(x[0]) === String(v) ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let tt; export const say = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3800); };
export const net = ok => { $('#net').hidden = ok; };
// každá požiadavka má časový limit, takže appka nikdy nezamrzne v čakaní
export const tfetch = (u, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); return fetch(u, { ...o, signal: c.signal }).finally(() => clearTimeout(t)); };
export async function rpc(fn, body, tries = 1) {
  for (let i = 1; ; i++) {
    try {
      const r = await tfetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error('HTTP ' + r.status); net(true); return await r.json();
    } catch (e) { if (i >= tries) { net(false); throw e; } await new Promise(f => setTimeout(f, 600 * i)); }
  }
}
export const typing = () => { const a = document.activeElement; return !!a && $('#app').contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && !/checkbox|file/.test(a.type); };
export function paint(html) { const a = document.activeElement?.id, keep = {}; document.querySelectorAll('#app [data-keep]').forEach(e => { keep[e.id] = e.value; }); $('#app').innerHTML = html; for (const k in keep) { const e = document.getElementById(k); if (e && e.dataset.keep !== undefined) e.value = keep[k]; } if (a) document.getElementById(a)?.focus({ preventScroll: true }); }
// klik → úkon; kým beží, druhé ťuknutie sa ignoruje
export function actions(A, draw) {
  let busy = false;
  const run = async (f, d) => { if (busy) return; busy = true; try { await f(d); } catch (e) { say('Nepodarilo sa, skontroluj internet a skús znova'); } finally { busy = false; draw(); } };
  $('#app').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b && A[b.dataset.a]) run(A[b.dataset.a], b.dataset); });
  return run;
}
// sťahovanie údajov zo servera; keď je obrazovka vypnutá, nič nerobí
export function poll(f, ms) { let t; const go = async () => { clearTimeout(t); if (document.visibilityState === 'visible') { try { await f(); } catch (e) { /* pás „bez spojenia“ už svieti */ } } t = setTimeout(go, ms); }; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') go(); }); return go(); }
const pins = '<svg viewBox="0 0 64 26" aria-hidden="true"><g fill="#fff" stroke="#8d1219" stroke-width="1.2">' + [5, 18, 31, 44, 57].map(x => `<path d="M${x} 2c3 0 3 4 2 7 3 5 2 13 0 15h-4c-2-2-3-10 0-15-1-3-1-7 2-7z"/>`).join('') + '</g></svg>';
export const pname = p => (p.kind === 'lane' ? 'Dráha ' : 'Stôl ') + p.n;
export const map = (pl, f) => { const b = p => { const x = f(p), L = p.kind === 'lane'; return `<button type="button" class="${L ? 'lane' : 'tb'} ${x.c || ''}" data-a="${x.a}" data-p="${p.id}" ${x.off ? 'disabled' : ''} aria-label="${esc(pname(p) + ', ' + x.l)}">${L ? pins : ''}<b>${p.n}</b><span class="tag">${esc(x.l)}</span></button>`; };
  return `<div class="map"><p class="ml">Dráhy</p><div class="lanes">${pl.filter(p => p.kind === 'lane').map(b).join('')}</div><p class="ml" style="margin-top:12px">Stoly</p><div class="tabs">${pl.filter(p => p.kind !== 'lane').map(b).join('')}</div></div>`; };
export const save = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
// jednoduché PDF: text sa nakreslí na stranu A4 (funguje aj so slovenskými znakmi)
export function pdf(rows){const W=1240,H=1754,pages=[];let c,x,y;const np=()=>{c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';y=130;pages.push(c)};np();
 for(const [l,r='',z=26,b=0] of rows){if(y>H-110)np();x.font=(b?'700 ':'400 ')+z+'px Arial,sans-serif';x.textAlign='left';x.fillText(l,90,y,r?820:1060);x.textAlign='right';x.fillText(r,W-90,y);y+=z*1.65}
 const enc=new TextEncoder(),out=[],off=[];let len=0;const put=a=>{const u=typeof a==='string'?enc.encode(a):a;out.push(u);len+=u.length},obj=(n,f)=>{off[n]=len;put(n+' 0 obj\n');f();put('\nendobj\n')};
 put('%PDF-1.4\n');obj(1,()=>put('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`));
 pages.forEach((p,i)=>{const n=3+i*3,j=Uint8Array.from(atob(p.toDataURL('image/jpeg',.9).split(',')[1]),c=>c.charCodeAt(0)),s='q 595 0 0 842 0 0 cm /I Do Q';
  obj(n,()=>put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+1} 0 R>>>>/Contents ${n+2} 0 R>>`));obj(n+1,()=>{put(`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`);put(j);put('\nendstream')});obj(n+2,()=>put(`<</Length ${s.length}>>stream\n${s}\nendstream`))});
 const at=len,N=off.length;put(`xref\n0 ${N}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer<</Size ${N}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);return new Blob(out,{type:'application/pdf'})}
