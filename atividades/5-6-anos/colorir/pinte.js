// Livro de pintar: página dupla com foto e desenho. Pintar = encher a área tocada com a cor escolhida.
{
  const P = window.PINTE, I = P.itens, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = ['#1F1F20', '#6B4A2F', '#A0522D', '#C81F2D', '#E2711D', '#F2C14E', '#8DB33A', '#2F7D4F', '#2A7AB9', '#6A3D8F', '#E9A0A0', '#9E9E9E'];
  const tela = $('#tela'), ctx = tela.getContext('2d', { willReadFrequently: true });
  let atual = -1, cor = BASE[5], borracha = false, prof = false;
  let W = 0, H = 0, parede = null, camada = null, linhas = null, desfazer = [];
  const guardadas = new Map();

  document.title = `Livro de pintar · ${P.lingua}`;
  const ROT = P.rotulo || 'Foto';
  for (const [k, v] of Object.entries(P.tema || {})) document.documentElement.style.setProperty('--' + k, v);
  if (P.rotulo) { $('.rot').textContent = `Cores da ${P.rotulo.toLowerCase()}`; }
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ehLetra = l => /\p{L}/u.test(l);
  $('#volta').href = P.voltar[0]; $('#volta').textContent = '← ' + P.voltar[1];
  $('#intro').textContent = `Olhe a ${ROT.toLowerCase()}, escolha uma cor e toque no desenho para pintar. Depois complete o nome em ${P.lingua}.`;
  $('#rodape').textContent = `Plataforma ${P.plataforma} · uso educativo, distribuição gratuita.`;

  // paleta comum
  $('#cores').innerHTML = BASE.map(c => `<button type="button" data-cor="${c}" style="background:${c}" aria-label="cor ${c}" aria-pressed="false"></button>`).join('');
  function marcaCor() {
    document.querySelectorAll('[data-cor]').forEach(b => b.setAttribute('aria-pressed', !borracha && b.dataset.cor === cor));
    $('#borracha').setAttribute('aria-pressed', borracha);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cor]'); if (!b) return;
    cor = b.dataset.cor; borracha = false; marcaCor();
  });
  $('#borracha').onclick = () => { borracha = !borracha; marcaCor(); };

  // sumário
  $('#trilho').innerHTML = I.map((x, i) => `<button type="button" data-i="${i}"><img src="desenhos/${esc(x.id || x.palavra)}.png" alt="" loading="lazy"><b lang="${P.lang}">${esc(x.palavra)}</b></button>`).join('');
  $('#trilho').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = I[+b.dataset.i].id || I[+b.dataset.i].palavra; });
  $('#ant').onclick = () => location.hash = (x => x.id || x.palavra)(I[(atual - 1 + I.length) % I.length]);
  $('#prox').onclick = () => location.hash = (x => x.id || x.palavra)(I[(atual + 1) % I.length]);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft') $('#ant').click(); else if (e.key === 'ArrowRight') $('#prox').click();
  });

  function mostra(i) {
    if (atual >= 0 && camada) guardadas.set(atual, camada);
    atual = i; const x = I[i];
    document.querySelectorAll('#trilho button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i));
    $('#trilho').children[i].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    $('#foto').src = `fotos/${x.id || x.palavra}.jpg`;
    $('#foto').alt = x.pt;
    $('#nome').textContent = x.palavra; $('#nome').lang = P.lang;
    $('#pt').textContent = x.pt; $('#pt').hidden = !(P.ptVisivel || prof);
    $('#credito').textContent = `${ROT}: ${x.credito}`;
    $('#folioE').textContent = 2 * i + 1; $('#folioD').textContent = 2 * i + 2;
    $('#natureza').innerHTML = x.cores.map(c => `<button type="button" data-cor="${c}" style="background:${c}" aria-label="cor da foto ${c}" aria-pressed="false"></button>`).join('');
    if (x.cores.length) cor = x.cores[Math.floor(x.cores.length / 2)];
    borracha = false; marcaCor();
    // nome para completar
    $('#letras').innerHTML = [...x.palavra].map((l, k) => k === 0 || !ehLetra(l) ? `<span class="${ehLetra(l) ? '' : 'fixo'}">${l === ' ' ? '&nbsp;' : esc(l)}</span>`
      : `<input maxlength="1" data-r="${esc(l)}" aria-label="letra ${k + 1}" autocomplete="off" autocapitalize="off" spellcheck="false">`).join('');
    $('#ret').textContent = '';
    // desenho
    const img = new Image();
    img.onload = () => {
      W = tela.width = img.naturalWidth; H = tela.height = img.naturalHeight;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, W, H).data;
      parede = new Uint8Array(W * H);
      for (let p = 0, q = 0; p < parede.length; p++, q += 4) parede[p] = (d[q] * .3 + d[q + 1] * .59 + d[q + 2] * .11) < 150 ? 1 : 0;
      linhas = img; desfazer = [];
      camada = guardadas.get(i) || new Uint8ClampedArray(W * H * 4).fill(255);
      desenha();
    };
    img.src = `desenhos/${x.id || x.palavra}.png`;
  }

  function desenha() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.putImageData(new ImageData(camada, W, H), 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(linhas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }

  function enche(x0, y0) {
    let s = y0 * W + x0;
    if (parede[s]) { // tocou na linha: procura o vizinho livre mais perto
      let achou = -1;
      for (let r = 1; r < 8 && achou < 0; r++) for (let dy = -r; dy <= r && achou < 0; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if (!parede[y * W + x]) { achou = y * W + x; break; }
      }
      if (achou < 0) return; s = achou;
    }
    const [r, g, b] = borracha ? [255, 255, 255] : hex(cor);
    desfazer.push(camada.slice()); if (desfazer.length > 8) desfazer.shift();
    const vis = new Uint8Array(W * H), pilha = [s]; vis[s] = 1;
    while (pilha.length) {
      const p = pilha.pop(), q = p * 4;
      camada[q] = r; camada[q + 1] = g; camada[q + 2] = b; camada[q + 3] = 255;
      const x = p % W;
      const viz = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W];
      for (const v of viz) {
        if (v < 0 || v >= W * H || vis[v]) continue;
        vis[v] = 1;
        if (parede[v]) { const t = v * 4; camada[t] = r; camada[t + 1] = g; camada[t + 2] = b; continue; } // pinta a borda por baixo da linha
        pilha.push(v);
      }
    }
    desenha();
  }

  tela.addEventListener('pointerdown', e => {
    if (!parede) return;
    const b = tela.getBoundingClientRect();
    enche(Math.floor((e.clientX - b.left) * W / b.width), Math.floor((e.clientY - b.top) * H / b.height));
  });
  $('#desfaz').onclick = () => { if (desfazer.length) { camada = desfazer.pop(); desenha(); } };
  $('#limpa').onclick = () => { if (!camada) return; desfazer.push(camada.slice()); camada = new Uint8ClampedArray(W * H * 4).fill(255); desenha(); };
  $('#guarda').onclick = () => {
    try {
      const a = document.createElement('a'); a.download = `${I[atual].id || I[atual].palavra}.png`; a.href = tela.toDataURL('image/png'); a.click();
    } catch (err) { $('#ret').textContent = 'Não deu para guardar aqui.'; }
  };
  $('#prof').onclick = () => {
    prof = !prof; $('#prof').setAttribute('aria-pressed', prof);
    $('#pt').hidden = !(P.ptVisivel || prof);
    $('#ret').textContent = prof ? `${I[atual].palavra} = ${I[atual].pt}` : '';
  };

  $('#letras').addEventListener('input', e => {
    const t = [...document.querySelectorAll('#letras input')], k = t.indexOf(e.target);
    e.target.value = e.target.value.toLowerCase();
    if (e.target.value && t[k + 1]) t[k + 1].focus();
    t.forEach(i => i.classList.toggle('certo', norm(i.value) === norm(i.dataset.r)));
    const ok = t.every(i => norm(i.value) === norm(i.dataset.r));
    $('#ret').textContent = ok ? `Muito bem: ${I[atual].palavra}` : '';
  });

  const folha = x => `<section class="fl"><div class="cab"><span>Nome: ____________________________</span><span>Escola: __________________</span><span>Data: ___/___/_____</span></div>
      <h1 lang="${P.lang}">${[...x.palavra].map((l, k) => k === 0 || !ehLetra(l) ? esc(l === ' ' ? '\u00a0' : l) : '_').join(' ')}</h1>
      <img class="des" src="desenhos/${esc(x.id || x.palavra)}.svg" alt="">
      <div class="base"><img src="fotos/${esc(x.id || x.palavra)}.jpg" alt="">
      <div><p class="lac">Pinte com as cores da ${esc(ROT.toLowerCase())} e complete o nome.</p>
      <p>${x.cores.map(c => `<span class="cor" style="background:${c}"></span>`).join('')}</p>
      <small>${esc(ROT)}: ${esc(x.credito)} · Plataforma ${esc(P.plataforma)}</small></div></div></section>`;
  const imprime = lista => {
    $('#folha').innerHTML = lista.map(folha).join('');
    setTimeout(() => { try { print(); } catch (err) { $('#ret').textContent = 'A impressão abre no site da plataforma.'; } }, 400);
  };
  $('#imprime').onclick = () => imprime([I[atual]]);
  $('#impTudo').onclick = () => imprime(I);

  const rota = () => { const h = decodeURIComponent(location.hash.slice(1)), k = I.findIndex(x => (x.id || x.palavra) === h); mostra(k < 0 ? 0 : k); };
  addEventListener('hashchange', rota);
  rota();
}
