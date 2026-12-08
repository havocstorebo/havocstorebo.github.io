/* Havoc Store — une el inventario de la hoja con las fotos de cada modelo. */
(function (root) {
  const FIX = [
    [/watermel\w*|wtermeo\w*/g, 'watermelon'], [/blubblegum/g, 'bubblegum'], [/raspe?berry/g, 'raspberry'],
    [/grepe/g, 'grape'], [/bobalo|bubbalo+/g, 'bubbaloo'], [/tafy/g, 'taffy'], [/perfec\b/g, 'perfect'],
    [/fuc?kin\w*|fuking/g, 'fuking'], [/mixes/g, 'mixed'], [/bluemel\w*/g, 'bluemelon'], [/\bstraw\b(?! shot)/g, 'strawberry']
  ];
  function norm(s) {
    s = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    s = s.replace(/[^a-z0-9+]+/g, ' ').replace(/\s*\+\s*/g, ' + ').trim();
    for (const [re, to] of FIX) s = s.replace(re, to);
    return s.replace(/\s+/g, ' ').trim();
  }
  function grams(s) { s = s.replace(/ /g, ''); const g = new Map(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); g.set(k, (g.get(k) || 0) + 1); } return g; }
  function dice(a, b) {
    if (a === b) return 1; const A = grams(a), B = grams(b); let n = 0, ta = 0, tb = 0;
    A.forEach(v => ta += v); B.forEach(v => tb += v); A.forEach((v, k) => n += Math.min(v, B.get(k) || 0));
    return ta + tb ? 2 * n / (ta + tb) : 0;
  }
  function title(s) { return s.replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/ \+ /g, ' + '); }
  function num(v) {
    v = String(v == null ? '' : v).trim(); if (!v || v === '-') return 0;
    const neg = /^\(.*\)$/.test(v) || v.startsWith('-');
    v = v.replace(/[^\d,.]/g, '');
    if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else v = v.replace(/[.,]/g, '');
    const n = parseFloat(v) || 0; return neg ? -n : n;
  }
  function key(marca, modelo) { return String(marca || '').trim().toUpperCase() + '|' + String(modelo || '').trim().toUpperCase().replace(/\s+/g, ''); }

  function build(cfg, inv) {
    const byKey = {}, byBat = {};
    const out = cfg.modelos.map(m => {
      const fotos = Object.entries(m.fotos).map(([n, src]) => ({ n, src, k: norm(n) }));
      const o = Object.assign({}, m, { items: [], bateria: null, _fotos: fotos, _bat: m.bateria });
      byKey[m.clave.toUpperCase()] = o; if (m.claveBateria) byBat[m.claveBateria.toUpperCase()] = o;
      return o;
    });
    for (const r of inv.filas || []) {
      const [marca, modelo, sabor, precio, stock] = r; const k = key(marca, modelo);
      const st = Math.max(0, Math.floor(num(stock))), pr = num(precio);
      if (byBat[k]) { const m = byBat[k]; m.bateria = { nombre: 'Batería ' + m.nombre.replace(/^Kit /, ''), precio: pr, stock: st, src: m._bat || m.portada }; continue; }
      const m = byKey[k]; if (!m) continue;
      const nk = norm(sabor); if (!nk || nk === '-') continue;
      let best = null, sc = 0;
      for (const f of m._fotos) { const d = dice(nk, f.k); if (d > sc) { sc = d; best = f; } }
      const ok = best && sc >= 0.72; if (root.HAVOC_DEBUG) root.HAVOC_DEBUG.push([m.nombre, sabor, ok ? best.n : '(sin foto)', sc.toFixed(2), st]);
      const nombre = ok ? best.n : title(nk);
      const prev = m.items.find(i => i.nombre === nombre);
      if (prev) { if (st > 0 && prev.stock === 0) prev.precio = pr; prev.stock += st; continue; }
      m.items.push({ nombre, precio: pr, stock: st, src: ok ? best.src : m.portada });
    }
    out.forEach(m => {
      m.items = m.items.filter(i => i.stock > 0 && i.precio > 0).sort((a, b) => a.nombre.localeCompare(b.nombre));
      if (m.bateria && !(m.bateria.stock > 0 && m.bateria.precio > 0)) m.bateria = null;
      const ps = m.items.map(i => i.precio); m.min = ps.length ? Math.min(...ps) : 0; m.max = ps.length ? Math.max(...ps) : 0;
      delete m._fotos; delete m._bat;
    });
    return out;
  }
  root.HavocCore = { build, norm, num };
  if (typeof module !== 'undefined') module.exports = root.HavocCore;
})(typeof window !== 'undefined' ? window : globalThis);
