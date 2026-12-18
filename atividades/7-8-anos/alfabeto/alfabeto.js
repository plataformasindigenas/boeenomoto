// Alfabeto Bororo — vídeo-atividade do alfabeto (sem dependências).
// Animação calculada a partir do tempo; dados em alfabeto-dados.js, cores do Boe Eno Moto.
// Toda a animação é calculada a partir do tempo (render(t)), o que permite
// tocar, pausar, avançar e também gerar o MP4 quadro a quadro.

const $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOutBack = x => { const c = 1.70158, d = x - 1; return 1 + (c + 1) * d * d * d + c * d * d; };
const easeOut = x => 1 - Math.pow(1 - x, 3);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const BASE_BEAT = 0.6;              // 100 batidas por minuto
const INTRO_BEATS = 8, LETTER_BEATS = 6, WORD_BEATS = 4, OUTRO_BEATS = 10;
const params = new URLSearchParams(location.search);
const RENDER = params.has('render');

let data, letters = [], timeline = [], duration = 0, speed = 1, beat = BASE_BEAT;
let playing = false, loop = false, pos = 0, ctx = null, session = null, t0 = 0, raf = 0;
let cancao = null;                   // gravação única opcional (música inteira)
const voices = new Map();            // gravações por letra
const voiceStarted = new Set();

/* ---------------- dados e linha do tempo ---------------- */

async function load() {
  data = window.ALFABETO;
  if (!data) throw new Error('alfabeto-dados.js não carregado');
  letters = data.letras;
  // pré-carrega ilustrações
  await Promise.all(letters.flatMap(l => l.palavras).map(p => new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = p.imagem; })));
  // gravações (opcionais)
  if (data.cancao) {
    cancao = new Audio(data.cancao); cancao.preload = 'auto';
    await new Promise(ok => { cancao.onloadedmetadata = ok; cancao.onerror = () => { cancao = null; ok(); }; });
  }
  await Promise.all(letters.filter(l => l.audio).map(l => new Promise(ok => {
    const a = new Audio(l.audio); a.preload = 'auto';
    a.onloadedmetadata = () => { voices.set(l.letra, a); ok(); };
    a.onerror = () => ok();
  })));
  const n = voices.size;
  $('status').textContent = cancao ? 'Gravação da música carregada.' :
    n ? `${n} de ${letters.length} letras com voz gravada; as demais tocam só a melodia.` :
        'Ainda sem gravações de voz: o vídeo toca a melodia instrumental.';
}

function build() {
  beat = BASE_BEAT / speed;
  timeline = [];
  if (cancao) {                               // tempos definidos pela gravação única
    const starts = letters.map(l => l.inicio);
    const first = starts[0] ?? INTRO_BEATS * BASE_BEAT;
    timeline.push({ kind: 'intro', start: 0, end: first });
    letters.forEach((l, i) => {
      const s = starts[i] ?? (first + i * LETTER_BEATS * BASE_BEAT);
      const e = starts[i + 1] ?? (s + LETTER_BEATS * BASE_BEAT);
      timeline.push({ kind: 'letter', i, start: s, end: e, beats: Math.max(1, Math.round((e - s) / BASE_BEAT)) });
    });
    const last = timeline[timeline.length - 1].end;
    timeline.push({ kind: 'outro', start: last, end: Math.max(last + 3, cancao.duration || last + 6) });
    beat = BASE_BEAT;
  } else {
    let t = INTRO_BEATS * beat;
    timeline.push({ kind: 'intro', start: 0, end: t, beats: INTRO_BEATS });
    letters.forEach((l, i) => {
      const v = voices.get(l.letra);
      const base = LETTER_BEATS + WORD_BEATS * (l.palavras.length - 1);
      const beats = v ? Math.max(base, Math.ceil((v.duration + 0.4) / beat)) : base;
      timeline.push({ kind: 'letter', i, start: t, end: t + beats * beat, beats });
      t += beats * beat;
    });
    timeline.push({ kind: 'outro', start: t, end: t + OUTRO_BEATS * beat, beats: OUTRO_BEATS });
  }
  duration = timeline[timeline.length - 1].end;
}

const segAt = t => timeline.find(s => t < s.end) || timeline[timeline.length - 1];

/* ---------------- desenho ---------------- */

