// LeadPilot – kreslenie plániku reštaurácie (SVG). Používa stol.html (výber stola hosťom) a restauracia.html (obsluha, editor).
// LPPlan.svg({ plan, tables, state, selected, edit }) -> SVG reťazec
//   plan: { w, h, items: [{ k: 'window'|'bar'|'kitchen'|'room'|'terrace'|'entrance'|'wc'|'wall'|'label', x, y, w, h, label }] }
//   tables: [{ id, name, seats, x, y, w, h, shape: 'rect'|'round', rot }]
//   state: { [tableId]: 'ok' | 'off' | 'taken' | 'seated' | 'soon' | 'free' }, selected: tableId
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ZONE = {
    window: { fill: '#d9ecf7', stroke: '#8cbcd8', text: '#3f6f8c' },
    bar: { fill: '#efe7da', stroke: '#c9b89a', text: '#6f5a37' },
    kitchen: { fill: 'url(#lpHatch)', stroke: '#c5c9ce', text: '#6b7178' },
    room: { fill: 'none', stroke: '#9aa1a9', text: '#626a73', dash: '10 8' },
    terrace: { fill: '#eaf3e6', stroke: '#9cc28a', text: '#4f7a3d', dash: '10 8' },
    entrance: { fill: '#ffffff', stroke: '#ffffff', text: '#17191c' },
    wc: { fill: '#eef0f2', stroke: '#c5c9ce', text: '#6b7178' },
    wall: { fill: '#3a3f45', stroke: '#3a3f45', text: '#ffffff' },
    label: { fill: 'none', stroke: 'none', text: '#626a73' },
  };
  function seats(t) {
    const n = Math.min(t.seats || 2, 14), r = 7, out = [];
    if (t.shape === 'round') {
      const cx = t.w / 2, cy = t.h / 2, R = Math.max(t.w, t.h) / 2 + 11;
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    } else {
      const top = Math.ceil(n / 2), bot = n - top;
      for (let i = 0; i < top; i++) out.push([t.w * (i + 1) / (top + 1), -11]);
      for (let i = 0; i < bot; i++) out.push([t.w * (i + 1) / (bot + 1), t.h + 11]);
    }
    return out.map(([x, y]) => `<circle class="seat" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join('');
  }
  function svg(o) {
    const plan = o.plan || { w: 1000, h: 700, items: [] }, W = plan.w || 1000, H = plan.h || 700;
    const items = (plan.items || []).map((z, i) => {
      const s = ZONE[z.k] || ZONE.room;
      const corner = z.k === 'room' || z.k === 'terrace', thin = z.h < 34 && z.k !== 'entrance' && z.k !== 'label';
      const ly = corner ? z.y + 26 : thin ? z.y + z.h / 2 + 5 : z.y + z.h / 2 + 7;
      const lbl = z.label ? `<text class="zl${thin ? ' sm' : ''}" x="${corner ? z.x + 14 : z.x + z.w / 2}" y="${ly}" text-anchor="${corner ? 'start' : 'middle'}" fill="${s.text}">${esc(z.label)}${z.k === 'entrance' ? ' ↓' : ''}</text>` : '';
      return `<g class="zone" data-zone="${i}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="${z.k === 'window' || z.k === 'wall' ? 3 : 10}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="3" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>${lbl}</g>`;
    }).join('');
    const tables = (o.tables || []).filter(t => t.x != null).map(t => {
      const st = (o.state && o.state[t.id]) || (o.edit ? 'free' : 'off');
      const sel = o.selected === t.id ? ' sel' : '';
      const body = t.shape === 'round'
        ? `<ellipse class="tb" cx="${t.w / 2}" cy="${t.h / 2}" rx="${t.w / 2}" ry="${t.h / 2}"/>`
        : `<rect class="tb" width="${t.w}" height="${t.h}" rx="12"/>`;
      const cx = t.w / 2, cy = t.h / 2;
      return `<g class="tbl ${st}${sel}" data-table="${t.id}" transform="translate(${t.x} ${t.y}) rotate(${t.rot || 0} ${cx} ${cy})" tabindex="${st === 'ok' || o.edit || o.clickAll ? 0 : -1}" role="button" aria-label="Stôl ${esc(t.name)}, ${t.seats} miest">
        ${seats(t)}${body}<text class="tn" x="${cx}" y="${cy + (t.h > 60 ? -2 : 5)}" text-anchor="middle">${esc(t.name)}</text>${t.h > 60 ? `<text class="ts" x="${cx}" y="${cy + 18}" text-anchor="middle">${t.seats} miest</text>` : ''}
        ${o.badge && o.badge[t.id] ? `<text class="tbadge" x="${cx}" y="${t.h + 34}" text-anchor="middle">${esc(o.badge[t.id])}</text>` : ''}</g>`;
    }).join('');
    return `<svg class="lpplan" viewBox="-20 -20 ${W + 40} ${H + 40}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plánik reštaurácie">
      <defs><pattern id="lpHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#f1f2f4"/><line x1="0" y1="0" x2="0" y2="10" stroke="#dde0e4" stroke-width="4"/></pattern></defs>
      <rect x="0" y="0" width="${W}" height="${H}" rx="16" fill="#fbfaf8" stroke="#3a3f45" stroke-width="6"/>
      ${items}${tables}</svg>`;
  }
  // štýly – vložia sa raz; farby sa riadia premennou --brand
  const css = `.lpplan{width:100%;height:auto;display:block;touch-action:manipulation;font-family:system-ui,-apple-system,sans-serif}
  .lpplan .zl{font-size:22px;font-weight:700}.lpplan .zl.sm{font-size:13px;letter-spacing:.04em}
  .lpplan .seat{fill:#d5d9de}
  .lpplan .tb{fill:#fff;stroke:#9aa1a9;stroke-width:3}
  .lpplan .tn{font-size:24px;font-weight:800;fill:#17191c}
  .lpplan .ts{font-size:14px;fill:#626a73}
  .lpplan .tbadge{font-size:15px;font-weight:700;fill:#17191c;paint-order:stroke;stroke:#fbfaf8;stroke-width:4px}
  .lpplan .tbl.ok{cursor:pointer}
  .lpplan .tbl.ok .tb{fill:color-mix(in srgb,var(--brand,#2f6b4f) 14%,#fff);stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.ok .seat{fill:color-mix(in srgb,var(--brand,#2f6b4f) 45%,#fff)}
  .lpplan .tbl.ok:hover .tb,.lpplan .tbl.ok:focus .tb{stroke-width:5}
  .lpplan .tbl.sel .tb{fill:var(--brand,#2f6b4f);stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.sel .tn,.lpplan .tbl.sel .ts{fill:#fff}
  .lpplan .tbl.sel .seat{fill:var(--brand,#2f6b4f)}
  .lpplan .tbl.taken .tb{fill:#eceef0;stroke:#c5c9ce}.lpplan .tbl.taken .tn{fill:#9aa1a9}.lpplan .tbl.taken .ts{fill:#b3b8be}
  .lpplan .tbl.off{opacity:.45}
  .lpplan .tbl.free .tb{fill:#fff;stroke:var(--brand,#2f6b4f)}
  .lpplan .tbl.seated .tb{fill:#fde4df;stroke:#c0563e}.lpplan .tbl.seated .seat{fill:#e8a597}
  .lpplan .tbl.soon .tb{fill:#fff1d6;stroke:#d08a12}.lpplan .tbl.soon .seat{fill:#f0c46c}
  .lpplan .tbl.pending .tb{fill:#fff1d6;stroke:#d08a12;stroke-dasharray:8 6}
  .lpplan.edit .tbl,.lpplan.edit .zone{cursor:grab}
  .lpplan.edit .tbl.sel .tb{fill:#eef0ff}.lpplan.edit .tbl.sel .tn{fill:#17191c}.lpplan.edit .tbl.sel .ts{fill:#626a73}
  .lpplan.edit .tbl.sel .tb,.lpplan.edit .zone.sel rect{stroke:#2b3cff;stroke-width:5}
  .lpplan .tbl:focus{outline:none}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);
  // prevod súradníc klik/ťuk -> plánik
  function point(svgEl, e) { const p = svgEl.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svgEl.getScreenCTM().inverse()); }
  window.LPPlan = { svg, point, ZONE };
})();
