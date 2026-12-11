/* Ler, interpretar e traduzir — Atividades Bororo (Boe Eno Moto).
 * 1. Ler: o texto aparece só em Bororo.
 * 2. Interpretar: perguntas; a criança toca na palavra ou na frase do texto (em Bororo) que responde.
 * 3. Traduzir: a criança escreve a sua tradução de cada frase.
 * Fim: a tradução em português aparece ao lado da tradução da criança.
 */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const embaralha = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ETAPAS = ["1. Ler", "2. Interpretar", "3. Traduzir", "Tradução"];

  const params = new URLSearchParams(location.search);
  let id = TEXTOS[params.get("texto")] ? params.get("texto") : Object.keys(TEXTOS)[0];
  let etapa = 0, q = 0, acertos = 0, errou = false, respostas = [];
  const T = () => TEXTOS[id];
  const titulos = () => new Set(T().titulos || []);
  const frasesDeTexto = () => T().frases.map((f, i) => ({ ...f, i })).filter(f => !titulos().has(f.i));

  function botoes() {
    $("#temas").innerHTML = Object.entries(TEXTOS).map(([k, t]) =>
      `<button type="button" data-k="${k}" aria-pressed="${k === id}" lang="bor">${esc(t.titulo)}</button>`).join("");
    $("#temas").querySelectorAll("button").forEach(b => b.onclick = () => {
      id = b.dataset.k; history.replaceState(null, "", "?texto=" + id); botoes(); comeca();
    });
  }
  function marcaEtapa() {
    $("#etapas").innerHTML = ETAPAS.map((e, i) => `<li class="${i < etapa ? "feita" : i === etapa ? "agora" : ""}">${e}</li>`).join("");
  }
  function texto(numerado) {
    let n = 0;
    return T().frases.map((f, i) => titulos().has(i)
      ? `<p class="frase titulo" lang="bor">${esc(f.bor)}</p>`
      : `<p class="frase" lang="bor">${numerado ? `<span class="n">${++n}</span>` : ""}${esc(f.bor)}</p>`).join("");
  }
  const botao = (rotulo, fn) => { $("#acoes").innerHTML = `<button type="button" class="btn principal">${rotulo}</button>`; const b = $("#acoes .btn"); b.onclick = fn; return b; };

  function comeca() { etapa = 0; q = 0; acertos = 0; respostas = []; ler(); }

  function ler() {
    marcaEtapa();
    $("#jogo").innerHTML = `<div class="cartao-texto"><h2 lang="bor">${esc(T().titulo)}</h2>${texto(true)}</div><div class="acoes" id="acoes"></div>`;
    botao("Já li. Responder às perguntas →", () => { etapa = 1; q = 0; acertos = 0; pergunta(); });
  }

  function pergunta() {
    marcaEtapa(); errou = false;
    const P = T().perguntas[q];
    const opcoes = P.palavras
      ? P.palavras.map((w, i) => ({ txt: w, certa: i === P.certa }))
      : embaralha(frasesDeTexto().map(f => ({ txt: f.bor, certa: f.i === P.frase })));
    $("#jogo").innerHTML = `
      <div class="progresso" aria-label="Pergunta ${q + 1} de ${T().perguntas.length}">${T().perguntas.map((_, i) =>
        `<span class="${i < q ? "feito" : i === q ? "agora" : ""}"></span>`).join("")}</div>
      <div class="cartao-texto pergunta-box">
        <p class="pergunta">${esc(P.p)}</p>
        <p class="nota">${P.palavras ? "Toque na palavra certa." : "Toque na frase do texto que responde."}</p>
        <div class="escolhas${P.palavras ? " palavras" : ""}">${opcoes.map((o, i) =>
          `<button type="button" class="escolha" data-i="${i}" lang="bor">${esc(o.txt)}</button>`).join("")}</div>
      </div>
      <div class="acoes" id="acoes"></div>`;
    document.querySelectorAll(".escolha").forEach(b => b.onclick = () => {
      const o = opcoes[+b.dataset.i];
      if (!o.certa) { errou = true; b.classList.add("errada"); b.disabled = true; return; }
      if (!errou) acertos++;
      document.querySelectorAll(".escolha").forEach(x => x.disabled = true); b.classList.add("certa");
      const ultima = q === T().perguntas.length - 1;
      botao(ultima ? "Agora vamos traduzir →" : "Próxima →", () => { if (ultima) { etapa = 2; traduzir(); } else { q++; pergunta(); } }).focus();
    });
  }

  function traduzir() {
    marcaEtapa();
    const fr = frasesDeTexto();
    $("#jogo").innerHTML = `<div class="cartao-texto">
        <h2>Escreva a sua tradução em português</h2>
        <p class="nota">Acertou ${acertos} de ${T().perguntas.length} perguntas na primeira tentativa. Agora traduza cada frase do jeito que você entendeu.</p>
        <div class="traduzir">${fr.map((f, k) => `<label><span class="bor" lang="bor"><b>${k + 1}.</b> ${esc(f.bor)}</span>
          <textarea data-k="${k}" placeholder="Sua tradução">${esc(respostas[k] || "")}</textarea></label>`).join("")}</div>
      </div><div class="acoes" id="acoes"></div>`;
    botao("Terminei. Ver a tradução →", () => {
      respostas = [...document.querySelectorAll(".traduzir textarea")].map(t => t.value.trim());
      etapa = 3; fim();
    });
  }

  function fim() {
    marcaEtapa();
    const fr = frasesDeTexto();
    $("#jogo").innerHTML = `<div class="cartao-texto">
        <h2>${esc(T().tituloPt)}: compare com a sua tradução</h2>
        <div class="comparar">${fr.map((f, k) => `<div class="bloco">
          <div class="bor" lang="bor">${k + 1}. ${esc(f.bor)}</div>
          <p class="sua">Sua tradução: ${respostas[k] ? esc(respostas[k]) : "<i>(em branco)</i>"}</p>
          <p class="pt">Tradução: ${esc(f.pt)}</p></div>`).join("")}</div>
        <p class="fonte">Fonte: ${esc(T().fonte)}</p>
      </div><div class="acoes" id="acoes"></div>`;
    botao("Fazer de novo", comeca);
  }

  botoes();
  comeca();
})();
