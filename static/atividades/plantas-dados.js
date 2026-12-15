/* Plantas usadas nas atividades (pastas 7-8-anos e 9-10-anos).
 * Fonte: data/ethnobotany.yaml (página Etnobotânica da Plataforma) e data/dictionary.tsv.
 * Só entram plantas que têm: (1) o MESMO nome em Bororo na Etnobotânica e no Dicionário,
 * (2) o mesmo sentido em português nas duas fontes, (3) foto com autor e licença.
 * texto: a frase de uso em Bororo, como está na Etnobotânica (sem tradução: a tradução está em
 * preparação com a comunidade). Ficou sem texto a planta cujo texto fala de aroe ou mistura português.
 * Caminhos a partir de atividades/<pasta>/<atividade>/. Grafias a conferir com professoras e professores Boe. */
window.PLANTAS = [
  { id: "033", p: "tugogo", pt: "buritirana", img: "../../../images/ethnobotany_033_inaturalist.jpg",
    c: "© Nelson Wisnik, CC BY-NC, via iNaturalist",
    texto: "Erubore ema tubegagurugi. Rore pai-pai jewuge boere ekuiedo ema" },
  { id: "045", p: "nonogo", pt: "urucum", img: "../../../images/ethnobotany_045_inaturalist.jpg",
    c: "© UNIRSE Irzalee,Ortiz, CC BY-NC, via iNaturalist", texto: "" },
  { id: "102", p: "bie", pt: "jenipapo", img: "../../../images/ethnobotany_102_inaturalist.jpg",
    c: "© Lucas Kaminski, CC BY, via iNaturalist", texto: "" },
  { id: "118", p: "bato", pt: "mangaba", img: "../../../images/ethnobotany_118_inaturalist.jpg",
    c: "© João Medeiros, CC BY, via iNaturalist",
    texto: "Boere kurodu kowuje, boere betudo, boere kurudo." },
  { id: "067", p: "eka", pt: "mutamba", img: "../../../images/ethnobotany_067_inaturalist.jpg",
    c: "© Christian Grenier, CC BY-NC, via iNaturalist",
    texto: "Ere udo ainono kodudu rerore (rakare kodi durure kodi)" },
  { id: "054", p: "tuguje", pt: "cansanção", img: "../../../images/ethnobotany_054_inaturalist.jpg",
    c: "© Jason Sharp, CC BY-NC-SA, via iNaturalist",
    texto: "Boe ere tubaro ipodo ema boe ere tuwai jurado ema" },
  { id: "275", p: "pora", pt: "aguapé", img: "../../../images/ethnobotany_275_inaturalist.jpg",
    c: "Domínio público (CC0), via iNaturalist", texto: "" },
  { id: "047", p: "jatugo", pt: "cajá", img: "../../../images/ethnobotany_047_inaturalist.jpg",
    c: "© Marco Schmidt, CC BY-SA, via iNaturalist", texto: "" },
  { id: "184", p: "boko", pt: "marmelada-preta", img: "../../../images/ethnobotany_184_inaturalist.jpg",
    c: "© Eric Fischer Rempe, CC BY-NC, via iNaturalist", texto: "" }
];

/* Palavras do Dicionário que juntam uma planta a outra palavra (entrada = sentido, como no data/dictionary.tsv). */
window.PLANTAS_COMPOSTOS = [
  { falta: "bie", resto: "tudu", pt: "tinta do jenipapo" },
  { falta: "eka", resto: "tugudu", pt: "cozido de frutas de mutamba" },
  { falta: "eka", resto: "i", pt: "mutamba (a árvore)" },
  { falta: "jatugo", resto: "i", pt: "cajazeiro (a árvore do cajá)" }
];

/* Frases e expressões do Dicionário (campo example_sent ou entrada), para montar na ordem certa. */
window.PLANTAS_FRASES = [
  { bor: "Muga ure kaibori to kuiada ji", pt: "Mamãe socou milho com a mão de pilão." },
  { bor: "are a ra", pt: "Você debulhou a semente." },
  { bor: "raru ki", pt: "folha seca" },
  { bor: "bie tudu", pt: "tinta do jenipapo" },
  { bor: "eka tugudu", pt: "cozido de frutas de mutamba" }
];
