// Caderno de atividades Bororo — funções comuns (sem dependências).
// Usado pelas pastas 5-6-anos e 7-8-anos. Dados em caderno-dados.js.
(function () {
  const ATIV = new URL('..', document.currentScript.src).href; // .../static/atividades/
  const VOGAIS = 'aeiou';
  const C = {
    ATIV,
    img: p => ATIV + p,
    $: (s, el = document) => el.querySelector(s),
    $$: (s, el = document) => [...el.querySelectorAll(s)],
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    embaralha(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    amostra(a, n) { return C.embaralha(a).slice(0, n); },
    vogal: l => VOGAIS.includes(l),
    normal: s => String(s || '').trim().toLowerCase().normalize('NFC'),
    // distratores parecidos: mesma letra inicial ou tamanho próximo
    distratores(certa, todos, n = 2, campo = 'palavra') {
      const outros = todos.filter(x => x[campo] !== certa[campo]);
      const nota = x => (x[campo][0] === certa[campo][0] ? 0 : 2) + Math.abs(x[campo].length - certa[campo].length) * .5 + Math.random() * 2;
      return outros.map(x => [nota(x), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
    },
    salva(chave, valor) { try { localStorage.setItem('boe-caderno-' + chave, JSON.stringify(valor)); } catch (e) { } },
    le(chave, padrao) { try { const v = localStorage.getItem('boe-caderno-' + chave); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } },

    // ---------- folha A4: cabeçalho com Nome, Escola e Data (data em branco) ----------
    folha(titulo, instr, corpo, opts = {}) {
      return `<section class="folha"><h1>${titulo}</h1><div class="faixa"></div>
        ${opts.semCampos ? '' : '<div class="campos"><span>Nome:</span><span>Escola:</span><span>Data:</span></div>'}
        ${instr ? `<p class="instr">${instr}</p>` : ''}${corpo}${opts.semAvaliacao ? '' : C.avaliacao()}
        <p class="nota-p">Boe Eno Moto · Atividades em língua Bororo · grafias a conferir com professoras e professores Boe.</p></section>`;
    },
    // "Como foi?": três carinhas para a criança pintar no pé da folha
    avaliacao() {
      const cara = (boca, rot) => `<span class="cara"><svg viewBox="0 0 40 40" width="30" height="30"><circle cx="20" cy="20" r="17" fill="none" stroke="#666" stroke-width="2"/><circle cx="14" cy="16" r="2" fill="#666"/><circle cx="26" cy="16" r="2" fill="#666"/><path d="${boca}" fill="none" stroke="#666" stroke-width="2" stroke-linecap="round"/></svg>${rot}</span>`;
      return `<div class="avaliacao"><b>Como foi?</b> Pinte uma carinha: ${cara('M12 24 Q20 32 28 24', 'gostei e consegui')}${cara('M12 26 L28 26', 'consegui com ajuda')}${cara('M12 29 Q20 22 28 29', 'achei difícil')}</div>`;
    },
    // botão de ouvir (gravações do Dicionário)
    ouvir: (x, txt = '') => x && x.audio ? `<button type="button" class="ouvir" data-som="${C.img(x.audio)}" aria-label="ouvir ${C.esc(x.palavra)}" title="ouvir">🔊${txt}</button>` : '',
    // comemoração quando acerta tudo
    festa(el) {
      const box = document.createElement('div'); box.className = 'festa'; box.setAttribute('aria-hidden', 'true');
      box.innerHTML = Array.from({ length: 26 }, (_, i) => `<span style="left:${Math.random() * 100}%;animation-delay:${Math.random() * .4}s;font-size:${18 + Math.random() * 22}px">${['⭐', '✨', '🌟'][i % 3]}</span>`).join('');
      document.body.appendChild(box); setTimeout(() => box.remove(), 2200);
    },
    medalha(id, sim) { const m = C.le('medalhas', {}); if (sim === undefined) return !!m[id]; m[id] = 1; C.salva('medalhas', m); },

    // imprime as folhas (espera as imagens carregarem)
    imprimir(folhas) {
      let f = document.getElementById('ficha');
      if (!f) { f = document.createElement('div'); f.id = 'ficha'; f.className = 'ficha'; document.body.appendChild(f); }
      f.innerHTML = folhas.join('');
      const imgs = C.$$('img', f).filter(i => !i.complete);
      let feito = false;
      const vai = () => { if (feito) return; feito = true; setTimeout(() => window.print(), 80); };
      if (!imgs.length) return vai();
      let n = imgs.length;
      imgs.forEach(i => { i.onload = i.onerror = () => { if (--n === 0) vai(); }; });
      setTimeout(vai, 4000);
    },

    // ---------- quadro para desenhar com o dedo ou o mouse ----------
    quadro(canvas, opts = {}) {
      const ctx = canvas.getContext('2d');
      const st = { cor: opts.cor || '#111827', largura: opts.largura || 6, fundo: opts.fundo || null };
      function ajusta() {
        const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        const antigo = canvas.width ? ctx.getImageData(0, 0, canvas.width, canvas.height) : null;
        canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = ctx.lineJoin = 'round';
        if (st.fundo) st.fundo(ctx, r.width, r.height);
        if (antigo && opts.manter) ctx.putImageData(antigo, 0, 0);
      }
      let ult = null;
      const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ult = pos(e); risca(ult, ult); });
      canvas.addEventListener('pointermove', e => { if (!ult) return; const p = pos(e); risca(ult, p); ult = p; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => canvas.addEventListener(t, () => { ult = null; }));
      function risca(a, b) { ctx.strokeStyle = st.cor; ctx.lineWidth = st.largura; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] + .01, b[1]); ctx.stroke(); }
      requestAnimationFrame(ajusta);
      window.addEventListener('resize', () => { ajusta(); });
      return { st, limpa: ajusta, ctx, canvas };
    },

    // ---------- pintar tocando (balde de tinta) sobre um desenho de contorno ----------
    pintura(canvas, src) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      let base = null, cor = '#D4A03A';
      const img = new Image();
      img.onload = () => {
        const W = 900, H = Math.round(W * img.height / img.width);
        canvas.width = W; canvas.height = H;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);
        base = ctx.getImageData(0, 0, W, H);
      };
      img.src = src;
      let modo = 'balde', ult = null;
      const xy = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
      canvas.addEventListener('pointerdown', e => { if (modo !== 'pincel' || !base) return; canvas.setPointerCapture(e.pointerId); ult = xy(e); risca(ult, ult); });
      canvas.addEventListener('pointermove', e => { if (!ult) return; const p = xy(e); risca(ult, p); ult = p; });
      ['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => { if (ult) { ult = null; linhasPorCima(); } }));
      function risca(a, b) { ctx.strokeStyle = cor; ctx.lineWidth = 18; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] + .01, b[1]); ctx.stroke(); }
      // o pincel não pode apagar o contorno: os traços escuros do desenho voltam por cima
      function linhasPorCima() { const at = ctx.getImageData(0, 0, canvas.width, canvas.height), d = at.data, b = base.data; for (let i = 0; i < d.length; i += 4) { const l = (b[i] + b[i + 1] + b[i + 2]) / 3; if (l < 140) { const k = l / 255; d[i] = d[i] * k; d[i + 1] = d[i + 1] * k; d[i + 2] = d[i + 2] * k; } } ctx.putImageData(at, 0, 0); }
      canvas.addEventListener('click', e => {
        if (!base || modo !== 'balde') return;
        const r = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - r.left) * canvas.width / r.width), y = Math.floor((e.clientY - r.top) * canvas.height / r.height);
        enche(x, y);
      });
      function enche(x0, y0) {
        const W = canvas.width, H = canvas.height, b = base.data;
        const lum = i => (b[i * 4] + b[i * 4 + 1] + b[i * 4 + 2]) / 3;
        if (lum(y0 * W + x0) < 150) return;
        const atual = ctx.getImageData(0, 0, W, H), d = atual.data;
        const rgb = [parseInt(cor.slice(1, 3), 16), parseInt(cor.slice(3, 5), 16), parseInt(cor.slice(5, 7), 16)];
        const vis = new Uint8Array(W * H), pilha = [y0 * W + x0], borda = [];
        vis[pilha[0]] = 1;
        while (pilha.length) {
          const i = pilha.pop();
          d[i * 4] = rgb[0]; d[i * 4 + 1] = rgb[1]; d[i * 4 + 2] = rgb[2];
          const x = i % W;
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
            if (j < 0 || j >= W * H || vis[j]) continue;
            vis[j] = 1;
            if (lum(j) >= 150) pilha.push(j); else borda.push(j);
          }
        }
        for (const j of borda) { const l = lum(j) / 255; d[j * 4] = rgb[0] * l; d[j * 4 + 1] = rgb[1] * l; d[j * 4 + 2] = rgb[2] * l; }
        ctx.putImageData(atual, 0, 0);
      }
      return {
        set cor(c) { cor = c; },
        set modo(m) { modo = m; canvas.style.touchAction = m === 'pincel' ? 'none' : 'auto'; },
        limpa() { if (base) ctx.putImageData(base, 0, 0); },
        png: () => canvas.toDataURL('image/png'),
      };
    },
    CORES: ['#C81F2D', '#D4A03A', '#F6C445', '#2F7D4F', '#7CB342', '#2A7AB9', '#6A3D8F', '#8D5A3B', '#E9967A', '#1F1F20', '#9E9E9E', '#FFFFFF'],
    paleta(el, aoEscolher) {
      el.innerHTML = C.CORES.map((c, i) => `<button type="button" class="cor" style="background:${c}" aria-label="cor ${i + 1}" aria-pressed="${i === 1}" data-cor="${c}"></button>`).join('');
      el.addEventListener('click', e => {
        const b = e.target.closest('.cor'); if (!b) return;
        C.$$('.cor', el).forEach(x => x.setAttribute('aria-pressed', x === b)); aoEscolher(b.dataset.cor);
      });
      aoEscolher(C.CORES[1]);
    },
  };
  // qualquer botão 🔊 da página toca o som
  let tocando = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-som]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (tocando) tocando.pause();
    tocando = new Audio(b.dataset.som); tocando.play().catch(() => {});
  }, true);
  window.CADERNO = C;
})();