function setupDom() {
  $('titleLetters').innerHTML = letters.map(l => `<b>${cap(l.letra)}</b>`).join('');
  $('allLetters').innerHTML = letters.map(l => `<span>${cap(l.letra)}</span>`).join('');
  $('track').innerHTML = letters.map((l, i) => `<li data-i="${i}" tabindex="0" role="button" aria-label="Letra ${cap(l.letra)}" class="${l.letra.length > 1 ? 'dg' : ''}">${cap(l.letra)}</li>`).join('');
}

let shownLetter = -1;
function render(t) {
  const seg = segAt(t), u = t - seg.start, len = seg.end - seg.start;
  const intro = $('intro'), scene = $('letterScene'), outro = $('outro');
  const fadeOut = clamp((seg.end - t) / (0.35 * beat));
  intro.style.opacity = scene.style.opacity = outro.style.opacity = 0;

  if (seg.kind === 'intro') {
    const a = 0.35 + 0.65 * easeOut(clamp(u / (1.5 * beat)));
    intro.style.opacity = Math.min(a, fadeOut);
    intro.style.transform = `scale(${0.92 + 0.08 * a})`;
    [...$('titleLetters').children].forEach((b, k) => {
      const x = clamp((u - 2 * beat - k * (len - 3 * beat) / letters.length / 1.4) / (0.5 * beat));
      b.style.opacity = x; b.style.transform = `translateY(${(1 - easeOutBack(x)) * 30}px)`;
    });
  } else if (seg.kind === 'letter') {
    const l = letters[seg.i], n = l.palavras.length;
    const k = clamp(Math.floor((u - 2 * beat) / (WORD_BEATS * beat)), 0, n - 1);
    const key = seg.i + ':' + k;
    if (shownLetter !== key) {
      shownLetter = key;
      $('upper').textContent = cap(l.letra);
      $('bigLetter').classList.toggle('digraph', l.letra.length > 1);
      $('lower').textContent = l.letra;
      const p = l.palavras[k];
      $('wordImage').src = p.imagem;
      $('wordImage').alt = p.palavra;
      $('wordCard').classList.toggle('photo', /\.(jpe?g|png|webp)$/i.test(p.imagem));
      $('word').classList.toggle('long', p.palavra.length > 9);
      // destaca a letra onde ela aparece primeiro (em Bororo, d e g não começam palavras: kudobo, jugo)
      const nl = l.letra.length, at = Math.max(0, p.palavra.indexOf(l.letra));
      $('word').innerHTML = `${esc(p.palavra.slice(0, at))}<span class="first">${esc(p.palavra.slice(at, at + nl))}</span>${esc(p.palavra.slice(at + nl))}`;
      $('gloss').textContent = p.pt;
      $('dots').innerHTML = n > 1 ? l.palavras.map((_, j) => `<i class="${j === k ? 'on' : ''}"></i>`).join('') : '';
    }
    const enter = clamp(u / (0.25 * beat));
    scene.style.opacity = Math.min(enter, fadeOut);
    // letra: entra com salto e pulsa a cada batida
    const pop = easeOutBack(clamp(u / (0.7 * beat)));
    const ph = (u / beat) % 1, pulse = 1 + 0.05 * Math.exp(-ph * 6) * (u > 0.7 * beat ? 1 : 0);
    $('bigLetter').style.transform = `scale(${pop * pulse}) rotate(${(1 - pop) * -12}deg)`;
    // cada palavra + figura entra na sua vez (3ª batida, depois a cada 4 batidas)
    const wStart = (2 + k * WORD_BEATS) * beat;
    const c = clamp((u - wStart) / (0.6 * beat));
    const out = k < n - 1 ? clamp((wStart + WORD_BEATS * beat - u) / (0.3 * beat)) : 1;
    const card = $('wordCard');
    card.style.opacity = Math.min(easeOut(c), out);
    const from = k === 0 ? 8 : 0, sx = k === 0 ? 0 : (1 - easeOut(c)) * 6;
    card.style.transform = `translate(${sx}cqw, ${(1 - easeOut(c)) * from}cqh) scale(${0.9 + 0.1 * easeOutBack(c)})`;
    const f = clamp((u - wStart - beat) / (0.5 * beat));
    const first = $('word').firstElementChild;
    if (first) first.style.transform = `scale(${1 + 0.35 * Math.sin(Math.PI * f)})`;
  } else {
    outro.style.opacity = Math.min(easeOut(clamp(u / beat)), clamp((seg.end - t) / (1.2 * beat)));
    [...$('allLetters').children].forEach((s, k) => {
      const x = clamp((u - 0.5 * beat - k * 0.22 * beat) / (0.5 * beat));
      s.style.opacity = x; s.style.transform = `scale(${easeOutBack(x)})`;
    });
  }
  // faixa de letras
  const cur = seg.kind === 'letter' ? seg.i : seg.kind === 'outro' ? letters.length : -1;
  [...$('track').children].forEach((li, k) => {
    li.classList.toggle('now', k === cur); li.classList.toggle('done', k < cur);
  });
  $('track').style.opacity = seg.kind === 'intro' ? clamp((u - 1.5 * beat) / beat) : 1;
  $('seek').value = Math.round(t / duration * 1000);
  $('time').textContent = `${fmt(t)} / ${fmt(duration)}`;
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- música ---------------- */
// Melodia original, pentatônica, em Dó maior. Cada letra: a "letra cantada"
// (nota longa) e um pequeno motivo para a palavra.
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];   // C Am F G
const LETTER_NOTE = [72, 76, 69, 74, 72, 79, 77, 74, 76, 72, 69, 74, 79, 76, 74, 71, 72];   // 17 letras
const MOTIFS = [[0, 2, 4, 2], [4, 2, 0, -1], [0, 4, 7, 4], [2, 0, -3, 0]];

