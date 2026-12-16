// LeadPilot – plánik reštaurácie (SVG). Používa stol.html (výber stola hosťom) a restauracia.html (obsluha, editor).
// LPPlan.svg({ plan, tables, state, selected, edit, badge, progress, clickAll, intro })
//   plan: { w, h, items: [{ k, x, y, w, h, label }] }  k = window | bar | kitchen | room | terrace | entrance | wc | wall | plant | label
//   tables: [{ id, name, seats, area, x, y, w, h, shape: 'rect'|'round', rot }]
//   state[tableId]: 'ok' (voľný pre hosťa) | 'off' (iný počet osôb) | 'taken' | 'free' | 'soon' | 'pending' | 'seated'
//   progress[tableId]: 0..1 – koľko z času pri stole už uplynulo (obsluha)
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = n => Math.round(n * 10) / 10;

  // stoličky – malé zaoblené obdĺžniky natočené k stolu
  function chairs(t) {
    const n = Math.min(t.seats || 2, 16), out = [];
    const ch = (x, y, a) => out.push(`<rect class="ch" x="-10" y="-7" width="20" height="14" rx="5" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"/>`);
    if (t.shape === 'round') {
      const cx = t.w / 2, cy = t.h / 2, R = Math.max(t.w, t.h) / 2 + 13;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; ch(cx + R * Math.cos(a), cy + R * Math.sin(a), a * 180 / Math.PI + 90); }
    } else {
      const ends = n >= 8 ? 2 : 0, side = n - ends, top = Math.ceil(side / 2), bot = side - top;
      for (let i = 0; i < top; i++) ch(t.w * (i + 1) / (top + 1), -13, 0);
      for (let i = 0; i < bot; i++) ch(t.w * (i + 1) / (bot + 1), t.h + 13, 180);
      if (ends) { ch(-13, t.h / 2, -90); ch(t.w + 13, t.h / 2, 90); }
    }
    return out.join('');
  }

  function zone(z, i) {
    const lbl = (x, y, anchor = 'middle', cls = 'zl') => z.label ? `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}">${esc(z.label)}</text>` : '';
    let body = '';
    switch (z.k) {
      case 'terrace':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18" fill="url(#lpDeck)"/><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18" fill="none" stroke="#b9a07a" stroke-width="3"/>
          ${z.h > 120 && z.w > 120 ? `<circle cx="${z.x + 28}" cy="${z.y + z.h - 28}" r="17" fill="url(#lpLeaf)"/><circle cx="${z.x + z.w - 28}" cy="${z.y + z.h - 28}" r="17" fill="url(#lpLeaf)"/>` : ''}
          ${lbl(z.x + 20, z.y + 34, 'start', 'zl tag')}`; break;
      case 'room':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16" fill="url(#lpCarpet)"/><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16" fill="none" stroke="#b8aa96" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
          ${lbl(z.x + 20, z.y + 34, 'start', 'zl tag')}`; break;
      case 'bar': {
        const n = Math.max(2, Math.floor(z.w / 46)), stools = Array.from({ length: n }, (_, k) => `<circle class="stool" cx="${f(z.x + z.w * (k + 1) / (n + 1))}" cy="${z.y + z.h + 18}" r="10"/>`).join('');
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14" fill="url(#lpWood)" filter="url(#lpSh)"/><rect x="${z.x + 10}" y="${z.y + 10}" width="${Math.max(0, z.w - 20)}" height="${Math.max(0, z.h - 20)}" rx="9" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/>${stools}
          ${lbl(z.x + z.w / 2, z.y + z.h / 2 + 7, 'middle', 'zl light')}`; break;
      }
      case 'kitchen':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="12" fill="url(#lpTile)" stroke="#cfd4da" stroke-width="3"/>${lbl(z.x + z.w / 2, z.y + z.h / 2 + 7, 'middle', 'zl muted')}`; break;
      case 'wc':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="12" fill="#eef1f4" stroke="#cfd4da" stroke-width="3"/>${lbl(z.x + z.w / 2, z.y + z.h / 2 + 7, 'middle', 'zl muted')}`; break;
      case 'window': {
        const k = Math.max(1, Math.floor(z.w / 90));
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="4" fill="url(#lpGlass)" stroke="#8fc0dc" stroke-width="2"/>
          ${Array.from({ length: k }, (_, j) => { const x = f(z.x + z.w * (j + 1) / (k + 1)); return `<line x1="${x}" y1="${z.y}" x2="${x}" y2="${z.y + z.h}" stroke="#8fc0dc" stroke-width="2"/>`; }).join('')}
          ${z.label && z.h >= 12 ? `<text class="zl wl" x="${z.x + z.w / 2}" y="${z.y + z.h / 2 + 4}" text-anchor="middle">${esc(z.label)}</text>` : ''}`; break;
      }
      case 'entrance': {
        const r = Math.min(z.w, 90), y = z.y + z.h / 2;
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="transparent"/><rect x="${z.x}" y="${y - 7}" width="${z.w}" height="14" fill="#fbfaf8"/>
          <path d="M ${z.x} ${y} A ${r} ${r} 0 0 1 ${z.x + r} ${y - r}" fill="none" stroke="#9aa1a9" stroke-width="2" stroke-dasharray="5 5"/>
          <line x1="${z.x}" y1="${y}" x2="${z.x}" y2="${y - r}" stroke="#3a3f45" stroke-width="4" stroke-linecap="round"/>
          ${z.label ? `<text class="zl door" x="${z.x + z.w / 2 + 10}" y="${y - 18}" text-anchor="middle">${esc(z.label)}</text>` : ''}`; break;
      }
      case 'wall':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="3" fill="#3a3f45"/>`; break;
      case 'plant':
        body = `<circle cx="${z.x + z.w / 2}" cy="${z.y + z.h / 2}" r="${Math.min(z.w, z.h) / 2}" fill="url(#lpLeaf)" filter="url(#lpSh)"/>`; break;
      default:
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="transparent"/>${lbl(z.x + z.w / 2, z.y + z.h / 2 + 7, 'middle', 'zl muted')}`;
    }
    return `<g class="zone z-${esc(z.k)}" data-zone="${i}">${body}</g>`;
  }

  function table(t, o, idx) {
    const st = (o.state && o.state[t.id]) || (o.edit ? 'free' : 'off');
    const sel = o.selected === t.id ? ' sel' : '';
    const cx = t.w / 2, cy = t.h / 2, round = t.shape === 'round';
    const top = round ? `<ellipse class="tb" cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}"/>` : `<rect class="tb" width="${t.w}" height="${t.h}" rx="14"/>`;
    const ring = round ? `<ellipse class="ring" cx="${cx}" cy="${cy}" rx="${cx + 8}" ry="${cy + 8}"/>` : `<rect class="ring" x="-8" y="-8" width="${t.w + 16}" height="${t.h + 16}" rx="20"/>`;
    const p = o.progress && o.progress[t.id];
    const prog = p != null ? (round ? `<ellipse class="prog" cx="${cx}" cy="${cy}" rx="${cx + 8}" ry="${cy + 8}" pathLength="100" stroke-dasharray="${f(Math.min(1, p) * 100)} 100" transform="rotate(-90 ${cx} ${cy})"/>`
      : `<rect class="prog" x="-8" y="-8" width="${t.w + 16}" height="${t.h + 16}" rx="20" pathLength="100" stroke-dasharray="${f(Math.min(1, p) * 100)} 100"/>`) : '';
    const small = t.h < 70 || t.w < 70;
    const sub = o.badge && o.badge[t.id] ? o.badge[t.id] : st === 'taken' ? 'obsadené' : st === 'seated' ? 'sedia' : `${t.seats} os.`;
    const name = String(t.name || '');
    return `<g class="tbl ${st}${sel}" data-table="${t.id}" transform="translate(${t.x} ${t.y}) rotate(${t.rot || 0} ${cx} ${cy})" tabindex="${st === 'ok' || o.edit || o.clickAll ? 0 : -1}" role="button" aria-label="Stôl ${esc(name)}, ${t.seats} miest${st === 'taken' ? ', obsadený' : ''}">
      <g class="in" style="--i:${idx}">${ring}${chairs(t)}<g filter="url(#lpSh)">${top}</g>${st === 'taken' ? (round ? `<ellipse cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}" fill="url(#lpStripe)"/>` : `<rect width="${t.w}" height="${t.h}" rx="14" fill="url(#lpStripe)"/>`) : ''}${prog}
      <text class="tn" x="${cx}" y="${cy + (small ? 8 : 3)}" text-anchor="middle">${esc(name.length > 9 ? name.slice(0, 8) + '…' : name)}</text>${small ? '' : `<text class="ts" x="${cx}" y="${cy + 21}" text-anchor="middle">${esc(sub)}</text>`}
      ${sel ? `<g class="check" transform="translate(${t.w - 2} -2)"><circle r="13"/><path d="M -5 0 L -1 4 L 6 -4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}</g>
</g>`;
  }

  function svg(o) {
    const plan = o.plan || { w: 1000, h: 700, items: [] }, W = plan.w || 1000, H = plan.h || 700;
    const items = plan.items || [];
    const under = items.map((z, i) => ['room', 'terrace'].includes(z.k) ? zone(z, i) : '').join('');
    const over = items.map((z, i) => !['room', 'terrace'].includes(z.k) ? zone(z, i) : '').join('');
    const tables = (o.tables || []).filter(t => t.x != null).map((t, i) => table(t, o, i)).join('');
    return `<svg class="lpplan${o.intro ? ' intro' : ''}${o.edit ? ' edit' : ''}" viewBox="-24 -24 ${W + 48} ${H + 48}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plánik reštaurácie">
      <defs>
        <filter id="lpSh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#2a1d10" flood-opacity=".16"/></filter>
        <pattern id="lpFloor" width="64" height="32" patternUnits="userSpaceOnUse"><rect width="64" height="32" fill="#f4ede2"/><rect width="32" height="16" fill="#f1e8db"/><rect x="32" y="16" width="32" height="16" fill="#f1e8db"/><path d="M0 16 H64 M32 0 V16 M0 16 V32 M64 16 V32" stroke="#e7dccb" stroke-width="1"/></pattern>
        <pattern id="lpDeck" width="200" height="22" patternUnits="userSpaceOnUse"><rect width="200" height="22" fill="#e2d2b4"/><rect width="200" height="20" fill="#e6d7bb"/><line x1="0" y1="21" x2="200" y2="21" stroke="#cdb994" stroke-width="2"/><line x1="130" y1="0" x2="130" y2="20" stroke="#d6c4a2" stroke-width="2"/></pattern>
        <pattern id="lpCarpet" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#ece3d6"/><circle cx="9" cy="9" r="1.4" fill="#ddd0bd"/></pattern>
        <pattern id="lpTile" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#f3f5f7"/><path d="M28 0 V28 H0" fill="none" stroke="#e1e5e9" stroke-width="2"/></pattern>
        <pattern id="lpStripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="rgba(110,118,128,.16)" stroke-width="5"/></pattern>
        <linearGradient id="lpWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a5236"/><stop offset="1" stop-color="#5b3b25"/></linearGradient>
        <linearGradient id="lpGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f2fb"/><stop offset="1" stop-color="#b9dcef"/></linearGradient>
        <radialGradient id="lpLeaf"><stop offset="0" stop-color="#8fbf73"/><stop offset=".65" stop-color="#5f9a4e"/><stop offset="1" stop-color="#3f7536"/></radialGradient>
      </defs>
      <rect x="-14" y="-14" width="${W + 28}" height="${H + 28}" rx="26" fill="#2f3439"/>
      <rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="url(#lpFloor)"/>
      ${under}${over}${tables}</svg>`;
  }

  const css = `.lpplan{width:100%;height:auto;display:block;touch-action:manipulation;font-family:inherit;-webkit-user-select:none;user-select:none}
  .lpplan .zl{font-size:21px;font-weight:700;fill:#5d5346}
  .lpplan .zl.tag{font-size:18px;font-weight:800;fill:#6b5a40;letter-spacing:.08em}
  .lpplan .zl.light{fill:#f6ead8;letter-spacing:.1em;font-size:18px}
  .lpplan .zl.muted{fill:#7b838c;font-size:18px}
  .lpplan .zl.wl{font-size:11px;fill:#3f7ea3;letter-spacing:.18em;font-weight:800}
  .lpplan .zl.door{font-size:15px;fill:#3a3f45;font-weight:800;letter-spacing:.08em}
  .lpplan .stool{fill:#3a3f45;stroke:#f4ede2;stroke-width:3}
  .lpplan .ch{fill:#cfc6b8;stroke:#f4ede2;stroke-width:2;transition:fill .25s}
  .lpplan .tb{fill:#fffdf9;stroke:#d8cfc2;stroke-width:2;transition:fill .25s,stroke .25s}
  .lpplan .ring{fill:none;stroke:transparent;stroke-width:4;transition:stroke .25s}
  .lpplan .prog{fill:none;stroke:#c0563e;stroke-width:5;stroke-linecap:round}
  .lpplan .tn{font-size:25px;font-weight:800;fill:#22262b;letter-spacing:-.01em;pointer-events:none}
  .lpplan .ts{font-size:13.5px;font-weight:600;fill:#8a8f96;pointer-events:none}
  .lpplan .tbadge{font-size:15px;font-weight:700;fill:#22262b;paint-order:stroke;stroke:#f4ede2;stroke-width:5px;stroke-linejoin:round;pointer-events:none}
  .lpplan .in{transform-box:fill-box;transform-origin:center;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
  .lpplan .tbl.ok{cursor:pointer}
  .lpplan .tbl.ok .ring{stroke:color-mix(in srgb,var(--brand,#2f6b4f) 30%,transparent)}
  .lpplan .tbl.ok .tb{stroke:var(--brand,#2f6b4f);stroke-width:3}
  .lpplan .tbl.ok .ch{fill:color-mix(in srgb,var(--brand,#2f6b4f) 50%,#fff)}
  .lpplan .tbl.ok .ts{fill:var(--brand,#2f6b4f)}
  @media (hover:hover){.lpplan .tbl.ok:hover .in{transform:translateY(-3px)}}
  .lpplan .tbl.ok:focus-visible .ring{stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.sel .in{transform:scale(1.07)}
  .lpplan .tbl.sel .ring{stroke:var(--brand,#2f6b4f);stroke-width:5}
  .lpplan .tbl.sel .tb{fill:var(--brand,#2f6b4f);stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.sel .tn,.lpplan .tbl.sel .ts{fill:#fff}
  .lpplan .tbl.sel .ch{fill:var(--brand,#2f6b4f)}
  .lpplan .check circle{fill:#17191c;stroke:#fff;stroke-width:3}
  .lpplan .tbl.taken .tb{fill:#ebe7e1;stroke:#d5cec4}.lpplan .tbl.taken .ch{fill:#ddd7ce}.lpplan .tbl.taken .tn{fill:#a49b8f}.lpplan .tbl.taken .ts{fill:#b0a89c}
  .lpplan .tbl.off{opacity:.38}
  .lpplan .tbl.free .tb{stroke:#7fae8f;stroke-width:3}.lpplan .tbl.free .ch{fill:#b9d6c3}
  .lpplan .tbl.soon .tb{fill:#fff6e3;stroke:#d99a2b;stroke-width:3}.lpplan .tbl.soon .ch{fill:#f1cf8c}.lpplan .tbl.soon .ring{stroke:#f3d79c;stroke-dasharray:6 7}
  .lpplan .tbl.pending .tb{fill:#fff6e3;stroke:#d99a2b;stroke-width:3;stroke-dasharray:7 6}.lpplan .tbl.pending .ch{fill:#f1cf8c}
  .lpplan .tbl.seated .tb{fill:#fdebe6;stroke:#d36f56;stroke-width:3}.lpplan .tbl.seated .ch{fill:#e9a48f}.lpplan .tbl.seated .ring{stroke:rgba(192,86,62,.15)}
  .lpplan .tbl.seated .ts{fill:#b04a32}
  .lpplan.edit .tbl,.lpplan.edit .zone{cursor:grab}
  .lpplan.edit .tbl.sel .in{transform:none}.lpplan.edit .tbl.sel .tb{fill:#eef1ff;stroke:#2b3cff}.lpplan.edit .tbl.sel .tn{fill:#17191c}.lpplan.edit .tbl.sel .ts{fill:#626a73}.lpplan.edit .tbl.sel .ch{fill:#aab4ff}.lpplan.edit .tbl.sel .ring{stroke:#2b3cff;stroke-dasharray:6 6}
  .lpplan.edit .zone.sel>*:first-child{stroke:#2b3cff!important;stroke-width:5!important}
  .lpplan .tbl:focus{outline:none}
  .lpplan.intro .in{animation:lpIn .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i) * 45ms)}
  @keyframes lpIn{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.lpplan .in{transition:none}.lpplan.intro .in{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  function point(svgEl, e) { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); }
  window.LPPlan = { svg, point };
})();
