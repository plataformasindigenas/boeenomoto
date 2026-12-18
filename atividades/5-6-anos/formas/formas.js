// Formas para cobrir e desenhar. Só entram as formas que têm objeto do povo no vocabulário (dados.js).
{
  const P = window.FORMAS, F = P.formas, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CAM = {
    'círculo': (x, y, w, h) => { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return `M${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} Z`; },
    'quadrado': (x, y, w, h) => { const l = Math.min(w, h), a = x + (w - l) / 2, b = y + (h - l) / 2; return `M${a} ${b} H${a + l} V${b + l} H${a} Z`; },
    'triângulo': (x, y, w, h) => { const l = Math.min(w, h / .866), a = x + (w - l) / 2, b = y + (h - l * .866) / 2; return `M${a + l / 2} ${b} L${a + l} ${b + l * .866} H${a} Z`; },
    'retângulo': (x, y, w, h) => { const L = Math.min(w, h * 1.75), A = L / 1.75, a = x + (w - L) / 2, b = y + (h - A) / 2; return `M${a} ${b} H${a + L} V${b + A} H${a} Z`; },
    'oval': (x, y, w, h) => { const ry = h / 2, rx = Math.min(w / 2, ry * .68), cx = x + w / 2, cy = y + h / 2; return `M${cx} ${cy - ry} A${rx} ${ry} 0 1 1 ${cx} ${cy + ry} A${rx} ${ry} 0 1 1 ${cx} ${cy - ry} Z`; },
  };
  const INICIO = {
    'círculo': (x, y, w, h) => [x + w / 2 + Math.min(w, h) / 2, y + h / 2],
    'quadrado': (x, y, w, h) => { const l = Math.min(w, h); return [x + (w - l) / 2, y + (h - l) / 2]; },
    'triângulo': (x, y, w, h) => { const l = Math.min(w, h / .866); return [x + w / 2, y + (h - l * .866) / 2]; },
    'retângulo': (x, y, w, h) => { const L = Math.min(w, h * 1.75); return [x + (w - L) / 2, y + (h - L / 1.75) / 2]; },
    'oval': (x, y, w, h) => [x + w / 2, y],
  };
  let atual = 0, prof = false;
  for (const [k, v] of Object.entries(P.tema || {})) document.documentElement.style.setProperty('--' + k, v);
  document.title = `Formas para cobrir e desenhar · ${P.lingua}`;
  $('#volta').href = P.voltar[0]; $('#volta').textContent = '← ' + P.voltar[1];
  $('#rotEx').textContent = `Objetos do povo ${P.povo} com essa forma`;
  $('#nota').textContent = P.nota;
  $('#rodape').textContent = `Plataforma ${P.plataforma} · uso educativo, distribuição gratuita.`;

  $('#escolha').innerHTML = F.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="false"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${CAM[x.forma](5, 7, 30, 26)}" fill="none" stroke="currentColor" stroke-width="3"/></svg>${esc(x.forma)}</button>`).join('');
  $('#escolha').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mostra(+b.dataset.i); });

  // quadro de desenho: fundo com as formas-guia, traço com o dedo ou o mouse
  function quadro(cv, cor, largura, guia) {
    const ctx = cv.getContext('2d'); let tracos = [], atualT = null;
    function ajusta() {
      const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0); desenha();
    }
    function desenha() {
      const W = cv.clientWidth, H = cv.clientHeight; ctx.clearRect(0, 0, W, H); guia(ctx, W, H);
      ctx.strokeStyle = cor; ctx.lineWidth = largura; ctx.lineCap = ctx.lineJoin = 'round';
      for (const t of tracos) { ctx.beginPath(); t.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
    }
    const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); atualT = [pt(e)]; tracos.push(atualT); desenha(); };
    cv.onpointermove = e => { if (atualT) { atualT.push(pt(e)); desenha(); } };
    cv.onpointerup = cv.onpointercancel = () => { atualT = null; };
    new ResizeObserver(ajusta).observe(cv);
    return { limpa() { tracos = []; desenha(); } };
  }
  function guia(f, caixas, base) {
    return (ctx, W, H) => {
      ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = '#C9C5B5'; ctx.lineJoin = 'round';
      caixas(W, H).forEach(c => ctx.stroke(new Path2D(CAM[f](...c))));
      ctx.fillStyle = '#2F7D4F'; caixas(W, H).forEach(c => { const [x, y] = INICIO[f](...c); ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); });
      if (base) { ctx.strokeStyle = '#b53d36'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(8, H - 8); ctx.lineTo(W - 8, H - 8); ctx.stroke(); }
      ctx.restore();
    };
  }
  const fila = (W, H) => { const h = H - 28, n = Math.max(3, Math.floor((W - 20) / (h * 1.9 + 16))), w = (W - 20) / n; return Array.from({ length: n }, (_, k) => [10 + k * w + 8, 10, w - 16, h]); };
  let q1, q2, q3;
  const ex = x => x.exemplos.map(e => `<figure><img class="${e.tipo === 'desenho' ? 'desenho' : ''}" src="${esc(e.img)}" alt="${esc(e.pt)}" loading="lazy">
    <figcaption><b lang="${P.lang}">${esc(e.palavra)}</b><small class="pt" ${P.ptVisivel || prof ? '' : 'hidden'}>${esc(e.pt)}</small>${e.credito ? `<span class="cred">${esc(e.credito)}</span>` : ''}</figcaption></figure>`).join('');
  function mostra(i) {
    atual = i; const x = F[i];
    document.querySelectorAll('#escolha button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
    $('#forma').textContent = x.forma;
    $('#exemplos').innerHTML = ex(x);
    const g1 = guia(x.forma, (W, H) => [[W * .12, H * .12, W * .76, H * .76]]), g2 = guia(x.forma, fila, true), g3 = guia(x.forma, () => [], true);
    if (!q1) { q1 = quadro($('#cv1'), P.corTraco || '#b53d36', 12, (...a) => q1g(...a)); q2 = quadro($('#cv2'), '#111827', 6, (...a) => q2g(...a)); q3 = quadro($('#cv3'), '#111827', 6, (...a) => q3g(...a)); }
    q1g = g1; q2g = g2; q3g = g3; q1.limpa(); q2.limpa(); q3.limpa();
  }
  let q1g = () => { }, q2g = () => { }, q3g = () => { };
  $('#ap1').onclick = () => q1.limpa();
  $('#ap2').onclick = () => { q2.limpa(); q3.limpa(); };
  $('#prof').onclick = () => { prof = !prof; $('#prof').setAttribute('aria-pressed', prof); document.querySelectorAll('.exemplos small.pt').forEach(s => s.hidden = !(P.ptVisivel || prof)); };

  const bloco = x => {
    const f = x.forma, ponto = c => { const [px, py] = INICIO[f](...c); return `<circle cx="${px}" cy="${py}" r="4" fill="#2F7D4F"/>`; };
    const gc = [12, 10, 156, 120], n = f === 'retângulo' ? 5 : 7;
    const caixas = Array.from({ length: n }, (_, k) => [10 + k * (680 / n) + 10, 8, 680 / n - 20, 72]);
    return `<div class="bf"><svg class="g" viewBox="0 0 180 140"><path d="${CAM[f](...gc)}" fill="none" stroke="#333" stroke-width="2.5"/>${ponto(gc)}</svg>
      <div><h2>${esc(f)}</h2><div class="ex">${x.exemplos.map(e => `<span><img src="${esc(e.img)}" alt=""><b lang="${P.lang}">${esc(e.palavra)}</b>${P.ptVisivel ? ' ' + esc(e.pt) : ''}</span>`).join('')}</div></div>
      <svg class="t" viewBox="0 0 700 92">${caixas.map(c => `<path d="${CAM[f](...c)}" fill="none" stroke="#9A9A9A" stroke-width="2.2"/>${ponto(c)}`).join('')}<line x1="0" y1="88" x2="700" y2="88" stroke="#C81F2D" stroke-width="1.2"/></svg><div class="livre"></div></div>`;
  };
  const folha = lista => `<section class="fl"><div class="cab"><span>Nome: __________________________</span><span>Escola: ________________</span><span>Data: ___/___/____</span></div>
    <p>Cubra a forma grande e as formas cinza começando no ponto verde. Depois desenhe a forma sozinho, em cima da linha.</p>${lista.map(bloco).join('')}</section>`;
  const imprime = folhas => { $('#folhas').innerHTML = folhas.join(''); setTimeout(() => { try { print(); } catch (e) { } }, 400); };
  $('#imp1').onclick = () => imprime([folha([F[atual]])]);
  $('#impTudo').onclick = () => { const f = []; for (let i = 0; i < F.length; i += 2) f.push(folha(F.slice(i, i + 2))); imprime(f); };
  mostra(0);
}
