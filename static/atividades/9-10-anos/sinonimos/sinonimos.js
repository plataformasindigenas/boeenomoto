// Sinônimos e nomes parecidos (9 e 10 anos). Só palavras do Dicionário com o sentido em português.
// Dados: CADERNO_SINONIMOS, CADERNO_FAUNA_DOIS_NOMES (caderno-dados.js) e PLANTAS / PLANTAS_COMPOSTOS (plantas-dados.js).
(function () {
  const C = window.CADERNO, S = window.CADERNO_SINONIMOS, B = window.CADERNO_FAUNA_DOIS_NOMES, $ = C.$, $$ = C.$$, esc = C.esc;
  const PL = Object.fromEntries((window.PLANTAS || []).map(p => [p.p, p]));
  // plantas: a palavra sozinha e as palavras compostas do dicionário (sentidos diferentes)
  const FLORA = ['jatugo', 'eka', 'bie'].filter(p => PL[p]).map(p => ({
    planta: PL[p], itens: [{ bor: p, pt: PL[p].pt + (p === 'jatugo' ? ' (a fruta)' : '') },
      ...window.PLANTAS_COMPOSTOS.filter(c => c.falta === p).map(c => ({ bor: c.falta + ' ' + c.resto, pt: c.pt }))]
  }));
  const dados = C.le('sinonimos', {});
  const guarda = () => C.salva('sinonimos', dados);
  const dic = x => esc(x.pt.replace(/;.*$/, '').replace(/\s+ver\s.*$/i, '').trim());

  const EX = [
    { id: 'ligue', aba: 'Mesmo sentido', titulo: 'Ligue as palavras de mesmo sentido',
      instr: 'Cada palavra da esquerda tem uma “irmã” na direita com o mesmo sentido. Toque numa e depois na outra.', instrP: 'Ligue as palavras em Bororo que têm o mesmo sentido.',
      gerar: () => { const e = C.embaralha(S); return { e, d: C.embaralha(e) }; },
      tela(el, it) {
        el.innerHTML += `<div class="ligue"><svg aria-hidden="true"></svg>${it.e.map((s, i) => `<button type="button" class="esq" data-k="${esc(s.sentido)}">${esc(s.palavras[0].palavra)} ${C.ouvir(s.palavras[0])}</button><button type="button" class="dir" data-k="${esc(it.d[i].sentido)}">${esc(it.d[i].palavras[1].palavra)} ${C.ouvir(it.d[i].palavras[1])}</button>`).join('')}</div><p class="retorno" data-retorno></p>`;
        const box = $('.ligue', el), svg = $('svg', box); let um = null; const feitos = [];
        const desenha = () => { const r = box.getBoundingClientRect(); svg.innerHTML = feitos.map(([a, b]) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return `<line x1="${ra.right - r.left}" y1="${ra.top + ra.height / 2 - r.top}" x2="${rb.left - r.left}" y2="${rb.top + rb.height / 2 - r.top}" stroke="#2F7D4F" stroke-width="4" stroke-linecap="round"/>`; }).join(''); };
        window.addEventListener('resize', desenha);
        box.addEventListener('click', ev => {
          const b = ev.target.closest('button.esq, button.dir'); if (!b || b.classList.contains('feito')) return;
          if (b.classList.contains('esq')) { $$('.esq', box).forEach(x => x.classList.remove('escolhido')); b.classList.add('escolhido'); um = b; return; }
          if (!um) return;
          if (um.dataset.k === b.dataset.k) {
            um.classList.replace('escolhido', 'feito'); b.classList.add('feito'); feitos.push([um, b]);
            const s = S.find(x => x.sentido === um.dataset.k); b.insertAdjacentHTML('beforeend', ` <small class="pt">= ${esc(s.sentido)}</small>`);
            um = null; desenha();
            const r = $('[data-retorno]', el); r.textContent = feitos.length === it.e.length ? 'Muito bem! Agora escolha um par e investigue na aba “Pesquisa”.' : `${feitos.length} de ${it.e.length}`;
            if (feitos.length === it.e.length) { r.classList.add('bom'); C.festa(); }
          } else b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 250);
        });
      },
      folha: (it, g) => `<div class="lig">${it.e.map((s, i) => `<span class="a">${esc(s.palavras[0].palavra)}${g ? ` <span class="resp">→ ${esc(s.palavras[1].palavra)} (${esc(s.sentido)})</span>` : ''}</span><span></span><span class="b"><b style="font-family:'Courier New',monospace">${esc(it.d[i].palavras[1].palavra)}</b></span>`).join('')}</div>` },

    { id: 'pesquisa', aba: 'Pesquisa com os mais velhos', titulo: 'Pesquisa: as duas palavras são iguais?', semGabarito: true,
      instr: 'Escolha um par. Pergunte a uma pessoa mais velha da família ou da aldeia e escreva o que você descobriu.',
      instrP: 'Pergunte a uma pessoa mais velha da família ou da aldeia e escreva o que você descobriu.',
      gerar: () => ({ i: dados._par || 0 }),
      tela(el, it) {
        const s = S[it.i], [a, b] = s.palavras, d = dados[s.sentido] || {};
        el.innerHTML += `<div class="escolha-par">${S.map((x, k) => `<button type="button" data-par="${k}" aria-pressed="${k === it.i}">${esc(x.palavras[0].palavra)} · ${esc(x.palavras[1].palavra)}</button>`).join('')}</div>
          <div class="ficha-inv">
            <div class="par"><b>${esc(a.palavra)}</b> ${C.ouvir(a)} <span style="font-size:22px">e</span> <b>${esc(b.palavra)}</b> ${C.ouvir(b)}</div>
            <p class="dic">No Dicionário: <b>${esc(a.palavra)}</b> = ${dic(a)} · <b>${esc(b.palavra)}</b> = ${dic(b)}</p>
            <div class="radios" role="radiogroup" aria-label="Querem dizer a mesma coisa?"><span style="font-weight:700">Querem dizer a mesma coisa?</span>
              ${['sim', 'quase', 'não'].map(o => `<label style="display:inline-flex;gap:4px;font-weight:400"><input type="radio" name="igual" value="${o}" ${d.igual === o ? 'checked' : ''}> ${o}</label>`).join('')}</div>
            <label><span>Quando se usa <i>${esc(a.palavra)}</i>?</span><textarea data-c="usoA">${esc(d.usoA || '')}</textarea></label>
            <label><span>Quando se usa <i>${esc(b.palavra)}</i>?</span><textarea data-c="usoB">${esc(d.usoB || '')}</textarea></label>
            <label>Escreva uma frase em Bororo com cada palavra.<textarea data-c="frases">${esc(d.frases || '')}</textarea></label>
            <label>Quem me ajudou:<textarea data-c="quem" style="min-height:36px">${esc(d.quem || '')}</textarea></label>
          </div>`;
        el.addEventListener('click', e => { const p = e.target.closest('[data-par]'); if (p) { dados._par = +p.dataset.par; guarda(); estado.pesquisa = { i: +p.dataset.par }; mostra(this); } });
        el.addEventListener('input', e => { const t = e.target; const reg = dados[s.sentido] = dados[s.sentido] || {}; if (t.name === 'igual') reg.igual = t.value; else if (t.dataset.c) reg[t.dataset.c] = t.value; guarda(); });
      },
      folhaDe: (s, cheia) => { const [a, b] = s.palavras, d = cheia ? (dados[s.sentido] || {}) : {}, ln = v => `<div class="ln">${v ? esc(v) : ''}</div>`;
        return `<div class="inv"><p class="pp">${esc(a.palavra)} e ${esc(b.palavra)}</p><p class="dd">No Dicionário: ${esc(a.palavra)} = ${dic(a)} · ${esc(b.palavra)} = ${dic(b)}</p>
          <p>Querem dizer a mesma coisa? ${['sim', 'quase', 'não'].map(o => `${d.igual === o ? '◉' : '○'} ${o}`).join('   ')}</p>
          <p>Quando se usa <b>${esc(a.palavra)}</b>?</p>${ln(d.usoA)}<p>Quando se usa <b>${esc(b.palavra)}</b>?</p>${ln(d.usoB)}
          <p>Uma frase em Bororo com cada palavra:</p>${ln(d.frases)}${cheia ? '' : '<div class="ln"></div>'}<p>Quem me ajudou:</p>${ln(d.quem)}</div>`; },
      folha(it) { return this.folhaDe(S[it.i], true); } },

    { id: 'bichos', aba: 'Bichos com dois nomes', titulo: 'Bichos com duas formas do nome', semGabarito: true,
      instr: 'O Dicionário registra duas formas do nome destes bichos. Pergunte em casa qual forma vocês falam.',
      instrP: 'O Dicionário registra duas formas do nome destes bichos. Pergunte em casa qual forma vocês falam e escreva.',
      gerar: () => B,
      tela(el, it) {
        el.innerHTML += it.map(x => { const d = dados['bicho-' + x.nomes[0]] || {}; return `<div class="foto-bicho"><div><img src="${C.img(x.img)}" alt="${esc(x.pt)}" loading="lazy"><small>${esc(x.credito)} · página Fauna</small></div>
          <div class="ficha-inv" style="border:0;padding:0"><div class="par"><b>${esc(x.nomes[0])}</b> <span style="font-size:20px">ou</span> <b>${esc(x.nomes[1])}</b></div>
          <p class="dic">${esc(x.pt)} · No Dicionário: ${esc(x.dicionario)}</p>
          <label>Na minha família falamos:<textarea data-b="${esc(x.nomes[0])}" data-c="fala">${esc(d.fala || '')}</textarea></label>
          <label>Conheço outro nome? Qual?<textarea data-b="${esc(x.nomes[0])}" data-c="outro">${esc(d.outro || '')}</textarea></label></div></div>`; }).join('');
        el.addEventListener('input', e => { const t = e.target; if (!t.dataset.b) return; const k = 'bicho-' + t.dataset.b; (dados[k] = dados[k] || {})[t.dataset.c] = t.value; guarda(); });
      },
      folha: it => it.map(x => `<div class="fb"><div><img src="${C.img(x.img)}" alt=""><div class="cr">${esc(x.credito)}</div></div><div><p style="margin:0;font:800 15pt 'Courier New',monospace;color:var(--urucum)">${esc(x.nomes[0])} ou ${esc(x.nomes[1])}</p><p style="margin:0;font-size:9pt;color:#555">${esc(x.pt)} · ${esc(x.dicionario)}</p><p style="margin:2mm 0 0">Na minha família falamos:</p><div class="ln"></div><p style="margin:2mm 0 0">Conheço outro nome? Qual?</p><div class="ln"></div></div></div>`).join('') },

    { id: 'plantas', aba: 'Fruta, árvore ou tinta?', titulo: 'Palavras parecidas, sentidos diferentes',
      instr: 'Uma palavrinha a mais muda o sentido. Toque no sentido certo de cada palavra.', instrP: 'Ligue cada palavra em Bororo ao seu sentido.',
      gerar: () => FLORA.map(f => ({ ...f, itens: f.itens.map(x => ({ ...x, ops: C.embaralha(f.itens.map(y => y.pt)) })) })),
      tela(el, it) {
        el.innerHTML += it.map(f => `<div class="foto-bicho"><div><img src="${f.planta.img}" alt="${esc(f.planta.pt)}" loading="lazy"><small>${esc(f.planta.c)} · página Etnobotânica</small></div>
          <div style="display:grid;gap:12px">${f.itens.map(x => `<div><span class="palavra-grande">${esc(x.bor)}</span><div class="opcoes-linha" style="margin-top:6px">${x.ops.map(o => `<button type="button" ${o === x.pt ? 'data-certa="1"' : ''}>${esc(o)}</button>`).join('')}</div></div>`).join('')}</div></div>`).join('') + '<p class="retorno" data-retorno></p>';
        const total = it.reduce((n, f) => n + f.itens.length, 0);
        el.addEventListener('click', e => {
          const b = e.target.closest('.opcoes-linha button'); if (!b) return; const g = b.parentElement; if (g.dataset.feito) return;
          if (b.dataset.certa) { b.classList.add('certa'); g.dataset.feito = 1; } else b.classList.add('errada');
          const n = $$('.opcoes-linha[data-feito]', el).length, r = $('[data-retorno]', el);
          r.textContent = n === total ? 'Muito bem! Tudo certo.' : `${n} de ${total}`; if (n === total) { r.classList.add('bom'); C.festa(); }
        });
      },
      folha: (it, g) => it.map(f => { const ds = C.embaralha(f.itens.map(x => x.pt)); return `<div class="fb"><div><img src="${f.planta.img}" alt=""><div class="cr">${esc(f.planta.c)}</div></div><div class="lig" style="grid-template-columns:1fr 14mm 1fr;gap:6mm 0;margin-top:2mm;font-size:12pt">${f.itens.map((x, k) => `<span class="a" style="font-size:13pt">${esc(x.bor)}${g ? ` <span class="resp" style="font-size:9pt">(${esc(x.pt)})</span>` : ''}</span><span></span><span class="b">${esc(ds[k])}</span>`).join('')}</div></div>`; }).join('') },
  ];

  const estado = {}; let atual = EX[0];
  const abas = $('#abas');
  abas.innerHTML = EX.map(x => `<button type="button" data-id="${x.id}">${x.aba}</button>`).join('');
  abas.addEventListener('click', e => { const b = e.target.closest('button'); if (b) mostra(EX.find(x => x.id === b.dataset.id)); });
  $('#imprimir').onclick = () => {
    const it = estado[atual.id], g = $('#gab').checked && !atual.semGabarito, f = [];
    if (atual.id === 'pesquisa') {
      // folha do par escolhido, com o que já foi escrito (em branco se nada foi escrito)
      f.push(C.folha(atual.titulo, atual.instrP, atual.folha(it)));
    } else {
      f.push(C.folha(atual.titulo, atual.instrP, atual.folha(it, false)));
      if (g) f.push(C.folha(atual.titulo + ' · gabarito', atual.instrP, atual.folha(it, true), { semAvaliacao: true }));
    }
    C.imprimir(f);
  };
  function mostra(ex) {
    atual = ex; estado[ex.id] = estado[ex.id] || ex.gerar();
    $$('button', abas).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === ex.id));
    const el = $('#ativ'), novo = el.cloneNode(false); el.replaceWith(novo);
    novo.innerHTML = `<p class="olho">PARTE ${EX.indexOf(ex) + 1} DE ${EX.length}</p><h2>${ex.titulo}</h2><p class="instr">${ex.instr}</p>`;
    ex.tela(novo, estado[ex.id]);
    $('#gab').closest('label').hidden = !!ex.semGabarito;
  }
  mostra(EX[0]);
})();
