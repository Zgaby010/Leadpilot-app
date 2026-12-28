// LeadPilot – plánik reštaurácie (SVG). Používa stol.html (výber stola hosťom) a restauracia.html (obsluha, editor).
// LPPlan.svg({ plan, tables, state, selected, edit, badge, progress, clickAll, intro })
//   plan: { w, h, items: [{ k, x, y, w, h, label }] }  k = window | bar | kitchen | room | terrace | entrance | wc | wall | plant | label
//   tables: [{ id, name, seats, area, x, y, w, h, shape: 'rect'|'round', rot }]
//   state[tableId]: 'ok' (voľný pre hosťa) | 'off' (iný počet osôb) | 'taken' | 'free' | 'soon' | 'pending' | 'seated'
//   progress[tableId]: 0..1 – koľko z času pri stole už uplynulo (obsluha)
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = n => Math.round(n * 10) / 10;

  // stoličky s operadlom (natočené k stolu) + prestretie (tanier a pohár) pri každom mieste
  function places(t) {
    const n = Math.min(t.seats || 2, 16), P = [];
    if (t.shape === 'round') {
      const cx = t.w / 2, cy = t.h / 2, R = Math.max(t.w, t.h) / 2 + 14, r = Math.min(t.w, t.h) / 2 - 13;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; P.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a: a * 180 / Math.PI + 90, px: cx + r * Math.cos(a), py: cy + r * Math.sin(a) }); }
    } else {
      const ends = n >= 8 ? 2 : 0, side = n - ends, top = Math.ceil(side / 2), bot = side - top;
      for (let i = 0; i < top; i++) { const x = t.w * (i + 1) / (top + 1); P.push({ x, y: -14, a: 0, px: x, py: 12 }); }
      for (let i = 0; i < bot; i++) { const x = t.w * (i + 1) / (bot + 1); P.push({ x, y: t.h + 14, a: 180, px: x, py: t.h - 12 }); }
      if (ends) { P.push({ x: -14, y: t.h / 2, a: -90, px: 12, py: t.h / 2 }); P.push({ x: t.w + 14, y: t.h / 2, a: 90, px: t.w - 12, py: t.h / 2 }); }
    }
    return P;
  }
  const chairs = (P) => P.map(p => `<g class="ch" transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(p.a)})"><rect class="cs" x="-10" y="-6" width="20" height="14" rx="5"/><rect class="cb" x="-11" y="-10" width="22" height="6" rx="3"/></g>`).join('');
  const settings = (P, t) => (t.w < 70 || t.h < 60) && t.shape !== 'round' ? '' : P.map(p => `<g class="pl" transform="translate(${f(p.px)} ${f(p.py)})"><circle r="7.2"/><circle class="pi" r="4"/><circle class="gl" cx="9" cy="-6" r="2.6"/></g>`).join('');

  function zone(z, i) {
    const lbl = (x, y, anchor = 'middle', cls = 'zl') => {
      if (!z.label) return '';
      if (PORTRAIT && anchor === 'start') { x = z.x + 34; y = z.y + z.h - 20; }
      return `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}"${PORTRAIT ? ` transform="rotate(-90 ${f(x)} ${f(y)})"` : ''}>${esc(z.label)}</text>`;
    };
    let body = '';
    switch (z.k) {
      case 'terrace':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18" fill="url(#lpDeck)"/><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18" fill="none" stroke="#b9a07a" stroke-width="3"/>
          ${z.h > 120 && z.w > 120 ? zone({ k: 'plant', x: z.x + 10, y: z.y + z.h - 46, w: 36, h: 36 }, -1) + zone({ k: 'plant', x: z.x + z.w - 46, y: z.y + z.h - 46, w: 36, h: 36 }, -1) : ''}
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
          ${z.label && z.h >= 12 && !PORTRAIT ? `<text class="zl wl" x="${z.x + z.w / 2}" y="${z.y + z.h / 2 + 4}" text-anchor="middle">${esc(z.label)}</text>` : ''}`; break;
      }
      case 'entrance': {
        const r = Math.min(z.w, 90), y = z.y + z.h / 2;
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="transparent"/><rect x="${z.x}" y="${y - 7}" width="${z.w}" height="14" fill="#fbfaf8"/>
          <path d="M ${z.x} ${y} A ${r} ${r} 0 0 1 ${z.x + r} ${y - r}" fill="none" stroke="#9aa1a9" stroke-width="2" stroke-dasharray="5 5"/>
          <line x1="${z.x}" y1="${y}" x2="${z.x}" y2="${y - r}" stroke="#3a3f45" stroke-width="4" stroke-linecap="round"/>
          ${z.label ? `<text class="zl door" x="${z.x + z.w / 2 + 10}" y="${y - 18}" text-anchor="middle"${PORTRAIT ? ` transform="rotate(-90 ${z.x + z.w / 2 + 10} ${y - 18})"` : ''}>${esc(z.label)}</text>` : ''}`; break;
      }
      case 'wall':
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="3" fill="#3a3f45"/>`; break;
      case 'plant': {
        const cx = z.x + z.w / 2, cy = z.y + z.h / 2, r = Math.min(z.w, z.h) / 2;
        body = `<g filter="url(#lpSh)"><circle cx="${cx}" cy="${cy}" r="${f(r * .55)}" fill="#8a6a4a"/>${[0, 60, 120, 180, 240, 300].map((a, k) => `<ellipse cx="${cx}" cy="${f(cy - r * .45)}" rx="${f(r * .32)}" ry="${f(r * .58)}" fill="${['#5f9a4e', '#4f8a42', '#6faa5b'][k % 3]}" transform="rotate(${a + 15} ${cx} ${cy})"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="${f(r * .22)}" fill="#7db866"/></g>`; break;
      }
      default:
        body = `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="transparent"/>${lbl(z.x + z.w / 2, z.y + z.h / 2 + 7, 'middle', 'zl muted')}`;
    }
    return `<g class="zone z-${esc(z.k)}" data-zone="${i}">${body}</g>`;
  }

  function table(t, o, idx) {
    const st = (o.state && o.state[t.id]) || (o.edit ? 'free' : 'off');
    const sel = o.selected === t.id ? ' sel' : '';
    const cx = t.w / 2, cy = t.h / 2, round = t.shape === 'round', P = places(t);
    const top = round ? `<ellipse class="tb" cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}"/><ellipse class="tl" cx="${cx}" cy="${cy}" rx="${cx - 5}" ry="${cy - 5}"/>`
      : `<rect class="tb" width="${t.w}" height="${t.h}" rx="14"/><rect class="tl" x="5" y="5" width="${t.w - 10}" height="${t.h - 10}" rx="10"/>`;
    const ring = round ? `<ellipse class="ring" cx="${cx}" cy="${cy}" rx="${cx + 9}" ry="${cy + 9}"/>` : `<rect class="ring" x="-9" y="-9" width="${t.w + 18}" height="${t.h + 18}" rx="21"/>`;
    const p = o.progress && o.progress[t.id];
    const prog = p != null ? (round ? `<ellipse class="prog" cx="${cx}" cy="${cy}" rx="${cx + 9}" ry="${cy + 9}" pathLength="100" stroke-dasharray="${f(Math.min(1, p) * 100)} 100" transform="rotate(-90 ${cx} ${cy})"/>`
      : `<rect class="prog" x="-9" y="-9" width="${t.w + 18}" height="${t.h + 18}" rx="21" pathLength="100" stroke-dasharray="${f(Math.min(1, p) * 100)} 100"/>`) : '';
    const small = t.h < 70 || t.w < 70;
    const sub = o.badge && o.badge[t.id] ? o.badge[t.id] : st === 'taken' ? 'obsadené' : st === 'seated' ? 'sedia' : `${t.seats} os.`;
    const name = String(t.name || '');
    // texty vždy vodorovne: proti otočeniu stola (a plániku na výšku)
    const tr = (t.rot || 0) + (o.portrait ? 90 : 0);
    const rt = tr ? ` transform="rotate(${-tr} ${cx} ${cy})"` : '';
    return `<g class="tbl ${st}${sel}" data-table="${t.id}" transform="translate(${t.x} ${t.y}) rotate(${t.rot || 0} ${cx} ${cy})" tabindex="${st === 'ok' || o.edit || o.clickAll ? 0 : -1}" role="button" aria-label="Stôl ${esc(name)}, ${t.seats} miest${st === 'taken' ? ', obsadený' : ''}">
      <g class="in" style="--i:${idx}">${ring}${chairs(P)}<g filter="url(#lpSh)">${top}</g>${settings(P, t)}${st === 'taken' ? (round ? `<ellipse cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}" fill="url(#lpStripe)"/>` : `<rect width="${t.w}" height="${t.h}" rx="14" fill="url(#lpStripe)"/>`) : ''}${prog}
      <g${rt}><text class="tn" x="${cx}" y="${cy + (small ? 8 : -1)}" text-anchor="middle">${esc(name.length > 9 ? name.slice(0, 8) + '…' : name)}</text>${small ? '' : `<text class="ts" x="${cx}" y="${cy + 16}" text-anchor="middle">${esc(sub)}</text>`}</g>
      ${sel ? `<g class="check" transform="translate(${o.portrait ? 2 : t.w - 2} -2)"><circle r="13"/><path d="M -5 0 L -1 4 L 6 -4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}</g></g>`;
  }

  function svg(o) {
    const plan = o.plan || { w: 1000, h: 700, items: [] }, W = plan.w || 1000, H = plan.h || 700;
    const items = plan.items || [];
    PORTRAIT = !!o.portrait; PH = H;
    const under = items.map((z, i) => ['room', 'terrace'].includes(z.k) ? zone(z, i) : '').join('');
    const over = items.map((z, i) => !['room', 'terrace'].includes(z.k) ? zone(z, i) : '').join('');
    const tables = (o.tables || []).filter(t => t.x != null).map((t, i) => table(t, o, i)).join('');
    const VW = o.portrait ? H : W, VH = o.portrait ? W : H;
    const inner = `<rect x="-14" y="-14" width="${W + 28}" height="${H + 28}" rx="26" fill="#2f3439"/>
      <rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="url(#lpFloor)"/><rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="url(#lpLight)"/>
      ${under}${over}${tables}<rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="6"/>`;
    return `<svg class="lpplan${o.intro ? ' intro' : ''}${o.edit ? ' edit' : ''}${o.portrait ? ' portrait' : ''}" viewBox="-24 -24 ${VW + 48} ${VH + 48}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plánik reštaurácie">
      <defs>
        <filter id="lpSh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#2a1d10" flood-opacity=".18"/></filter>
        <pattern id="lpFloor" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="56" height="56" fill="#efe4d3"/>
          <rect x="0" y="0" width="28" height="14" fill="#f3e9da"/><rect x="28" y="14" width="28" height="14" fill="#ecdfcc"/><rect x="0" y="28" width="28" height="14" fill="#ecdfcc"/><rect x="28" y="42" width="28" height="14" fill="#f3e9da"/>
          <rect x="28" y="0" width="14" height="14" fill="#f0e5d5"/><rect x="0" y="14" width="14" height="14" fill="#f1e6d7"/>
          <path d="M0 14H56M0 28H56M0 42H56M28 0V56" stroke="#e2d5c1" stroke-width="1"/></pattern>
        <radialGradient id="lpLight" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#fff6e6" stop-opacity=".55"/><stop offset=".6" stop-color="#fff6e6" stop-opacity="0"/><stop offset="1" stop-color="#5a4630" stop-opacity=".10"/></radialGradient>
        <pattern id="lpDeck" width="200" height="22" patternUnits="userSpaceOnUse"><rect width="200" height="22" fill="#dcc8a6"/><rect width="200" height="20" fill="#e3d1b1"/><line x1="0" y1="21" x2="200" y2="21" stroke="#c7b088" stroke-width="2"/><line x1="130" y1="0" x2="130" y2="20" stroke="#d1bc96" stroke-width="2"/><circle cx="8" cy="10" r="1" fill="#b39a72"/><circle cx="122" cy="10" r="1" fill="#b39a72"/></pattern>
        <pattern id="lpCarpet" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#e9dccb"/><path d="M0 9h18M9 0v18" stroke="#e1d2bf" stroke-width="1"/></pattern>
        <pattern id="lpTile" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#f3f5f7"/><path d="M28 0 V28 H0" fill="none" stroke="#e1e5e9" stroke-width="2"/></pattern>
        <pattern id="lpStripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="rgba(110,118,128,.16)" stroke-width="5"/></pattern>
        <linearGradient id="lpWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a5236"/><stop offset="1" stop-color="#5b3b25"/></linearGradient>
        <linearGradient id="lpGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f2fb"/><stop offset="1" stop-color="#b9dcef"/></linearGradient>
      </defs>
      ${o.portrait ? `<g transform="translate(${H} 0) rotate(90)">${inner}</g>` : inner}</svg>`;
  }
  let PORTRAIT = false, PH = 700;

  const css = `.lpplan{width:100%;height:auto;display:block;touch-action:manipulation;font-family:inherit;-webkit-user-select:none;user-select:none}
  .lpplan .zl{font-size:21px;font-weight:700;fill:#5d5346}
  .lpplan .zl.tag{font-size:18px;font-weight:800;fill:#6b5a40;letter-spacing:.08em}
  .lpplan .zl.light{fill:#f6ead8;letter-spacing:.1em;font-size:18px}
  .lpplan .zl.muted{fill:#7b838c;font-size:18px}
  .lpplan .zl.wl{font-size:11px;fill:#3f7ea3;letter-spacing:.18em;font-weight:800}
  .lpplan .zl.door{font-size:15px;fill:#3a3f45;font-weight:800;letter-spacing:.08em}
  .lpplan .stool{fill:#3a3f45;stroke:#f4ede2;stroke-width:3}
  .lpplan .ch .cs{fill:#d3c8b8;transition:fill .25s}.lpplan .ch .cb{fill:#b7a891;transition:fill .25s}
  .lpplan .pl circle{fill:#fff;stroke:#dcd4c8;stroke-width:1.4}.lpplan .pl .pi{fill:none;stroke:#ebe5dc}.lpplan .pl .gl{fill:#e8f3f8;stroke:#b8cfda}
  .lpplan .tl{fill:none;stroke:rgba(0,0,0,.05);stroke-width:1.5}
  .lpplan .tb{fill:#fffdf9;stroke:#d8cfc2;stroke-width:2;transition:fill .25s,stroke .25s}
  .lpplan .ring{fill:none;stroke:transparent;stroke-width:4;transition:stroke .25s}
  .lpplan .prog{fill:none;stroke:#c0563e;stroke-width:5;stroke-linecap:round}
  .lpplan .tn{font-size:24px;font-weight:800;fill:#22262b;letter-spacing:-.01em;pointer-events:none}
  .lpplan .ts{font-size:13.5px;font-weight:600;fill:#8a8f96;pointer-events:none}
  .lpplan .tbadge{font-size:15px;font-weight:700;fill:#22262b;paint-order:stroke;stroke:#f4ede2;stroke-width:5px;stroke-linejoin:round;pointer-events:none}
  .lpplan .in{transform-box:fill-box;transform-origin:center;transition:transform .25s cubic-bezier(.2,.8,.2,1)}
  .lpplan .tbl.ok{cursor:pointer}
  .lpplan .tbl.ok .ring{stroke:color-mix(in srgb,var(--brand,#2f6b4f) 30%,transparent)}
  .lpplan .tbl.ok .tb{stroke:var(--brand,#2f6b4f);stroke-width:3}
  .lpplan .tbl.ok .ch .cs{fill:color-mix(in srgb,var(--brand,#2f6b4f) 42%,#fff)}.lpplan .tbl.ok .ch .cb{fill:color-mix(in srgb,var(--brand,#2f6b4f) 70%,#fff)}
  .lpplan .tbl.ok .ts{fill:var(--brand,#2f6b4f)}
  @media (hover:hover){.lpplan .tbl.ok:hover .in{transform:translateY(-3px)}}
  .lpplan .tbl.ok:focus-visible .ring{stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.sel .in{transform:scale(1.07)}
  .lpplan .tbl.sel .ring{stroke:var(--brand,#2f6b4f);stroke-width:5}
  .lpplan .tbl.sel .tb{fill:var(--brand,#2f6b4f);stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.sel .tn,.lpplan .tbl.sel .ts{fill:#fff}
  .lpplan .tbl.sel .ch .cs,.lpplan .tbl.sel .ch .cb{fill:var(--brand,#2f6b4f)}.lpplan .tbl.sel .pl circle{fill:rgba(255,255,255,.22);stroke:rgba(255,255,255,.5)}
  .lpplan .check circle{fill:#17191c;stroke:#fff;stroke-width:3}
  .lpplan .tbl.taken .tb{fill:#ebe7e1;stroke:#d5cec4}.lpplan .tbl.taken .ch .cs,.lpplan .tbl.taken .ch .cb{fill:#ddd7ce}.lpplan .tbl.taken .pl{opacity:.4}.lpplan .tbl.taken .tn{fill:#a49b8f}.lpplan .tbl.taken .ts{fill:#b0a89c}
  .lpplan .tbl.off{opacity:.38}
  .lpplan .tbl.free .tb{stroke:#7fae8f;stroke-width:3}.lpplan .tbl.free .ch .cs{fill:#c4dccc}.lpplan .tbl.free .ch .cb{fill:#9cc3aa}
  .lpplan .tbl.soon .tb{fill:#fff6e3;stroke:#d99a2b;stroke-width:3}.lpplan .tbl.soon .ch .cs{fill:#f3d79c}.lpplan .tbl.soon .ch .cb{fill:#e2b55e}.lpplan .tbl.soon .ring{stroke:#f3d79c;stroke-dasharray:6 7}
  .lpplan .tbl.pending .tb{fill:#fff6e3;stroke:#d99a2b;stroke-width:3;stroke-dasharray:7 6}.lpplan .tbl.pending .ch .cs{fill:#f3d79c}.lpplan .tbl.pending .ch .cb{fill:#e2b55e}
  .lpplan .tbl.seated .tb{fill:#fdebe6;stroke:#d36f56;stroke-width:3}.lpplan .tbl.seated .ch .cs{fill:#eeb3a3}.lpplan .tbl.seated .ch .cb{fill:#d9826b}.lpplan .tbl.seated .ring{stroke:rgba(192,86,62,.15)}
  .lpplan .tbl.seated .ts{fill:#b04a32}
  .lpplan.edit .tbl,.lpplan.edit .zone{cursor:grab}
  .lpplan.edit .tbl.sel .in{transform:none}.lpplan.edit .tbl.sel .tb{fill:#eef1ff;stroke:#2b3cff}.lpplan.edit .tbl.sel .tn{fill:#17191c}.lpplan.edit .tbl.sel .ts{fill:#626a73}.lpplan.edit .tbl.sel .ch .cs,.lpplan.edit .tbl.sel .ch .cb{fill:#aab4ff}.lpplan.edit .tbl.sel .ring{stroke:#2b3cff;stroke-dasharray:6 6}
  .lpplan.edit .zone.sel>*:first-child{stroke:#2b3cff!important;stroke-width:5!important}
  .lpplan .tbl:focus{outline:none}
  .lpplan.intro .in{animation:lpIn .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i) * 45ms)}
  @keyframes lpIn{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.lpplan .in{transition:none}.lpplan.intro .in{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  function point(svgEl, e) { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); }
  window.LPPlan = { svg, point };
})();