function syllables(w) { const m = w.toLowerCase().normalize('NFD').replace(/[̀-ͯ']/g, '').match(/[aeiou]+/g); return clamp(m ? m.length : 2, 2, 4); }

function scheduleMusic(ac, out, from, offsetTime) {
  // offsetTime: tempo do AudioContext que corresponde a t=0 do vídeo
  const at = t => offsetTime + t;
  const tone = (t, dur, midi, type, vol, opts = {}) => {
    if (t + dur < from) return;
    const s = Math.max(t, from);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = NOTE(midi);
    if (opts.vibrato) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.value = NOTE(midi) * 0.006; l.connect(lg).connect(o.frequency); l.start(at(s)); l.stop(at(t + dur + 0.3)); }
    const atk = opts.attack ?? 0.02, rel = opts.release ?? 0.12;
    g.gain.setValueAtTime(0, at(s));
    g.gain.linearRampToValueAtTime(vol, at(s) + atk);
    if (opts.decay) g.gain.exponentialRampToValueAtTime(Math.max(vol * 0.25, 0.0005), at(s) + atk + opts.decay);
    g.gain.setValueAtTime(opts.decay ? Math.max(vol * 0.25, 0.0005) : vol, at(t + dur));
    g.gain.linearRampToValueAtTime(0, at(t + dur) + rel);
    o.connect(g).connect(out); o.start(at(s)); o.stop(at(t + dur) + rel + 0.05);
  };
  const noiseBuf = (() => { const b = ac.createBuffer(1, ac.sampleRate * 0.08, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); return b; })();
  const shaker = (t, vol) => {
    if (t < from) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = vol;
    s.connect(f).connect(g).connect(out); s.start(at(t));
  };
  const lead = (t, dur, midi, vol = 0.16) => { tone(t, dur, midi, 'sine', vol, { vibrato: true, attack: 0.04 }); tone(t, dur, midi + 12, 'triangle', vol * 0.18, { attack: 0.04 }); };
  const bell = (t, midi, vol = 0.07) => { tone(t, 0.9, midi, 'sine', vol, { decay: 0.5, attack: 0.005, release: 0.3 }); tone(t, 0.6, midi + 24, 'sine', vol * 0.15, { decay: 0.2, attack: 0.005 }); };
  const pad = (t, dur, chord, vol = 0.03) => chord.forEach(n => tone(t, dur, n + 12, 'triangle', vol, { attack: 0.25, release: 0.4 }));
  const bass = (t, midi, vol = 0.14) => tone(t, beat * 0.9, midi - 12, 'sine', vol, { decay: 0.4, attack: 0.01 });

  for (const seg of timeline) {
    const B = beat;
    if (seg.kind === 'intro') {
      [[0, CHORDS[0]], [4, CHORDS[3]]].forEach(([b, ch]) => { pad(seg.start + b * B, 4 * B, ch); bass(seg.start + b * B, ch[0]); bass(seg.start + (b + 2) * B, ch[0]); });
      [72, 76, 79, 84, 79, 76, 74, 79].forEach((n, k) => bell(seg.start + k * B, n));
      for (let k = 4; k < 16; k++) shaker(seg.start + k * B / 2, k % 2 ? 0.05 : 0.025);
    } else if (seg.kind === 'letter') {
      const l = letters[seg.i], ch = CHORDS[seg.i % 4], hasVoice = voices.has(l.letra);
      const duck = hasVoice ? 0.55 : 1;
      pad(seg.start, seg.beats * B, ch, 0.03 * duck);
      for (let b = 0; b < seg.beats; b += 2) bass(seg.start + b * B, ch[0], 0.14 * duck);
      for (let k = 0; k < seg.beats * 2; k++) shaker(seg.start + k * B / 2, (k % 2 ? 0.05 : 0.02) * duck);
      if (!hasVoice) {
        const ln = LETTER_NOTE[seg.i % LETTER_NOTE.length];
        lead(seg.start, 1.8 * B, ln);                       // a letra, cantada
        l.palavras.forEach((p, w) => {
          const motif = MOTIFS[(seg.i + w) % 4], syl = syllables(p.palavra), w0 = 2 + w * WORD_BEATS;
          const scale = [0, 2, 4, 7, 9, 12, 14, 16];
          for (let k = 0; k < syl; k++) {                     // a palavra
            const step = motif[k % motif.length];
            const midi = ln + (step >= 0 ? scale[step] : -[0, 3, 5, 8][-step]);
            const last = k === syl - 1;
            lead(seg.start + (w0 + k * 0.5 + (syl < 4 ? 0.5 : 0)) * B, (last ? 1.2 : 0.42) * B, midi, 0.13);
          }
          bell(seg.start + w0 * B, ln + 12, 0.035);
        });
      }
    } else {
      const prog = [CHORDS[2], CHORDS[3], CHORDS[0]];
      prog.forEach((ch, k) => { pad(seg.start + k * 2 * B, k === 2 ? 6 * B : 2 * B, ch, 0.035); bass(seg.start + k * 2 * B, ch[0]); });
      [79, 76, 74, 72, 74, 76, 72].forEach((n, k) => bell(seg.start + k * 0.5 * B, n, 0.06));
      lead(seg.start + 4 * B, 4 * B, 72, 0.12);
    }
  }
}

/* ---------------- reprodução ---------------- */

function now() { return cancao ? cancao.currentTime : ctx.currentTime - t0; }

async function play() {
  if (pos >= duration - 0.05) pos = 0;
  playing = true; document.body.classList.add('playing'); $('play').textContent = '❚❚'; $('play').setAttribute('aria-label', 'Pausar');
  if (cancao) { cancao.currentTime = pos; cancao.playbackRate = 1; await cancao.play().catch(() => {}); }
  else {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume();
    session = ctx.createGain(); session.gain.value = 0.9; session.connect(ctx.destination);
    t0 = ctx.currentTime + 0.05 - pos;
    scheduleMusic(ctx, session, pos, t0);
  }
  voiceStarted.clear();
  tick();
}

function stopAudio() {
  if (session) { const s = session; s.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(() => s.disconnect(), 200); session = null; }
  if (cancao) cancao.pause();
  voices.forEach(a => a.pause());
}

// A tradução em português só aparece depois que o vídeo termina.
function mostraTraducao() {
  $('glossToggle').hidden = false;
  let box = document.getElementById('traducao');
  if (!box) {
    box = document.createElement('section');
    box.id = 'traducao'; box.className = 'teacher';
    box.innerHTML = '<h2>Palavras e tradução</h2><ul>' + letters.flatMap(l => l.palavras.map(p =>
      `<li><b lang="bor">${esc(p.palavra)}</b> — ${esc(p.pt)}</li>`)).join('') + '</ul>';
    const fotos = letters.flatMap(l => l.palavras).filter(p => p.credito);
    if (fotos.length) box.innerHTML += '<p class="note">Fotos (Fauna Boe Eno Moto): ' + fotos.map(p =>
      `${esc(p.pt)}: <a href="${esc(p.fonte)}" target="_blank" rel="noopener">${esc(p.credito)}</a>`).join(' · ') + '.</p>';
    document.querySelector('.player').after(box);
  }
}

function pause() {
  if (!playing) return;
  pos = clamp(now(), 0, duration);
  playing = false; document.body.classList.remove('playing'); $('play').textContent = '▶'; $('play').setAttribute('aria-label', 'Tocar');
  cancelAnimationFrame(raf); stopAudio(); render(pos);
}

function tick() {
  if (!playing) return;
  pos = now();
  if (pos >= duration) {
    if (loop) { stopAudio(); pos = 0; play(); return; }
    pos = duration; pause(); mostraTraducao(); return;
  }
  // voz gravada da letra atual
  const seg = segAt(pos);
  if (!cancao && seg.kind === 'letter') {
    const l = letters[seg.i], v = voices.get(l.letra);
    if (v && !voiceStarted.has(seg.i)) {
      voiceStarted.add(seg.i);
      const off = pos - seg.start;
      if (off < v.duration) { v.currentTime = off; v.play().catch(() => {}); }
    }
  }
  render(pos);
  raf = requestAnimationFrame(tick);
}

function seek(t) {
  const was = playing;
  if (was) pause();
  pos = clamp(t, 0, duration); render(pos);
  if (was) play();
}

const letterStart = i => timeline.find(s => s.kind === 'letter' && s.i === i).start;

function step(dir) {
  const t = playing ? now() : pos, seg = segAt(t);
  let i = seg.kind === 'letter' ? seg.i : seg.kind === 'intro' ? -1 : letters.length;
  if (dir < 0 && seg.kind === 'letter' && t - seg.start > beat) { seek(seg.start); return; }
  i = clamp(i + dir, 0, letters.length - 1);
  seek(letterStart(i));
}

/* ---------------- controles ---------------- */

function bind() {
  const toggle = () => playing ? pause() : play();
  $('play').onclick = toggle; $('bigPlay').onclick = toggle;
  $('stage').addEventListener('click', e => { if (e.target.closest('.track,.big-play')) return; toggle(); });
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
  $('seek').oninput = e => seek(e.target.value / 1000 * duration);
  $('loop').onclick = e => { loop = !loop; e.currentTarget.setAttribute('aria-pressed', loop); };
  $('glossToggle').onclick = e => { const on = $('stage').classList.toggle('show-gloss'); e.currentTarget.setAttribute('aria-pressed', on); };
  $('full').onclick = () => { const p = document.querySelector('.player'); document.fullscreenElement ? document.exitFullscreen() : p.requestFullscreen?.(); };
  $('speed').onchange = e => {
    const t = playing ? now() : pos, seg = segAt(t), frac = (t - seg.start) / (seg.end - seg.start), idx = timeline.indexOf(seg);
    const was = playing; if (was) pause();
    speed = Number(e.target.value); build();
    const ns = timeline[idx]; pos = ns.start + frac * (ns.end - ns.start); render(pos);
    if (was) play();
  };
  if (cancao) $('speed').disabled = true;
  $('track').addEventListener('click', e => { const li = e.target.closest('li'); if (li) seek(letterStart(+li.dataset.i)); });
  $('track').addEventListener('keydown', e => { const li = e.target.closest('li'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); seek(letterStart(+li.dataset.i)); } });
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,select,textarea')) return;
    if (e.key === ' ' && !e.target.closest('button,li')) { e.preventDefault(); toggle(); }
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
}

/* ---------------- geração do vídeo (uso interno) ---------------- */

async function renderWav() {
  const sr = 44100, ac = new OfflineAudioContext(2, Math.ceil(sr * (duration + 0.5)), sr);
  const g = ac.createGain(); g.gain.value = 0.9; g.connect(ac.destination);
  scheduleMusic(ac, g, 0, 0);
  const buf = await ac.startRendering();
  const n = buf.length, out = new DataView(new ArrayBuffer(44 + n * 4));
  const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true);
  w(36, 'data'); out.setUint32(40, n * 4, true);
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, clamp(L[i], -1, 1) * 32767, true); out.setInt16(46 + i * 4, clamp(R[i], -1, 1) * 32767, true); }
  let bin = ''; const bytes = new Uint8Array(out.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/* ---------------- início ---------------- */

(async () => {
  try {
    await load();
  } catch (e) {
    console.error(e);
    $('status').textContent = 'Não foi possível carregar alfabeto-dados.js. Verifique se o arquivo está na mesma pasta desta página.';
    return;
  }
  if (RENDER) document.body.classList.add('render');
  setupDom(); build(); bind(); render(0);
  window.__alfabeto = {
    get duration() { return duration; },
    async seek(t) { pos = t; render(t); const im = $('wordImage'); if (im.src && !im.complete) await im.decode().catch(() => {}); },
    renderWav
  };
})();
