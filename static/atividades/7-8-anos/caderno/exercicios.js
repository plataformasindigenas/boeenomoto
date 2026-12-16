// Caderno de exercícios (7 a 8 anos) — nove exercícios na tela e em folha A4.
// Formato inspirado no caderno de palavras Terena; palavras e desenhos só do Boe Eno Moto (caderno-dados.js).
(function () {
  const C = window.CADERNO, D = window.CADERNO_DESENHOS, $ = C.$, $$ = C.$$, esc = C.esc;
  const img = (x, contorno) => C.img(contorno ? x.contorno : x.cor);
  const banco = itens => `<div class="banco">${C.embaralha(itens).map((x, i) => `<span><b>${i + 1}</b> ${esc(x.palavra)}</span>`).join('')}</div>`;
  const bancoP = itens => `<div class="banco-p">${C.embaralha(itens).map((x, i) => `<span><b>${i + 1}</b> ${esc(x.palavra)}</span>`).join('')}</div>`;
  const conferirBtn = '<p><button class="btn principal" type="button" data-conferir>Conferir</button></p><p class="retorno" data-retorno></p>';
  const vogais = p => [...p].filter(C.vogal).length;

  function venceu() { C.festa(); C.medalha(atual.id, true); marcaAbas(); }
  function marcaAbas() { $$('#abas button').forEach(b => { const ex = EX.find(x => x.id === b.dataset.id); b.innerHTML = ex.aba + (C.medalha(ex.id) ? '<span class="estrela" aria-label="feito">⭐</span>' : ''); }); }
  const dica = x => `<button type="button" class="dica" data-dica="${esc(x.palavra[0] + ' ' + '_ '.repeat(x.palavra.length - 1).trim())}">dica</button>`;
  function conferirInputs(el) {
    let certos = 0; const ins = $$('input[data-resp]', el);
    ins.forEach(i => { const ok = C.normal(i.value) === C.normal(i.dataset.resp); i.classList.toggle('certo', ok); i.classList.toggle('errado', !ok && i.value !== ''); if (ok) certos++; });
    const r = $('[data-retorno]', el);
    r.textContent = certos === ins.length ? 'Muito bem! Tudo certo.' : `${certos} de ${ins.length} certos. Tente de novo os que ficaram vermelhos.`;
    r.classList.toggle('bom', certos === ins.length);
    if (certos === ins.length) venceu();
  }
  function opcoesTela(el) {
    el.addEventListener('click', e => {
      const b = e.target.closest('.opcoes-linha button'); if (!b) return;
      const grupo = b.parentElement; if (grupo.dataset.feito) return;
      if (b.dataset.certa) { b.classList.add('certa'); grupo.dataset.feito = 1; } else b.classList.add('errada');
      const total = $$('.opcoes-linha', el).length, feitos = $$('.opcoes-linha[data-feito]', el).length;
      const r = $('[data-retorno]', el); if (r) { r.textContent = feitos === total ? 'Muito bem! Tudo certo.' : `${feitos} de ${total}`; r.classList.toggle('bom', feitos === total); if (feitos === total) venceu(); }
    });
  }

  // pula para a próxima casinha depois de escrever uma letra
  function pulaLetra(el) { el.addEventListener('input', e => { if (e.target.classList.contains('letra-falta') && e.target.value) { const t = $$('input.letra-falta', el), k = t.indexOf(e.target); if (t[k + 1]) t[k + 1].focus(); } }); }
  // pedaços consoante+vogal com fronteira clara dos dois lados (não é divisão silábica completa)
  function pedacos(p) { const r = []; for (let i = 0; i < p.length - 1; i++) if (!C.vogal(p[i]) && C.vogal(p[i + 1]) && (i === 0 || C.vogal(p[i - 1])) && (i + 2 === p.length || !C.vogal(p[i + 2])) && p.length > 2) r.push(i); return r; }
  // caça-palavras 12 × 12 com as 17 letras do alfabeto Bororo
  function grade(ws) {
    const N = 12, AL = 'abcdegijkmnoprtuw';
    for (let t = 0; t < 200; t++) {
      const g = Array.from({ length: N }, () => Array(N).fill('')); const ps = []; let ok = true;
      for (const w of C.embaralha(ws).sort((a, b) => b.palavra.length - a.palavra.length)) {
        const ops = [];
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [-1, 1]]) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          let cabe = true; for (let k = 0; k < w.palavra.length; k++) { const y = r + dr * k, x = c + dc * k; if (y < 0 || x < 0 || y >= N || x >= N || (g[y][x] && g[y][x] !== w.palavra[k])) { cabe = false; break; } }
          if (cabe) ops.push([r, c, dr, dc]);
        }
        if (!ops.length) { ok = false; break; }
        const [r, c, dr, dc] = ops[Math.floor(Math.random() * ops.length)]; const cel = [];
        for (let k = 0; k < w.palavra.length; k++) { g[r + dr * k][c + dc * k] = w.palavra[k]; cel.push((r + dr * k) * N + c + dc * k); }
        ps.push({ ...w, cel });
      }
      if (!ok) continue;
      for (const row of g) for (let c = 0; c < N; c++) if (!row[c]) row[c] = AL[Math.floor(Math.random() * AL.length)];
      return { g, ps: ps.sort((a, b) => a.palavra.localeCompare(b.palavra)) };
    }
  }

  const EX = [
    { id: 'escreva', aba: 'Escreva o nome', titulo: 'Escreva o nome em Bororo',
      instr: 'Olhe o desenho e escreva o nome em Bororo. As palavras estão no quadro.',
      instrP: 'Pinte o desenho e escreva o nome em Bororo. Use as palavras do quadro.',
      gerar: () => C.amostra(D, 8),
      tela: (el, it) => { el.innerHTML += banco(it) + `<div class="grade-itens">${it.map((x, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><img class="fig" src="${img(x)}" alt="">${C.ouvir(x, ' ouvir')}<input class="escreve" data-resp="${esc(x.palavra)}" aria-label="nome do desenho ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false">${dica(x)}</div>`).join('')}</div>` + conferirBtn; },
      folha: (it, g) => bancoP(it) + `<div class="g4">${it.map((x, i) => `<div class="cel"><span class="n">${i + 1}.</span><img src="${img(x, 1)}" alt=""><div class="linha-p">${g ? `<span class="resp">${esc(x.palavra)}</span>` : ''}</div></div>`).join('')}</div>` },

    { id: 'marque', aba: 'Marque a correta', titulo: 'Marque a palavra certa',
      instr: 'Olhe o desenho e toque no nome certo em Bororo.', instrP: 'Pinte o desenho e marque o nome certo em Bororo.',
      gerar: () => C.amostra(D, 8).map(x => ({ x, ops: C.embaralha([x, ...C.distratores(x, D)]) })),
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens">${it.map(({ x, ops }, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><img class="fig" src="${img(x)}" alt="">${C.ouvir(x, ' ouvir')}<div class="opcoes-linha">${ops.map(o => `<button type="button" ${o === x ? 'data-certa="1"' : ''}>${esc(o.palavra)}</button>`).join('')}</div></div>`).join('')}</div><p class="retorno" data-retorno></p>`; opcoesTela(el); },
      folha: (it, g) => `<div class="g4">${it.map(({ x, ops }, i) => `<div class="cel"><span class="n">${i + 1}.</span><img src="${img(x, 1)}" alt=""><div class="opcoes-p" style="flex-direction:column">${ops.map(o => `<span class="${g && o === x ? 'certa' : ''}">${esc(o.palavra)}</span>`).join('')}</div></div>`).join('')}</div>` },

    { id: 'circule', aba: 'Circule o significado', titulo: 'Circule o significado',
      instr: 'Leia a palavra em Bororo e toque no que ela quer dizer em português.', instrP: 'Leia a palavra em Bororo e circule o que ela quer dizer em português.',
      gerar: () => C.amostra(D, 10).map(x => ({ x, ops: C.embaralha([x, ...C.distratores(x, D, 2, 'pt')]) })),
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${it.map(({ x, ops }, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><span class="palavra-grande">${esc(x.palavra)} ${C.ouvir(x)}</span><div class="opcoes-linha">${ops.map(o => `<button type="button" ${o === x ? 'data-certa="1"' : ''}>${esc(o.pt)}</button>`).join('')}</div></div>`).join('')}</div><p class="retorno" data-retorno></p>`; opcoesTela(el); },
      folha: (it, g) => `<div class="g2" style="gap:14mm 8mm;margin-top:6mm">${it.map(({ x, ops }, i) => `<div class="cel"><span class="n">${i + 1}.</span> <span class="palavra-p">${esc(x.palavra)}</span><div class="opcoes-p" style="margin-top:2mm">${ops.map(o => `<span class="${g && o === x ? 'certa' : ''}" style="font-family:inherit">${esc(o.pt)}</span>`).join('')}</div></div>`).join('')}</div>` },

    { id: 'ligue', aba: 'Ligue', titulo: 'Ligue as palavras',
      instr: 'Toque numa palavra em Bororo e depois no que ela quer dizer em português.', instrP: 'Ligue cada palavra em Bororo ao que ela quer dizer em português.',
      gerar: () => { const e = C.amostra(D, 7); return { e, d: C.embaralha(e) }; },
      tela: (el, it) => {
        el.innerHTML += `<div class="ligue"><svg aria-hidden="true"></svg>${it.e.map((x, i) => `<button type="button" class="esq" data-p="${esc(x.palavra)}">${esc(x.palavra)}</button><button type="button" class="dir" data-p="${esc(it.d[i].palavra)}">${esc(it.d[i].pt)}</button>`).join('')}</div><p class="retorno" data-retorno></p>`;
        const box = $('.ligue', el), svg = $('svg', box); let esc1 = null; const feitos = [];
        const desenha = () => { const r = box.getBoundingClientRect(); svg.innerHTML = feitos.map(([a, b]) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return `<line x1="${ra.right - r.left}" y1="${ra.top + ra.height / 2 - r.top}" x2="${rb.left - r.left}" y2="${rb.top + rb.height / 2 - r.top}" stroke="#2F7D4F" stroke-width="4" stroke-linecap="round"/>`; }).join(''); };
        window.addEventListener('resize', desenha);
        box.addEventListener('click', ev => {
          const b = ev.target.closest('button'); if (!b || b.classList.contains('feito')) return;
          if (b.classList.contains('esq')) { $$('.esq', box).forEach(x => x.classList.remove('escolhido')); b.classList.add('escolhido'); esc1 = b; return; }
          if (!esc1) return;
          if (esc1.dataset.p === b.dataset.p) { esc1.classList.replace('escolhido', 'feito'); b.classList.add('feito'); feitos.push([esc1, b]); esc1 = null; desenha(); }
          else { b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 250); }
          const r = $('[data-retorno]', el); r.textContent = feitos.length === it.e.length ? 'Muito bem! Tudo ligado.' : `${feitos.length} de ${it.e.length}`; r.classList.toggle('bom', feitos.length === it.e.length); if (feitos.length === it.e.length) venceu();
        });
      },
      folha: (it, g) => `<div class="lig">${it.e.map((x, i) => `<span class="a">${esc(x.palavra)}${g ? ` <span class="resp">(${esc(x.pt)})</span>` : ''}</span><span></span><span class="b">${esc(it.d[i].pt)}</span>`).join('')}</div>` },

    { id: 'enumere', aba: 'Enumere', titulo: 'Enumere',
      instr: 'Escreva no quadrinho o número da palavra em Bororo que tem o mesmo sentido.', instrP: 'Escreva no quadrinho o número da palavra em Bororo que tem o mesmo sentido.',
      gerar: () => { const e = C.amostra(D, 10); return { e, d: C.embaralha(e) }; },
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens" style="grid-template-columns:1fr 1fr"><ol style="font:800 22px/2 Georgia,serif;margin:0">${it.e.map(x => `<li>${esc(x.palavra)}</li>`).join('')}</ol><div style="display:grid;gap:8px">${it.d.map(x => `<label style="display:flex;gap:10px;align-items:center;font-size:19px"><input class="num-caixa" inputmode="numeric" data-resp="${it.e.indexOf(x) + 1}" aria-label="${esc(x.pt)}">${esc(x.pt)}</label>`).join('')}</div></div>` + conferirBtn; },
      folha: (it, g) => `<div class="lista-num"><div>${it.e.map((x, i) => `<p class="palavra-p" style="margin:0 0 9.6mm">${i + 1}. ${esc(x.palavra)}</p>`).join('')}</div><div>${it.d.map(x => `<p style="margin:0 0 8mm"><span class="q">${g ? it.e.indexOf(x) + 1 : ''}</span>${esc(x.pt)}</p>`).join('')}</div></div>` },

    { id: 'complete', aba: 'Complete as letras', titulo: 'Complete com as vogais',
      instr: 'Escreva as vogais que faltam (a e i o u).', instrP: 'Pinte o desenho e complete o nome com as vogais que faltam: a e i o u.',
      gerar: () => C.amostra(D.filter(x => x.palavra.length <= 8), 8),
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens">${it.map((x, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><img class="fig" src="${img(x)}" alt="">${C.ouvir(x, ' ouvir')}<div class="letras-palavra">${[...x.palavra].map(l => C.vogal(l) ? `<input class="letra-falta" maxlength="1" data-resp="${l}" aria-label="vogal" autocomplete="off" autocapitalize="off">` : `<span>${l}</span>`).join('')}</div></div>`).join('')}</div>` + conferirBtn;
        el.addEventListener('input', e => { if (e.target.classList.contains('letra-falta') && e.target.value) { const t = $$('input.letra-falta', el), k = t.indexOf(e.target); if (t[k + 1]) t[k + 1].focus(); } }); },
      folha: (it, g) => `<div class="g4">${it.map((x, i) => `<div class="cel"><span class="n">${i + 1}.</span><img src="${img(x, 1)}" alt=""><p class="lacunas" style="margin:2mm 0 0">${[...x.palavra].map(l => C.vogal(l) ? (g ? `<span class="resp">${l}</span>` : '_') : l).join('')}</p></div>`).join('')}</div>` },

    { id: 'consoantes', aba: 'Complete as consoantes', titulo: 'Complete com as consoantes',
      instr: 'As vogais já estão escritas. Escreva as consoantes que faltam.', instrP: 'Pinte o desenho e complete o nome com as consoantes que faltam: b c d g j k m n p r t w.',
      gerar: () => C.amostra(D.filter(x => x.palavra.length <= 8), 8),
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens">${it.map((x, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><img class="fig" src="${img(x)}" alt="">${C.ouvir(x, ' ouvir')}<div class="letras-palavra">${[...x.palavra].map(l => !C.vogal(l) ? `<input class="letra-falta" maxlength="1" data-resp="${l}" aria-label="consoante" autocomplete="off" autocapitalize="off">` : `<span>${l}</span>`).join('')}</div></div>`).join('')}</div>` + conferirBtn; pulaLetra(el); },
      folha: (it, g) => `<div class="g4">${it.map((x, i) => `<div class="cel"><span class="n">${i + 1}.</span><img src="${img(x, 1)}" alt=""><p class="lacunas" style="margin:2mm 0 0">${[...x.palavra].map(l => !C.vogal(l) ? (g ? `<span class="resp">${l}</span>` : '_') : l).join('')}</p></div>`).join('')}</div>` },

    { id: 'silaba', aba: 'Complete o pedaço', titulo: 'Complete o pedaço que falta',
      instr: 'Falta um pedaço de cada palavra. Toque no pedaço certo.', instrP: 'Falta um pedaço de cada palavra. Escreva o pedaço certo no espaço. Use os pedaços do quadro.',
      gerar: () => { const com = D.map(x => ({ x, ps: pedacos(x.palavra) })).filter(o => o.ps.length); return C.amostra(com, 8).map(({ x, ps }) => { const k = ps[Math.floor(Math.random() * ps.length)], ped = x.palavra.slice(k, k + 2); const outros = C.embaralha([...new Set(D.flatMap(y => pedacos(y.palavra).map(j => y.palavra.slice(j, j + 2))))].filter(q => q !== ped)).slice(0, 2); return { x, k, ped, ops: C.embaralha([ped, ...outros]) }; }); },
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens">${it.map(({ x, k, ped, ops }, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><img class="fig" src="${img(x)}" alt="">${C.ouvir(x, ' ouvir')}<span class="palavra-grande">${esc(x.palavra.slice(0, k))}<span style="color:var(--urucum)">__</span>${esc(x.palavra.slice(k + 2))}</span><div class="opcoes-linha">${ops.map(o => `<button type="button" ${o === ped ? 'data-certa="1"' : ''}>${esc(o)}</button>`).join('')}</div></div>`).join('')}</div><p class="retorno" data-retorno></p>`; opcoesTela(el); },
      folha: (it, g) => `<div class="banco-p">${C.embaralha(it.map(o => o.ped)).map(q => `<span>${esc(q)}</span>`).join('')}</div><div class="g4">${it.map(({ x, k, ped }, i) => `<div class="cel"><span class="n">${i + 1}.</span><img src="${img(x, 1)}" alt=""><p class="lacunas" style="margin:2mm 0 0">${esc(x.palavra.slice(0, k))}${g ? `<span class="resp">${esc(ped)}</span>` : '__'}${esc(x.palavra.slice(k + 2))}</p></div>`).join('')}</div>` },

    { id: 'conte', aba: 'Conte as letras', titulo: 'Conte as letras',
      instr: 'Para cada palavra, escreva a primeira letra, a última letra e conte as vogais, as consoantes e todas as letras.', instrP: 'Para cada palavra, escreva a primeira letra, a última letra e conte as vogais, as consoantes e todas as letras.',
      gerar: () => C.amostra(D, 8),
      cols: ['Primeira letra', 'Última letra', 'Vogais', 'Consoantes', 'Todas as letras'],
      resp: x => [x.palavra[0], x.palavra.at(-1), vogais(x.palavra), x.palavra.length - vogais(x.palavra), x.palavra.length],
      tela(el, it) { el.innerHTML += `<div style="overflow-x:auto"><table class="conte"><tr><th>Palavra</th>${this.cols.map(c => `<th>${c}</th>`).join('')}</tr>${it.map(x => `<tr><td>${esc(x.palavra)}</td>${this.resp(x).map((r, k) => `<td><input data-resp="${r}" ${k > 1 ? 'inputmode="numeric"' : 'maxlength="1"'} aria-label="${this.cols[k]} de ${esc(x.palavra)}" autocomplete="off" autocapitalize="off"></td>`).join('')}</tr>`).join('')}</table></div>` + conferirBtn; },
      folha(it, g) { return `<table class="conte-p"><tr><th>Palavra</th>${this.cols.map(c => `<th>${c}</th>`).join('')}</tr>${it.map(x => `<tr><td>${esc(x.palavra)}</td>${this.resp(x).map(r => `<td class="r">${g ? r : ''}</td>`).join('')}</tr>`).join('')}</table><p style="font-size:11pt;margin-top:5mm">Vogais do alfabeto Bororo: <b>a e i o u</b>. Consoantes: <b>b c d g j k m n p r t w</b>.</p>`; } },

    { id: 'bororo', aba: 'Escreva em Bororo', titulo: 'Escreva em Bororo',
      instr: 'Escreva em Bororo. As palavras estão no quadro.', instrP: 'Escreva em Bororo. Use as palavras do quadro.',
      gerar: () => C.amostra(D, 10),
      tela: (el, it) => { el.innerHTML += banco(it) + `<div style="display:grid;gap:10px;max-width:560px">${it.map(x => `<label style="display:grid;grid-template-columns:200px 1fr;gap:12px;align-items:end;font-size:19px">${esc(x.pt)}<span style="display:grid;gap:2px"><input class="escreve" data-resp="${esc(x.palavra)}" autocomplete="off" autocapitalize="off" spellcheck="false">${dica(x)}</span></label>`).join('')}</div>` + conferirBtn; },
      folha: (it, g) => bancoP(it) + `<div style="display:grid;grid-template-columns:62mm 1fr;gap:7mm 6mm;font-size:15pt;align-items:end;margin-top:4mm">${it.map(x => `<span>${esc(x.pt)}</span><div class="linha-p">${g ? `<span class="resp">${esc(x.palavra)}</span>` : ''}</div>`).join('')}</div>` },

    { id: 'desenhe', aba: 'Para desenhar', titulo: 'Para desenhar',
      instr: 'Leia a palavra em Bororo e desenhe no quadro.', instrP: 'Leia a palavra em Bororo e desenhe no quadro.',
      gerar: () => C.amostra(D, 6), semGabarito: true,
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${it.map(x => `<div class="item-ativ"><div class="quadro-desenho" style="aspect-ratio:4/3"><canvas></canvas></div><span class="palavra-grande">${esc(x.palavra)} ${C.ouvir(x)}</span><button class="btn" type="button" data-apaga>Apagar</button></div>`).join('')}</div>`;
        $$('.item-ativ', el).forEach(c => { const q = C.quadro($('canvas', c), { cor: '#111827', largura: 5 }); $('[data-apaga]', c).onclick = () => q.limpa(); }); },
      folha: it => `<div class="g2" style="gap:6mm 8mm">${it.map(x => `<div class="cel"><div class="caixa-p" style="height:62mm"></div><p class="palavra-p" style="margin:2mm 0 0">${esc(x.palavra)}</p></div>`).join('')}</div>` },
    { id: 'caca', aba: 'Caça-palavras', titulo: 'Caça-palavras',
      instr: 'Escolha o tema. Toque na primeira e na última letra de cada palavra (em linha reta).', instrP: 'Encontre e pinte as palavras do quadro. Elas podem estar deitadas, em pé ou inclinadas.',
      temas: ['Animais', 'Plantas e alimentos', 'Objetos'], tema: 0,
      gerar() { const g = window.CADERNO_GLOSSARIO.find(x => x.grupo === this.temas[this.tema]); const ws = C.amostra(g.palavras.filter(p => !/\s/.test(p.palavra) && p.palavra.length <= 11), 9); return { nome: g.grupo, ...grade(ws) }; },
      tela(el, it) {
        this._ini = null;
        el.innerHTML += `<div class="opcoes-linha" style="margin-bottom:12px">${this.temas.map((t, i) => `<button type="button" data-tema="${i}" style="${i === this.tema ? 'background:var(--urucum);color:#fff;border-color:var(--urucum)' : ''}">${t}</button>`).join('')}</div>
          <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(180px,1fr);gap:20px"><div class="caca-g" style="display:grid;grid-template-columns:repeat(12,1fr);gap:2px;max-width:540px">${it.g.flat().map((l, i) => `<button type="button" data-i="${i}" style="aspect-ratio:1;border:1px solid #deded6;background:#fff;border-radius:4px;font:800 clamp(12px,2vw,20px) Georgia,serif;cursor:pointer;padding:0">${l}</button>`).join('')}</div>
          <ul class="caca-l" style="font:800 20px Georgia,serif;line-height:1.8;margin:0">${it.ps.map(p => `<li data-p="${esc(p.palavra)}">${esc(p.palavra)}</li>`).join('')}</ul></div><p class="retorno" data-retorno></p>`;
        el.addEventListener('click', e => {
          const t = e.target.closest('[data-tema]'); if (t) { this.tema = +t.dataset.tema; estado[this.id] = this.gerar(); mostra(this); return; }
          const b = e.target.closest('.caca-g button'); if (!b) return;
          const i = +b.dataset.i, cel = $$('.caca-g button', el);
          if (this._ini == null) { this._ini = i; b.style.background = '#F6D3CF'; return; }
          const a = this._ini; this._ini = null; cel[a].style.background = cel[a].dataset.ok ? '#F3E3B8' : '#fff';
          const achou = it.ps.find(p => (p.cel[0] === a && p.cel.at(-1) === i) || (p.cel[0] === i && p.cel.at(-1) === a));
          if (achou) { achou.cel.forEach(k => { cel[k].style.background = '#F3E3B8'; cel[k].dataset.ok = 1; }); $(`.caca-l li[data-p="${achou.palavra}"]`, el).style.cssText = 'text-decoration:line-through;color:var(--urucum)'; achou.feito = 1; }
          const n = it.ps.filter(p => p.feito).length, r = $('[data-retorno]', el);
          r.textContent = n === it.ps.length ? 'Muito bem! Você achou todas. ' + it.ps.map(p => p.palavra + ' = ' + p.pt).join(' · ') : `${n} de ${it.ps.length}`; r.classList.toggle('bom', n === it.ps.length); if (n === it.ps.length) venceu();
        });
      },
      folha: (it, g) => { const marca = new Set(g ? it.ps.flatMap(p => p.cel) : []); return `<p style="margin:0 0 3mm;font-weight:800">Tema: ${it.nome}</p><div style="display:grid;grid-template-columns:128mm 1fr;gap:6mm"><table style="border-collapse:collapse">${it.g.map((row, r) => `<tr>${row.map((l, c) => `<td style="width:10.5mm;height:10.5mm;border:1px solid #bbb;text-align:center;font:800 15pt 'Courier New',monospace;${marca.has(r * 12 + c) ? 'background:#F3E3B8;color:#C81F2D' : ''}">${l}</td>`).join('')}</tr>`).join('')}</table><div>${it.ps.map(p => `<p style="margin:0 0 3mm;font:800 13pt 'Courier New',monospace">☐ ${esc(p.palavra)}${g ? ` <span style="font:400 10pt sans-serif">(${esc(p.pt)})</span>` : ''}</p>`).join('')}</div></div>`; } },

    { id: 'todos', aba: 'Folha de revisão', titulo: 'Folha de revisão: todos os nomes',
      instr: 'Escreva o nome em Bororo de todos os desenhos.', instrP: 'Pinte os desenhos e escreva o nome de cada um em Bororo.',
      gerar: () => C.embaralha(D),
      tela: (el, it) => { el.innerHTML += `<div class="grade-itens" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${it.map((x, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><img class="fig" src="${img(x)}" alt="">${C.ouvir(x, ' ouvir')}<input class="escreve" style="font-size:18px" data-resp="${esc(x.palavra)}" aria-label="nome do desenho ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`).join('')}</div>` + conferirBtn; },
      folha: (it, g) => `<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:1.5mm 3.5mm">${it.map((x, i) => `<div class="cel"><span class="n">${i + 1}.</span><img src="${img(x, 1)}" alt="" style="height:23mm"><div class="linha-p" style="height:8mm">${g ? `<span class="resp" style="font-size:10pt">${esc(x.palavra)}</span>` : ''}</div></div>`).join('')}</div>` },
  ];

  const estado = {};
  let atual = EX[0];
  const abas = $('#abas');
  abas.innerHTML = EX.map(x => `<button type="button" role="tab" data-id="${x.id}">${x.aba}</button>`).join('');
  abas.addEventListener('click', e => { const b = e.target.closest('button'); if (b) mostra(EX.find(x => x.id === b.dataset.id)); });
  $('#nova').onclick = () => { estado[atual.id] = atual.gerar(); mostra(atual); };
  $('#imprimir').onclick = () => {
    const it = estado[atual.id], g = $('#gab').checked && !atual.semGabarito;
    const folhas = [C.folha(atual.titulo, atual.instrP, atual.folha(it, false))];
    if (g) folhas.push(C.folha(atual.titulo + ' · gabarito', atual.instrP, atual.folha(it, true), { semAvaliacao: true }));
    C.imprimir(folhas);
  };
  function mostra(ex) {
    atual = ex; estado[ex.id] = estado[ex.id] || ex.gerar();
    $$('button', abas).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === ex.id));
    const el = $('#ativ'); const novo = el.cloneNode(false); el.replaceWith(novo);
    novo.innerHTML = `<p class="olho">EXERCÍCIO ${EX.indexOf(ex) + 1} DE ${EX.length}</p><h2>${ex.titulo}</h2><p class="instr">${ex.instr}</p>`;
    ex.tela(novo, estado[ex.id]);
    novo.addEventListener('click', e => { if (e.target.closest('[data-conferir]')) conferirInputs(novo); const d = e.target.closest('[data-dica]'); if (d) { const inp = d.previousElementSibling; inp.placeholder = d.dataset.dica; inp.focus(); } });
    $('#gab').closest('label').hidden = !!ex.semGabarito;
    try { history.replaceState(null, '', '#' + ex.id); } catch (e) { }
  }
  marcaAbas();
  mostra(EX.find(x => '#' + x.id === location.hash) || EX[0]);
})();
