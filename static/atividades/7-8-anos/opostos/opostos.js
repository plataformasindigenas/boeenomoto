// Palavras opostas (7 a 8 anos): cinco jogos na tela e em folha A4.
// Pares conferidos no Dicionário (caderno-dados.js: CADERNO_OPOSTOS); fotos da Fauna (CADERNO_FAUNA_OPOSTOS).
(function () {
  const C = window.CADERNO, P = window.CADERNO_OPOSTOS, F = window.CADERNO_FAUNA_OPOSTOS, $ = C.$, $$ = C.$$, esc = C.esc;
  const todas = P.flat();
  const oposto = x => { const par = P.find(p => p.includes(x)); return par[0] === x ? par[1] : par[0]; };
  const rot = x => `<span class="emo" aria-hidden="true">${x.emoji}</span> ${esc(x.palavra)}`;
  const credito = fs => `<p class="nota-p">Fotos: ${fs.map(f => `${esc(f.palavra)} ${esc(f.credito)}`).join(' · ')} — página Fauna, Boe Eno Moto.</p>`;
  const PALAVRA = { grande: P.find(p => p[0].pt === 'grande'), cor: P.find(p => p[0].pt === 'branco') };

  function retorno(el, n, total) {
    const r = $('[data-retorno]', el);
    r.textContent = n === total ? 'Muito bem! Tudo certo.' : `${n} de ${total}`; r.classList.toggle('bom', n === total);
    if (n === total) { C.festa(); C.medalha('opostos-' + atual.id, true); marcaAbas(); }
  }

  const EX = [
    { id: 'ligue', aba: 'Ligue os opostos', titulo: 'Ligue os opostos',
      instr: 'Toque numa palavra da esquerda e depois no oposto dela, na direita.', instrP: 'Ligue cada palavra em Bororo ao seu oposto.',
      gerar: () => { const ps = C.amostra(P, 6).map(p => C.embaralha(p)); return { e: ps.map(p => p[0]), d: C.embaralha(ps.map(p => p[1])) }; },
      tela(el, it) {
        el.innerHTML += `<div class="ligue"><svg aria-hidden="true"></svg>${it.e.map((x, i) => `<button type="button" class="esq" data-p="${esc(x.palavra)}">${rot(x)}<br><small class="pt">${esc(x.pt)}</small></button><button type="button" class="dir" data-p="${esc(it.d[i].palavra)}">${rot(it.d[i])}<br><small class="pt">${esc(it.d[i].pt)}</small></button>`).join('')}</div><p class="retorno" data-retorno></p>`;
        const box = $('.ligue', el), svg = $('svg', box); let um = null; const feitos = [];
        const desenha = () => { const r = box.getBoundingClientRect(); svg.innerHTML = feitos.map(([a, b]) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return `<line x1="${ra.right - r.left}" y1="${ra.top + ra.height / 2 - r.top}" x2="${rb.left - r.left}" y2="${rb.top + rb.height / 2 - r.top}" stroke="#2F7D4F" stroke-width="4" stroke-linecap="round"/>`; }).join(''); };
        window.addEventListener('resize', desenha);
        box.addEventListener('click', ev => {
          const b = ev.target.closest('button'); if (!b || b.classList.contains('feito')) return;
          if (b.classList.contains('esq')) { $$('.esq', box).forEach(x => x.classList.remove('escolhido')); b.classList.add('escolhido'); um = b; return; }
          if (!um) return;
          const x = todas.find(t => t.palavra === um.dataset.p);
          if (oposto(x).palavra === b.dataset.p) { um.classList.replace('escolhido', 'feito'); b.classList.add('feito'); feitos.push([um, b]); um = null; desenha(); retorno(el, feitos.length, it.e.length); }
          else b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 250);
        });
      },
      folha: (it, g) => `<div class="lig">${it.e.map((x, i) => `<span class="a">${x.emoji} ${esc(x.palavra)}${g ? ` <span class="resp">→ ${esc(oposto(x).palavra)}</span>` : ''}</span><span></span><span class="b">${it.d[i].emoji} <b style="font-family:'Courier New',monospace">${esc(it.d[i].palavra)}</b></span>`).join('')}</div>` },

    { id: 'qual', aba: 'Qual é o oposto?', titulo: 'Qual é o oposto?',
      instr: 'Leia a palavra e toque no oposto dela.', instrP: 'Leia a palavra e circule o oposto dela.',
      gerar: () => C.amostra(todas, 8).map(x => { const o = oposto(x); const outros = C.amostra(todas.filter(t => t !== x && t !== o), 2); return { x, o, ops: C.embaralha([o, ...outros]) }; }),
      tela(el, it) {
        el.innerHTML += `<div class="grade-itens" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${it.map(({ x, o, ops }, i) => `<div class="item-ativ"><span class="num">${i + 1}.</span><span class="palavra-grande">${rot(x)} ${C.ouvir(x)}</span><span class="pt">${esc(x.pt)}</span><div class="opcoes-linha">${ops.map(p => `<button type="button" ${p === o ? 'data-certa="1"' : ''}>${esc(p.palavra)}</button>`).join('')}</div></div>`).join('')}</div><p class="retorno" data-retorno></p>`;
        el.addEventListener('click', e => {
          const b = e.target.closest('.opcoes-linha button'); if (!b) return; const g = b.parentElement; if (g.dataset.feito) return;
          if (b.dataset.certa) { b.classList.add('certa'); g.dataset.feito = 1; } else b.classList.add('errada');
          retorno(el, $$('.opcoes-linha[data-feito]', el).length, it.length);
        });
      },
      folha: (it, g) => `<div class="g2" style="gap:11mm 8mm;margin-top:4mm">${it.map(({ x, o, ops }, i) => `<div class="cel"><span class="n">${i + 1}.</span> <span class="palavra-p">${x.emoji} ${esc(x.palavra)}</span> <span style="font-size:10pt;color:#555">(${esc(x.pt)})</span><div class="opcoes-p" style="margin-top:2mm">${ops.map(p => `<span class="${g && p === o ? 'certa' : ''}">${esc(p.palavra)}</span>`).join('')}</div></div>`).join('')}</div>` },

    { id: 'bichos', aba: 'Bichos: grande e pequeno', titulo: 'Bichos grandes e pequenos, brancos e pretos',
      instr: 'Leia a palavra em Bororo e toque na foto certa.', instrP: 'Escreva embaixo de cada foto: kurirewu (grande) ou pirogo (pequeno); kigadurewu (branco) ou corewu (preto).',
      gerar: () => [...F.grande_pequeno.map(p => ({ par: C.embaralha(p.map((f, k) => ({ ...f, resp: PALAVRA.grande[k] }))), tipo: 'g' })),
                    ...F.branco_preto.map(p => ({ par: C.embaralha(p.map((f, k) => ({ ...f, resp: PALAVRA.cor[k] }))), tipo: 'c' }))]
        .map(r => ({ ...r, pede: r.par[Math.floor(Math.random() * 2)].resp })),
      tela(el, it) {
        el.innerHTML += `<div style="display:grid;gap:26px">${it.map((r, i) => `<div data-r="${i}"><p class="pergunta-foto">${i + 1}. Qual é <b>${esc(r.pede.palavra)}</b> ${C.ouvir(r.pede)} (${esc(r.pede.pt)})?</p><div class="par-fotos">${r.par.map(f => `<button type="button" ${f.resp === r.pede ? 'data-certa="1"' : ''}><img src="${C.img(f.img)}" alt="${esc(f.pt)}" loading="lazy"><small><b style="font:800 16px Georgia,serif;color:var(--texto)">${esc(f.palavra)}</b> (${esc(f.pt)})<br>${esc(f.credito)}</small></button>`).join('')}</div></div>`).join('')}</div><p class="retorno" data-retorno></p>`;
        el.addEventListener('click', e => {
          const b = e.target.closest('.par-fotos button'); if (!b) return; const g = b.parentElement; if (g.dataset.feito) return;
          if (b.dataset.certa) { b.classList.add('certa'); g.dataset.feito = 1; } else b.classList.add('errada');
          retorno(el, $$('.par-fotos[data-feito]', el).length, it.length);
        });
      },
      folha: (it, g) => `${it.slice(0, 3).map((r, i) => `<div class="fp">${r.par.map(f => `<div><img src="${C.img(f.img)}" alt=""><p style="margin:1mm 0 0;font-size:10pt"><b style="font-family:'Courier New',monospace">${esc(f.palavra)}</b> (${esc(f.pt)})</p><div class="linha-p" style="height:9mm">${g ? `<span class="resp">${esc(f.resp.palavra)}</span>` : ''}</div></div>`).join('')}</div>`).join('')}${credito(it.slice(0, 3).flatMap(r => r.par))}`,
      folha2: (it, g) => `${it.slice(3).map(r => `<div class="fp">${r.par.map(f => `<div><img src="${C.img(f.img)}" alt=""><p style="margin:1mm 0 0;font-size:10pt"><b style="font-family:'Courier New',monospace">${esc(f.palavra)}</b> (${esc(f.pt)})</p><div class="linha-p" style="height:9mm">${g ? `<span class="resp">${esc(f.resp.palavra)}</span>` : ''}</div></div>`).join('')}</div>`).join('')}${credito(it.slice(3).flatMap(r => r.par))}` },

    { id: 'escreva', aba: 'Escreva o oposto', titulo: 'Escreva o oposto',
      instr: 'Escreva o oposto de cada palavra. As palavras estão no quadro.', instrP: 'Escreva o oposto de cada palavra em Bororo. Use as palavras do quadro.',
      gerar: () => C.amostra(todas, 8),
      tela(el, it) {
        el.innerHTML += `<div class="banco">${C.embaralha(it.map(oposto)).map(x => `<span>${esc(x.palavra)}</span>`).join('')}</div><div style="display:grid;gap:12px;max-width:640px">${it.map(x => `<label style="display:grid;grid-template-columns:240px 1fr;gap:12px;align-items:end;font-size:20px"><span>${rot(x)} <small class="pt">(${esc(x.pt)})</small></span><input class="escreve" data-resp="${esc(oposto(x).palavra)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}</div><p><button class="btn principal" type="button" data-conferir>Conferir</button></p><p class="retorno" data-retorno></p>`;
        el.addEventListener('click', e => {
          if (!e.target.closest('[data-conferir]')) return; let n = 0; const ins = $$('input[data-resp]', el);
          ins.forEach(i => { const ok = C.normal(i.value) === i.dataset.resp; i.classList.toggle('certo', ok); i.classList.toggle('errado', !ok && i.value !== ''); if (ok) n++; });
          retorno(el, n, ins.length);
        });
      },
      folha: (it, g) => `<div class="banco-p">${C.embaralha(it.map(oposto)).map(x => `<span>${esc(x.palavra)}</span>`).join('')}</div><div style="display:grid;grid-template-columns:70mm 1fr;gap:7mm 6mm;font-size:14pt;align-items:end;margin-top:4mm">${it.map(x => `<span>${x.emoji} <b style="font-family:'Courier New',monospace">${esc(x.palavra)}</b> <small>(${esc(x.pt)})</small></span><div class="linha-p">${g ? `<span class="resp">${esc(oposto(x).palavra)}</span>` : ''}</div>`).join('')}</div>` },

    { id: 'memoria', aba: 'Memória dos opostos', titulo: 'Memória dos opostos', semGabarito: true,
      instr: 'Vire duas cartas. Se uma for o oposto da outra, elas ficam abertas.', instrP: 'Recorte os cartões e brinque de memória: junte cada palavra com o seu oposto.',
      gerar: () => C.embaralha(C.amostra(P, 6).flat()),
      tela(el, it) {
        el.innerHTML += `<div class="memoria">${it.map((x, i) => `<button type="button" data-i="${i}" aria-label="carta ${i + 1}"><span class="verso">?</span><span class="frente"><span class="emo">${x.emoji}</span>${esc(x.palavra)}<small>${esc(x.pt)}</small></span></button>`).join('')}</div><p class="retorno" data-retorno></p>`;
        let abertas = [], trava = false;
        el.addEventListener('click', e => {
          const b = e.target.closest('.memoria button'); if (!b || trava || b.classList.contains('aberta') || b.classList.contains('par')) return;
          b.classList.add('aberta'); abertas.push(b); const x = it[+b.dataset.i];
          if (x.audio) { try { new Audio(C.img(x.audio)).play().catch(() => {}); } catch (er) { } }
          if (abertas.length < 2) return;
          const [a, c] = abertas.map(k => it[+k.dataset.i]); trava = true;
          if (oposto(a) === c) { abertas.forEach(k => { k.classList.remove('aberta'); k.classList.add('par'); }); abertas = []; trava = false; retorno(el, $$('.memoria .par', el).length / 2, it.length / 2); }
          else setTimeout(() => { abertas.forEach(k => k.classList.remove('aberta')); abertas = []; trava = false; }, 1100);
        });
      },
      folha: () => `<div class="cartoes">${P.flat().map(x => `<div><div><span>${x.emoji}</span>${esc(x.palavra)}<small>${esc(x.pt)}</small></div></div>`).join('')}<div></div><div></div></div>` },
  ];

  const estado = {}; let atual = EX[0];
  const abas = $('#abas');
  function marcaAbas() { abas.innerHTML = EX.map(x => `<button type="button" data-id="${x.id}" aria-pressed="${x === atual}">${x.aba}${C.medalha('opostos-' + x.id) ? '<span class="estrela">⭐</span>' : ''}</button>`).join(''); }
  abas.addEventListener('click', e => { const b = e.target.closest('button'); if (b) mostra(EX.find(x => x.id === b.dataset.id)); });
  $('#nova').onclick = () => { estado[atual.id] = atual.gerar(); mostra(atual); };
  $('#imprimir').onclick = () => {
    const it = estado[atual.id], g = $('#gab').checked && !atual.semGabarito, f = [];
    const faz = gab => { f.push(C.folha(atual.titulo + (gab ? ' · gabarito' : ''), atual.instrP, atual.folha(it, gab), gab ? { semAvaliacao: true } : {}));
      if (atual.folha2) f.push(C.folha(atual.titulo + (gab ? ' · gabarito' : ''), '', atual.folha2(it, gab), gab ? { semAvaliacao: true, semCampos: true } : { semCampos: true })); };
    faz(false); if (g) faz(true);
    C.imprimir(f);
  };
  function mostra(ex) {
    atual = ex; estado[ex.id] = estado[ex.id] || ex.gerar(); marcaAbas();
    const el = $('#ativ'), novo = el.cloneNode(false); el.replaceWith(novo);
    novo.innerHTML = `<p class="olho">JOGO ${EX.indexOf(ex) + 1} DE ${EX.length}</p><h2>${ex.titulo}</h2><p class="instr">${ex.instr}</p>`;
    ex.tela(novo, estado[ex.id]);
    $('#gab').closest('label').hidden = !!ex.semGabarito;
  }
  mostra(EX[0]);
})();
