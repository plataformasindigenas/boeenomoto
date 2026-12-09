/* Ligue imagem e palavra — Atividades Bororo (Boe Eno Moto).
 * Usa o vocabulário de ../vogais-consoantes/dados.js (TEMAS: objetos Bororo e animais da Fauna).
 * Em cada rodada aparecem 4 imagens e 4 palavras Bororo embaralhadas; a criança toca numa imagem
 * e na palavra (em qualquer ordem). Durante o jogo só aparece Bororo; a tradução aparece no fim.
 * Palavras iguais com sentidos diferentes (buke: rede de pescar / tamanduá) não entram na mesma rodada.
 */
(function () {
  const POR_RODADA = 4, RODADAS = 4;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const embaralha = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // vocabulário e desenhos da atividade Vogais e consoantes (static/atividades/vogais-consoantes/, sem alteração);
  // os caminhos de dados.js valem a partir daquela pasta, por isso são ajustados aqui
  const ITENS = Object.values(TEMAS).flatMap(t => t.itens).map(it => ({ ...it,
    img: it.img.startsWith("img/") ? "../../vogais-consoantes/" + it.img : it.img.replace(/^\.\.\/\.\.\/images\//, "../../../images/") }));
  let rodadas = [], r = 0, escolhido = null, ligados = 0, erros = 0;

  function novoJogo() {
    const itens = embaralha(ITENS);
    const n = RODADAS;
    // uma palavra só uma vez no jogo inteiro (buke é objeto e animal)
    const vistas = new Set(), unicos = itens.filter(it => !vistas.has(it.palavra) && vistas.add(it.palavra));
    rodadas = Array.from({ length: n }, (_, i) => unicos.slice(i * POR_RODADA, (i + 1) * POR_RODADA));
    r = 0; erros = 0; mostraRodada();
  }

  function mostraRodada() {
    escolhido = null; ligados = 0;
    const grupo = rodadas[r];
    const imgs = embaralha(grupo), pals = embaralha(grupo);
    $("#jogo").innerHTML = `
      <div class="progresso" aria-label="Rodada ${r + 1} de ${rodadas.length}">${rodadas.map((_, i) =>
        `<span class="${i < r ? "feito" : i === r ? "agora" : ""}"></span>`).join("")}</div>
      <div class="quadro" id="quadro">
        <svg class="linhas" id="linhas" aria-hidden="true"></svg>
        <div class="coluna">${imgs.map((it, i) =>
          `<button type="button" class="item imagem" data-k="${esc(it.palavra)}" aria-label="Imagem ${i + 1}"><img src="${esc(it.img)}" alt=""></button>`).join("")}</div>
        <div class="coluna">${pals.map(it =>
          `<button type="button" class="item palavra" data-k="${esc(it.palavra)}" lang="bor">${esc(it.palavra)}</button>`).join("")}</div>
      </div>
      <p class="aviso" id="aviso" aria-live="polite"></p>
      <div class="acoes" id="acoes"></div>`;
    document.querySelectorAll(".item").forEach(b => b.onclick = () => toca(b));
  }

  function toca(b) {
    if (b.classList.contains("certo")) return;
    if (!escolhido) { escolhido = b; b.classList.add("escolhido"); return; }
    if (escolhido === b) { b.classList.remove("escolhido"); escolhido = null; return; }
    const mesmoLado = escolhido.classList.contains("imagem") === b.classList.contains("imagem");
    if (mesmoLado) { escolhido.classList.remove("escolhido"); escolhido = b; b.classList.add("escolhido"); return; }
    const a = escolhido; escolhido = null; a.classList.remove("escolhido");
    if (a.dataset.k === b.dataset.k) {
      a.classList.add("certo"); b.classList.add("certo"); a.disabled = b.disabled = true;
      linha(a.classList.contains("imagem") ? a : b, a.classList.contains("imagem") ? b : a);
      ligados++;
      $("#aviso").textContent = ligados === POR_RODADA ? "Muito bem!" : "";
      if (ligados === POR_RODADA) {
        const ultima = r === rodadas.length - 1;
        $("#acoes").innerHTML = `<button type="button" class="btn principal">${ultima ? "Ver resultado" : "Próxima →"}</button>`;
        const prox = $("#acoes .btn"); prox.focus();
        prox.onclick = () => { if (ultima) fim(); else { r++; mostraRodada(); } };
      }
    } else {
      erros++;
      [a, b].forEach(x => { x.classList.add("errado"); setTimeout(() => x.classList.remove("errado"), 350); });
      $("#aviso").textContent = "Tente de novo.";
    }
  }

  function linha(img, pal) {
    const q = $("#quadro").getBoundingClientRect(), a = img.getBoundingClientRect(), b = pal.getBoundingClientRect();
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    l.setAttribute("x1", a.right - q.left); l.setAttribute("y1", a.top + a.height / 2 - q.top);
    l.setAttribute("x2", b.left - q.left); l.setAttribute("y2", b.top + b.height / 2 - q.top);
    $("#linhas").append(l);
  }

  function fim() {
    const todas = rodadas.flat();
    const est = erros === 0 ? 3 : erros <= 3 ? 2 : 1;
    $("#jogo").innerHTML = `<div class="fim">
      <div class="estrelas" aria-label="${est} estrelas">${"★".repeat(est)}${"☆".repeat(3 - est)}</div>
      <h2>Você ligou as ${todas.length} imagens!${erros ? ` (${erros} ${erros === 1 ? "tentativa errada" : "tentativas erradas"})` : ""}</h2>
      <p>As palavras, com a tradução em português:</p>
      <ul class="traducao">${todas.map(it => `<li><b lang="bor">${esc(it.palavra)}</b> — ${esc(it.pt)}</li>`).join("")}</ul>
      ${todas.some(it => it.credito) ? `<p class="nota">Fotos: ${todas.filter(it => it.credito).map(it => `${esc(it.pt)}: ${esc(it.credito)}`).join(" · ")}.</p>` : ""}
      <button type="button" class="btn principal" id="denovo">Jogar de novo</button>
    </div>`;
    $("#denovo").onclick = novoJogo;
  }

  addEventListener("resize", () => { /* refaz as linhas ao girar o celular */
    const svg = $("#linhas"); if (!svg) return; svg.innerHTML = "";
    const certos = [...document.querySelectorAll(".item.imagem.certo")];
    certos.forEach(img => linha(img, document.querySelector(`.item.palavra.certo[data-k="${CSS.escape(img.dataset.k)}"]`)));
  });

  novoJogo();
})();
