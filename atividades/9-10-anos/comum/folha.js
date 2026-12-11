/* Pasta "Crianças de 9 e 10 anos" — folhas de escrever que funcionam na tela e no papel.
 * - [data-campo="id"]: lugar de escrever (div = várias linhas, input = uma linha). Salva sozinho neste navegador.
 * - [data-banco]: banco de palavras Bororo; tocar numa palavra a escreve onde o cursor estava.
 * - [data-figura="id"]: quadro onde se escolhe um desenho ou foto (ou fica em branco para desenhar).
 * - [data-estrelas="id"]: de 1 a 5 estrelas.
 * - [data-aba] / [data-painel]: partes da mesma página (só a parte aberta é impressa).
 * - [data-acao="imprimir" | "imprimir-branco" | "limpar"]. */
(function () {
  "use strict";
  var PREFIXO = "boe910:" + location.pathname.replace(/index\.html$/, "") + ":";
  var memoria = {};
  function ler(id) {
    try { var v = localStorage.getItem(PREFIXO + id); return v === null ? memoria[id] : v; }
    catch (e) { return memoria[id]; }
  }
  function salvar(id, v) {
    memoria[id] = v;
    try { if (v === "" || v == null) localStorage.removeItem(PREFIXO + id); else localStorage.setItem(PREFIXO + id, v); } catch (e) {}
  }
  var ouvintes = [];
  function mudou(id) { ouvintes.forEach(function (f) { f(id); }); }

  function el(tag, attrs, filhos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "texto") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (filhos || []).forEach(function (f) { e.appendChild(f); });
    return e;
  }

  /* ---------- campos ---------- */
  var ultimoCampo = null, ultimaFaixa = null;
  function lembrarCursor(campo) {
    ultimoCampo = campo;
    if (campo.tagName !== "INPUT") {
      var s = window.getSelection();
      if (s.rangeCount && campo.contains(s.anchorNode)) ultimaFaixa = s.getRangeAt(0).cloneRange();
    }
  }
  function prepararCampo(c) {
    var id = c.getAttribute("data-campo");
    if (c.type === "checkbox" || c.type === "radio") {
      c.checked = ler(id) === c.value;
      c.addEventListener("change", function () {
        if (c.type === "radio") document.querySelectorAll('[data-campo="' + id + '"]').forEach(function (o) { if (o !== c) o.checked = false; });
        salvar(id, c.checked ? c.value : ""); mudou(id);
      });
      return;
    }
    var multi = c.tagName !== "INPUT";
    if (multi) {
      c.setAttribute("contenteditable", "true");
      c.setAttribute("role", "textbox");
      c.setAttribute("aria-multiline", "true");
      if (c.dataset.dica) c.setAttribute("aria-label", c.dataset.dica);
    }
    c.setAttribute("spellcheck", "false");
    var v = ler(id);
    if (v == null && c.hasAttribute("data-hoje")) v = new Date().toLocaleDateString("pt-BR");
    if (v != null) { if (multi) c.innerText = v; else c.value = v; }
    c.addEventListener("input", function () {
      var t = multi ? c.innerText.replace(/\n$/, "") : c.value;
      if (multi && t.trim() === "") c.innerHTML = "";
      salvar(id, t); mudou(id);
    });
    if (multi) c.addEventListener("paste", function (e) {
      e.preventDefault();
      var t = (e.clipboardData || window.clipboardData).getData("text");
      document.execCommand("insertText", false, t);
    });
    ["focus", "keyup", "mouseup", "input"].forEach(function (ev) { c.addEventListener(ev, function () { lembrarCursor(c); }); });
  }
  function escreverNoCampo(texto) {
    var c = ultimoCampo || document.querySelector("[data-painel]:not([hidden]) [data-campo]:not(input)") || document.querySelector("[data-campo]:not(input)");
    if (!c) return;
    if (c.tagName === "INPUT") {
      var a = c.selectionStart == null ? c.value.length : c.selectionStart;
      var antes = c.value.slice(0, a), espaco = antes && !/\s$/.test(antes) ? " " : "";
      c.setRangeText(espaco + texto + " ", a, c.selectionEnd == null ? a : c.selectionEnd, "end");
      c.focus(); c.dispatchEvent(new Event("input"));
      return;
    }
    c.focus();
    var s = window.getSelection();
    if (ultimaFaixa && c.contains(ultimaFaixa.startContainer)) { s.removeAllRanges(); s.addRange(ultimaFaixa); }
    else { var r = document.createRange(); r.selectNodeContents(c); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
    var antesTxt = "";
    try { var r2 = s.getRangeAt(0).cloneRange(); r2.setStart(c, 0); antesTxt = r2.toString(); } catch (e) {}
    var ins = (antesTxt && !/\s$/.test(antesTxt) ? " " : "") + texto + " ";
    if (!document.execCommand("insertText", false, ins)) { c.innerText += ins; c.dispatchEvent(new Event("input")); }
    lembrarCursor(c);
  }

  /* ---------- banco de palavras ---------- */
  function montarBanco(caixa) {
    var grupos = (caixa.dataset.banco || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    if (!grupos.length) grupos = Object.keys(window.BANCO || {});
    caixa.appendChild(el("p", { "class": "banco-titulo", texto: "Banco de palavras Bororo" }));
    caixa.appendChild(el("p", { "class": "banco-dica nao-imprime", texto: "Toque numa palavra para escrevê-la onde está o cursor." }));
    grupos.forEach(function (g) {
      var lista = (window.BANCO || {})[g]; if (!lista) return;
      var linha = el("div", { "class": "banco-grupo" }, [el("span", { "class": "banco-nome", texto: g })]);
      lista.forEach(function (par) {
        var b = el("button", { type: "button", "class": "chip", lang: "bor", title: par[1] });
        b.appendChild(el("b", { texto: par[0] }));
        b.appendChild(el("small", { lang: "pt-BR", texto: par[1] }));
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { escreverNoCampo(par[0]); });
        linha.appendChild(b);
      });
      caixa.appendChild(linha);
    });
  }

  /* ---------- figuras ---------- */
  var dialogo = null, figuraAlvo = null;
  function figuraPorImg(img) { return (window.FIGURAS || []).filter(function (f) { return f.img === img; })[0]; }
  function mostrarFigura(q) {
    var img = ler(q.getAttribute("data-figura")) || "";
    var f = figuraPorImg(img);
    q.innerHTML = "";
    q.classList.toggle("vazia", !f);
    if (f) {
      q.appendChild(el("img", { src: f.img, alt: f.pt }));
      q.appendChild(el("span", { "class": "fig-nome", lang: "bor", texto: f.p }));
    } else {
      q.appendChild(el("span", { "class": "fig-vazia nao-imprime", texto: q.dataset.dica || "Toque para escolher um desenho, ou deixe em branco e desenhe no papel." }));
    }
    atualizarCreditos();
  }
  function abrirGaleria(q) {
    figuraAlvo = q;
    if (!dialogo) {
      dialogo = el("dialog", { "class": "galeria", "aria-label": "Escolher figura" });
      var grade = el("div", { "class": "galeria-grade" });
      var limpar = el("button", { type: "button", "class": "galeria-item galeria-branco" }, [el("span", { texto: "Sem figura: vou desenhar" })]);
      limpar.addEventListener("click", function () { escolher(""); });
      grade.appendChild(limpar);
      (window.FIGURAS || []).forEach(function (f) {
        var b = el("button", { type: "button", "class": "galeria-item" }, [
          el("img", { src: f.img, alt: "", loading: "lazy" }), el("b", { lang: "bor", texto: f.p }), el("small", { texto: f.pt })]);
        b.addEventListener("click", function () { escolher(f.img); });
        grade.appendChild(b);
      });
      var fechar = el("button", { type: "button", "class": "btn" , texto: "Fechar" });
      fechar.addEventListener("click", function () { dialogo.close(); });
      dialogo.appendChild(el("p", { "class": "galeria-titulo", texto: "Escolha uma figura" }));
      dialogo.appendChild(grade);
      dialogo.appendChild(fechar);
      document.body.appendChild(dialogo);
    }
    if (dialogo.showModal) dialogo.showModal(); else dialogo.setAttribute("open", "");
  }
  function escolher(img) {
    if (figuraAlvo) { var id = figuraAlvo.getAttribute("data-figura"); salvar(id, img); mostrarFigura(figuraAlvo); mudou(id); }
    if (dialogo.close) dialogo.close(); else dialogo.removeAttribute("open");
  }
  function atualizarCreditos() {
    var caixa = document.querySelector("[data-creditos]"); if (!caixa) return;
    var vistos = {}, linhas = [];
    var escopo = document.querySelector("[data-painel]") ? document.querySelector("[data-painel]:not([hidden])") : document;
    if (!escopo) return;
    escopo.querySelectorAll("[data-figura] img").forEach(function (i) {
      var f = figuraPorImg(i.getAttribute("src"));
      if (f && f.c && !vistos[f.img]) { vistos[f.img] = 1; linhas.push(f.p + ": " + f.c); }
    });
    caixa.textContent = linhas.length ? "Fotos: " + linhas.join(" · ") + "." : "";
  }

  /* ---------- estrelas ---------- */
  function montarEstrelas(caixa) {
    var id = caixa.getAttribute("data-estrelas");
    caixa.setAttribute("role", "radiogroup");
    caixa.setAttribute("aria-label", "Quantas estrelas");
    function pintar() {
      var n = parseInt(ler(id) || "0", 10);
      caixa.querySelectorAll("button").forEach(function (b, i) { b.classList.toggle("acesa", i < n); b.setAttribute("aria-checked", i + 1 === n ? "true" : "false"); });
    }
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = el("button", { type: "button", role: "radio", "aria-label": n + (n === 1 ? " estrela" : " estrelas"), texto: "★" });
      b.addEventListener("click", function () { salvar(id, ler(id) === String(n) ? "" : String(n)); pintar(); mudou(id); });
      caixa.appendChild(b);
    })(i);
    pintar();
    caixa._pintar = pintar;
  }

  /* ---------- abas ---------- */
  function montarAbas() {
    var botoes = document.querySelectorAll("[data-aba]");
    if (!botoes.length) return;
    function abrir(nome, rolar) {
      var existe = document.querySelector('[data-painel="' + nome + '"]');
      if (!existe) nome = botoes[0].getAttribute("data-aba");
      botoes.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-aba") === nome ? "true" : "false"); });
      document.querySelectorAll("[data-painel]").forEach(function (p) { p.hidden = p.getAttribute("data-painel") !== nome; });
      document.querySelectorAll("[data-titulo-aba]").forEach(function (t) {
        var b = document.querySelector('[data-aba="' + nome + '"]'); t.textContent = b ? b.getAttribute("data-titulo") || b.textContent : "";
      });
      ultimoCampo = null; ultimaFaixa = null;
      atualizarCreditos();
      if (rolar) history.replaceState(null, "", "#" + nome);
    }
    botoes.forEach(function (b) { b.addEventListener("click", function () { abrir(b.getAttribute("data-aba"), true); }); });
    abrir(location.hash.slice(1), false);
    window.addEventListener("hashchange", function () { abrir(location.hash.slice(1), false); });
  }

  /* ---------- imprimir e limpar ---------- */
  function noEscopo() {
    var painel = document.querySelector("[data-painel]:not([hidden])");
    var todos = Array.prototype.slice.call(document.querySelectorAll("[data-campo], [data-figura], [data-estrelas]"));
    return todos.filter(function (e) { var p = e.closest("[data-painel]"); return !p || p === painel; });
  }
  function esvaziar(lista) {
    lista.forEach(function (e) {
      if (e.hasAttribute("data-campo")) { if (e.type === "checkbox" || e.type === "radio") e.checked = false; else if (e.tagName === "INPUT") e.value = ""; else e.innerHTML = ""; }
      else if (e.hasAttribute("data-figura")) { e.innerHTML = ""; e.classList.add("vazia"); }
      else if (e.hasAttribute("data-estrelas")) e.querySelectorAll("button").forEach(function (b) { b.classList.remove("acesa"); });
    });
  }
  function recarregar(lista) {
    lista.forEach(function (e) {
      if (e.hasAttribute("data-campo")) { var v = ler(e.getAttribute("data-campo")) || ""; if (e.type === "checkbox" || e.type === "radio") e.checked = v === e.value; else if (e.tagName === "INPUT") e.value = v; else e.innerText = v; }
      else if (e.hasAttribute("data-figura")) mostrarFigura(e);
      else if (e.hasAttribute("data-estrelas") && e._pintar) e._pintar();
    });
  }
  function imprimirEmBranco() {
    var lista = noEscopo();
    document.body.classList.add("branco");
    document.dispatchEvent(new CustomEvent("folha:branco", { detail: true }));
    esvaziar(lista);
    var feito = false;
    function voltar() {
      if (feito) return; feito = true;
      document.body.classList.remove("branco");
      recarregar(lista);
      document.dispatchEvent(new CustomEvent("folha:branco", { detail: false }));
      window.removeEventListener("afterprint", voltar);
    }
    window.addEventListener("afterprint", voltar);
    window.print();
    setTimeout(function () { window.addEventListener("focus", voltar, { once: true }); }, 500);
  }
  function montarAcoes() {
    document.querySelectorAll("[data-acao]").forEach(function (b) {
      var a = b.getAttribute("data-acao"), texto = b.textContent, espera = null;
      b.addEventListener("click", function () {
        if (a === "imprimir") window.print();
        else if (a === "imprimir-branco") imprimirEmBranco();
        else if (a === "limpar") {
          if (!espera) {
            b.textContent = "Toque de novo para apagar tudo"; b.classList.add("alerta");
            espera = setTimeout(function () { b.textContent = texto; b.classList.remove("alerta"); espera = null; }, 3500);
            return;
          }
          clearTimeout(espera); espera = null; b.textContent = texto; b.classList.remove("alerta");
          var lista = noEscopo();
          lista.forEach(function (e) { salvar(e.getAttribute("data-campo") || e.getAttribute("data-figura") || e.getAttribute("data-estrelas"), ""); });
          esvaziar(lista); recarregar(lista);
          document.dispatchEvent(new CustomEvent("folha:limpa"));
          lista.forEach(function (e) { mudou(e.getAttribute("data-campo") || e.getAttribute("data-figura") || e.getAttribute("data-estrelas")); });
        }
      });
    });
  }

  function iniciar() {
    document.querySelectorAll("[data-campo]").forEach(prepararCampo);
    document.querySelectorAll("[data-banco]").forEach(montarBanco);
    document.querySelectorAll("[data-figura]").forEach(function (q) {
      q.setAttribute("role", "button"); q.setAttribute("tabindex", "0");
      q.addEventListener("click", function () { abrirGaleria(q); });
      q.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirGaleria(q); } });
      mostrarFigura(q);
    });
    document.querySelectorAll("[data-estrelas]").forEach(montarEstrelas);
    montarAbas();
    montarAcoes();
    atualizarCreditos();
  }

  window.Folha = {
    ler: ler, salvar: salvar, el: el, escrever: escreverNoCampo,
    aoMudar: function (f) { ouvintes.push(f); },
    prepararCampo: prepararCampo, recarregar: recarregar
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
