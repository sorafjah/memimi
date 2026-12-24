// 3Dの中のものに付ける名前の札。上と下の列にならべて、線でつなぐ
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mk = (s, t) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); s.append(e); return e; };
export class Labels {
  constructor(host) { this.host = host; this.svg = mk({ append: e => host.append(e) }, 'svg'); this.svg.setAttribute('class', 'lines'); this.L = []; this.key = ''; this.top = 10; }
  // l: { k, html, cls, side:-1（上）|1（下）, pos:()=>Vector3 }
  set(L) { const key = L.map(l => l.k + l.html + l.cls + l.side).join('|') + document.body.className; if (key === this.key) return; this.key = key; this.L.forEach(l => { l.el.remove(); l.ln.remove(); l.ln2.remove(); l.dot.remove(); }); this.sz = null; this.L = L.map(l => { const el = document.createElement('button'); el.className = 'lb ' + (l.cls || ''); el.dataset.k = l.k; el.innerHTML = l.html; el.tabIndex = -1; el.addEventListener('click', () => this.on && this.on(l.k)); this.host.append(el); const ln2 = mk(this.svg, 'path'), ln = mk(this.svg, 'path'), dot = mk(this.svg, 'circle'); ln2.setAttribute('class', 'u'); dot.setAttribute('r', 4.5); return { ...l, el, ln, ln2, dot }; }); }
  lay(W) {
    if (!this.L.length) return; const w = W.w, h = W.h, sz = `${w},${h},${document.fonts.size}`; if (this.sz !== sz) { this.L.forEach(l => { l.w = l.el.offsetWidth; l.hh = l.el.offsetHeight; }); this.sz = sz; } const f = Math.min(w / 2, h * (W.labW || 9)), x0 = w / 2 - f, x1 = w / 2 + f;
    const fm = document.querySelector('#form'), fw = fm && fm.offsetWidth ? fm.offsetLeft + fm.offsetWidth : 0, fh = fw ? fm.offsetHeight + 12 : 0;
    for (const s of [-1, 1]) {
      const L = this.L.filter(l => l.side === s); let lo = 1e9, hi = -1e9; for (const l of L) { [l.x, l.y] = W.px(l.pos()); l.X = l.x + (l.dx || 0) * w; } L.sort((a, b) => a.X - b.X);
      const c0 = W.px(W.fit[0]), e0 = W.px(W.fit[0].clone().add({ x: 0, y: W.labH || 3, z: 0 })), fx = fw && c0[1] + Math.abs(c0[1] - e0[1]) + (L[0]?.hh || 40) > h - fh ? fw : 0;   // 左下の「伝わるもの」の札をよける
      for (let it = 0; it < 60; it++) for (let i = 0; i < L.length; i++) { const a = L[i]; if (i) { const b = L[i - 1], o = (a.w + b.w) / 2 + 8 - (a.X - b.X); if (o > 0) { a.X += o / 2; b.X -= o / 2; } } a.X = clamp(a.X, 8 + a.w / 2 + (s > 0 ? fx : 0), w - 8 - a.w / 2); }
      // 物の少し外側にそろえる（はなれすぎると、線をたどりにくい）
      const c = W.px(W.fit[0]), e = W.px(W.fit[0].clone().add({ x: 0, y: W.labH || 3, z: 0 })), r = Math.abs(c[1] - e[1]), y = s < 0 ? Math.max(W.labTop || 10, c[1] - r - (L[0]?.hh || 40)) : Math.min(h - 10 - (L[0]?.hh || 40), c[1] + r);
      for (const l of L) { const a = s < 0 ? y + l.hh : y; l.el.style.transform = `translate(${(l.X - l.w / 2).toFixed(1)}px,${y.toFixed(1)}px)`; const d = `M${l.X.toFixed(1)} ${a.toFixed(1)}L${l.X.toFixed(1)} ${(a - s * 9).toFixed(1)}L${l.x.toFixed(1)} ${l.y.toFixed(1)}`; l.ln.setAttribute('d', d); l.ln2.setAttribute('d', d); l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1)); }
    }
  }
}
