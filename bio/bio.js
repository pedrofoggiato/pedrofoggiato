(function () {
  "use strict";

  var eggArt = [
    "        .-~~~-.",
    "      .'       '.",
    "     /  .-~~~-.  \\",
    "    |  /       \\  |",
    "    | |   ( )   | |",
    "    |  \\       /  |",
    "     \\  '-...-'  /",
    "      '.       .'",
    "        '-...-'"
  ].join("\n");
  var eggText = eggArt + "\n\nvocê não devia estar aqui.\nmas já que está: bem-vindo ao wired.\n— pdr";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // failsafe de 4s (index.html) só morre no ready: exceção no meio deixa
  // o timer disparar e liberar links/player em vez de inert pra sempre
  function bioReady() {
    window.__bioReady = true;
    if (window.__bioFailsafe) { window.clearTimeout(window.__bioFailsafe); window.__bioFailsafe = null; }
  }
  var bioVer = "";
  try { bioVer = window.getComputedStyle(document.documentElement).getPropertyValue("--bio-v").replace(/\s+/g, ""); } catch (e) {}
  // versão vem do ?v= do script; hardcoded quebraria no próximo bump
  var bioVerExpected = "";
  try {
    var cs = document.currentScript;
    var mVer = cs && cs.src ? cs.src.match(/[?&]v=(\d+)/) : null;
    if (mVer) bioVerExpected = mVer[1];
  } catch (e) {}
  var failOpen = !!window.__bioFailsafeFired || (bioVerExpected !== "" && bioVer !== bioVerExpected);
  if (failOpen) document.documentElement.classList.add("js-failsafe");
  var gyroSensorAlive = false;
  function mqChange(mq, fn) { if (!mq) return; if (mq.addEventListener) mq.addEventListener("change", fn); else if (mq.addListener) mq.addListener(fn); }
  function removeEl(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  // estado compartilhado declarado num lugar só, antes de quem lê
  var opened = failOpen;
  var syncAmvWithCard = null;
  var bioDragAmv = null;
  var bioCountOpen = null;
  var startY = null;
  var cStartY = null;
  var playPending = false;
  // diagnóstico em produção só com ?debug=1 explícito: sem ele, ?debug
  // solto, ?buffering=1 e ?gyro=1 não fazem nada. wired() fica.
  var dbgOn = /[?&]debug=1(?:&|$)/.test(location.search);
  // ?debug=1&buffering=1: trava o player em loading pra avaliar o visual
  var forceBuffering = dbgOn && /[?&]buffering=1(?:&|#|$)/.test(location.search + location.hash);
  var typoWords = ["NO RACE", "NO NATION", "WEIRD", "NAVI", "PROTOCOL 7"];
  var typoIdx = 0;
  var typoRevealed = false;

  // loader sai quando dom/fontes/imagens estão prontos; o timer é só seguro
  var loaderEl = document.getElementById("loader");
  var loaderT0 = performance.now();
  var loaderGone = false;
  var dragLockUntil = 0;
  var lDom = document.readyState !== "loading";
  var lFonts = !(document.fonts && document.fonts.ready);
  var lFlux = false;
  var lAvatar = false;
  var audioWarm = false;
  // download passa por aqui; não recarregar com play na fila nem tocando
  function ensureLoaded(force) {
    if (forceBuffering) return;
    var a = document.getElementById("track");
    if (!a) return;
    if (a.networkState === 3) audioWarm = false;
    else if (a.readyState > 0) { audioWarm = true; return; }
    if (audioWarm && !force) return;
    try { if (a.preload === "none") a.preload = "metadata"; } catch (e) {}
    if (playPending) return;
    if (!a.paused) return;
    // networkState 3 = download morto: retenta em vez de travar pra sempre
    audioWarm = true;
    try { a.load(); } catch (e) {}
  }
  function hideLoader() {
    if (loaderGone || !loaderEl) return;
    loaderGone = true;
    // só o fade do loader; arrasto não fica refém de download nenhum
    dragLockUntil = performance.now() + 250;
    var waitMs = reduceMotion ? 0 : Math.max(0, 400 - (performance.now() - loaderT0));
    function applyDone() {
      // arrasto em andamento termina antes de revelar
      if (startY !== null || cStartY !== null) { window.setTimeout(applyDone, 100); return; }
      loaderEl.classList.add("done");
      window.setTimeout(function () { removeEl(loaderEl); }, 650);
    }
    window.setTimeout(applyDone, waitMs);
  }
  function loaderCheck() { if (lDom && lFonts && lFlux && lAvatar) hideLoader(); }
  function loaderFluxDone() {
    if (lFlux) return;
    lFlux = true;
    loaderCheck();
  }
  if (loaderEl) {
    if (reduceMotion) loaderEl.classList.add("static");
    if (!lDom) document.addEventListener("DOMContentLoaded", function () { lDom = true; loaderCheck(); });
    function setFonts() { if (lFonts) return; lFonts = true; loaderCheck(); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(setFonts, setFonts);
    window.setTimeout(setFonts, 1500);
    function setAvatar() { if (lAvatar) return; lAvatar = true; loaderCheck(); }
    var avImgL = document.querySelector(".avatar");
    if (avImgL && avImgL.decode) {
      try {
        avImgL.decode().then(setAvatar, setAvatar);
      } catch (e) {
        setAvatar();
      }
      window.setTimeout(setAvatar, 1500);
    } else {
      setAvatar();
    }
    // lain fora do gate: entra com fade quando decodificar, sem segurar a entrada
    var lainImgL = document.querySelector(".lain-1");
    if (lainImgL && lainImgL.decode) {
      lainImgL.classList.add("lain-pending");
      var showLain = function () {
        // decodificou atrás do loader: aparece sem fade, igual ao aprovado
        if (performance.now() - loaderT0 < 350) {
          lainImgL.style.transition = "none";
          lainImgL.classList.remove("lain-pending");
          void lainImgL.offsetWidth;
          lainImgL.style.transition = "";
        } else {
          lainImgL.classList.remove("lain-pending");
        }
      };
      try { lainImgL.decode().then(showLain, showLain); } catch (e) { showLain(); }
      window.setTimeout(showLain, 1200); // decode pendurado não some com ela
    }
    if (!document.getElementById("fluxVideo")) loaderFluxDone();
    if (!window.WebGLRenderingContext) loaderFluxDone();
    // áudio não segura o loader; baixa no idle ou no primeiro gesto
    var a0 = document.getElementById("track");
    if (a0) {
      // sem suporte a opus, tira a source antes de baixar qualquer coisa
      var preOpus = a0.querySelector('source[src$=".opus"]');
      if (preOpus && a0.canPlayType('audio/ogg; codecs="opus"') === "") {
        removeEl(preOpus);
      }
    }
    window.setTimeout(hideLoader, 1200);
    loaderCheck();
  }

  // console: cd + convite. estatico, uma vez so, sem clear apagando erro dos outros
  try {
    console.log("%c" + eggText + "\n\ndigita wired() ai.", "color:#6d87ff;font-family:monospace;font-size:11px;line-height:1.3");
  } catch (e) {}

  // wired(): terminalzinho do wired. um global, resto preso aqui dentro
  if (typeof window.wired !== "function") {
    var wiredCalls = 0;
    var wiredLines = [
      "let's all love lain.",
      "no matter where you go, everyone's connected.",
      "close the world. open the next.",
      "if you can hear this, the navi is already on.",
      "the border between the real world and the wired is thin here.",
      "you are not alone. you never were."
    ];
    var wiredBag = [];
    window.wired = function (topic) {
      var key = String(topic == null ? "" : topic).toLowerCase().trim();
      var dim = "color:#64748b;font-family:monospace;font-size:11px";
      var body = "color:#cbd5e1;font-family:monospace;font-size:12px";
      console.log("%cpresent day. present time. " + new Date().toLocaleTimeString("pt-BR"), dim);
      if (key === "help") {
        console.log("%cwired() conecta de novo\nwired('lain')\nwired('navi')\nwired('7')\nwired('exit')", body);
        return "end of transmission.";
      }
      if (key === "lain") { console.log("%clain is lain. wherever you are, she is already there.", body); return "end of transmission."; }
      if (key === "navi") { console.log("%cnavi: online. signal: strong. user: you. observer: also you.", body); return "end of transmission."; }
      if (key === "7") { console.log("%cprotocol 7. you were not supposed to reach it from a bio page.", body); return "end of transmission."; }
      if (key === "exit") { wiredCalls = 0; console.log("%cdisconnected. but the wired remembers you.", body); return "connection closed."; }
      if (key) { console.log("%cunknown node: " + key + ". try wired('help')", body); return "no route to host."; }
      wiredCalls++;
      if (!wiredBag.length) wiredBag = wiredLines.slice().sort(function () { return Math.random() - 0.5; });
      var msg = wiredCalls % 7 === 0
        ? "connection #" + wiredCalls + ". protocol 7 handshake accepted."
        : "connection #" + wiredCalls + ".\n" + wiredBag.pop();
      console.log("%c" + msg, body);
      var cascadeStep = 0;
      var cascadeTimer = window.setInterval(function () {
        if (!wiredBag.length) wiredBag = wiredLines.slice().sort(function () { return Math.random() - 0.5; });
        console.log("%cconnection #" + (wiredCalls + cascadeStep) + ". " + wiredBag.pop(), "color:hsl(" + ((cascadeStep * 8) % 360) + ",90%,68%);font-family:monospace;font-size:11px");
        cascadeStep++;
        if (cascadeStep >= 48) window.clearInterval(cascadeTimer);
      }, 40);
      if (wiredCalls === 1) console.log("%cwired('help') mostra o resto", dim);
      return "end of transmission.";
    };
  }

  var copyYear = document.getElementById("copyYear");
  if (copyYear) copyYear.textContent = String(new Date().getFullYear());

  // contador de aberturas do segundo card: endpoint público (Abacus), olho + número
  var countEl = document.getElementById("openCount");
  var countWrap = document.getElementById("openCountWrap");
  var opensShown = 0;
  try { opensShown = parseInt(localStorage.getItem("pdr-opens") || "0", 10) || 0; } catch (e) {}
  function renderOpens(n) {
    opensShown = n;
    if (countEl) countEl.textContent = n.toLocaleString("pt-BR");
    if (countWrap) countWrap.hidden = false;
    try { localStorage.setItem("pdr-opens", String(n)); } catch (e) {}
  }
  if (countEl && opensShown) renderOpens(opensShown);
  if (window.fetch) {
    window.fetch("https://abacus.jasoncameron.dev/get/pedrofoggiato/bio-opens")
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && typeof d.value === "number") renderOpens(d.value); })
      .catch(function () {});
  }
  var countedOnceMem = false;
  try { countedOnceMem = localStorage.getItem("pdr-open-counted") === "1"; } catch (e) {}
  bioCountOpen = function () {
    if (countedOnceMem) {
      if (window.fetch) {
        window.fetch("https://abacus.jasoncameron.dev/get/pedrofoggiato/bio-opens")
          .then(function (r) { return r.json(); })
          .then(function (d) { if (d && typeof d.value === "number") renderOpens(d.value); })
          .catch(function () {});
      }
      return;
    }
    countedOnceMem = true;
    try { localStorage.setItem("pdr-open-counted", "1"); } catch (e) {}
    if (!window.fetch) { renderOpens(opensShown + 1); return; }
    window.fetch("https://abacus.jasoncameron.dev/hit/pedrofoggiato/bio-opens")
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && typeof d.value === "number") renderOpens(d.value); else renderOpens(opensShown + 1); })
      .catch(function () { renderOpens(opensShown + 1); });
  };

  var audio = document.getElementById("track");
  var playBtn = document.getElementById("playBtn");
  var iconPlay = document.getElementById("iconPlay");
  var iconPause = document.getElementById("iconPause");
  var seek = document.getElementById("seek");
  var tCurrent = document.getElementById("tCurrent");
  var tDuration = document.getElementById("tDuration");
  var errorBox = document.getElementById("playerError");
  var playerEl = document.querySelector(".player");

  // ?debug=1 mostra o log na tela (pra testar no aparelho dos outros);
  // dbgOn é definido lá em cima, junto do gate de diagnóstico
  var dbgLines = [];
  function dbg(msg) {
    if (!dbgOn) return;
    dbgLines.push("t+" + Math.round(performance.now()) + " " + msg);
    var el = document.getElementById("dbglog");
    if (el) {
      el.hidden = false;
      el.textContent = dbgLines.slice(-16).join("\n");
    }
  }

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  // wantPlay = intenção, playerState = fato. "playing" só no evento playing.
  var playerState = "idle"; // idle | loading | ready | playing | paused | error
  var bufferNoteTimer = null;
  var bufferNote = document.getElementById("bufferNote");
  function renderPlayer() {
    var playing = playerState === "playing";
    var loading = playerState === "loading";
    document.body.classList.toggle("playing", playing);
    document.body.classList.toggle("player-loading", loading);
    if (playerEl) {
      playerEl.classList.toggle("is-loading", loading);
      playerEl.setAttribute("aria-busy", loading ? "true" : "false");
    }
    if (iconPlay) iconPlay.hidden = playing || loading;
    if (iconPause) iconPause.hidden = !playing;
    if (playBtn) {
      playBtn.removeAttribute("aria-pressed");
      playBtn.setAttribute("aria-label", playing
        ? "Pausar trecho de is it really you"
        : loading ? "Cancelar carregamento do trecho" : "Tocar trecho de is it really you");
    }
    if (forceBuffering) { if (seek) seek.disabled = true; var vr0 = document.getElementById("volRange"); if (vr0) vr0.disabled = true; }
    if (bufferNoteTimer) { window.clearTimeout(bufferNoteTimer); bufferNoteTimer = null; }
    if (bufferNote) {
      bufferNote.hidden = true;
      if (loading && forceBuffering) {
        bufferNote.hidden = false;
      } else if (loading) {
        bufferNoteTimer = window.setTimeout(function () {
          if (playerState === "loading") bufferNote.hidden = false;
        }, 1500);
      }
    }
    if (loading) { if (tCurrent) tCurrent.textContent = "···"; }
    else if (audio) paintProgress();
  }
  function setPlayerState(next, why) {
    if (forceBuffering) next = "loading";
    if (playerState === next) { renderPlayer(); return; }
    playerState = next;
    dbg("state=" + next + (why ? " (" + why + ")" : ""));
    renderPlayer();
  }
  function setLoading(on) {
    if (on) setPlayerState("loading", "setLoading");
    else if (playerState === "loading") setPlayerState("ready", "setLoading off");
  }
  if (forceBuffering) {
    if (audio) { try { audio.preload = "none"; audio.pause(); } catch (e) {} }
    setPlayerState("loading", "forced-buffering");
  }

  var scrubbing = false;
  var pendingSeek = null;
  function paintProgress() {
    if (!audio || !seek || !tCurrent) return;
    var dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : 37.3;
    var cur = scrubbing ? Number(seek.value) : audio.currentTime;
    var pct = dur > 0 ? (cur / dur) * 100 : 0;
    seek.style.setProperty("--fill", pct + "%");
    if (!scrubbing && document.activeElement !== seek) seek.value = audio.currentTime;
    tCurrent.textContent = fmt(cur);
    seek.setAttribute("aria-valuetext", fmt(cur) + " de " + fmt(dur));
  }

  var volRange = document.getElementById("volRange");
  var volumeRow = document.getElementById("volumeRow");
  var volBtn = document.getElementById("volBtn");
  var userVolume = 0.85;
  var fadeRaf = null;
  if (audio) audio.volume = userVolume;

  var fadeGen = 0;
  var fadeTarget = null;
  var fadeOnDone = null;
  var fadeIsOut = false;
  function cancelFade(restoreOut) {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    fadeRaf = null;
    fadeGen++;
    var wasOut = fadeIsOut;
    fadeIsOut = false;
    fadeOnDone = null;
    fadeTarget = null;
    if (audio && userVolume > 0 && audio.volume < 0.01 && !wasOut) audio.volume = userVolume;
    if (restoreOut && wasOut && audio) audio.volume = userVolume;
    return wasOut;
  }
  function finishFadeNow() {
    if (!audio || fadeTarget === null) return;
    // escondido: fade-in congela, fade-out termina e pausa
    if (!fadeIsOut) { cancelFade(false); if (audio) audio.volume = userVolume; return; }
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    fadeRaf = null;
    fadeGen++;
    audio.volume = fadeTarget;
    var cb = fadeOnDone;
    var wasOut = fadeIsOut;
    fadeOnDone = null;
    fadeIsOut = false;
    fadeTarget = null;
    if (wasOut && cb) cb();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      finishFadeNow();
      if (audio && !audio.paused) {
        bgWasPlaying = true;
        try { audio.pause(); } catch (e) {}
        setPlayerState("paused", "hidden");
      }
    } else if (bgWasPlaying) {
      bgWasPlaying = false;
      if (opened && wantPlay && audio && audio.paused) {
        armWantPlay();
        attemptPlay(false, false);
      }
    }
    // trocar de app/aba no meio do arraste: pointerup/cancel nem sempre
    // chega, e estado órfão mata drag, tease e gyro. nenhum gesto
    // legítimo atravessa uma troca de visibilidade.
    if (window.__bioCancelDrags) window.__bioCancelDrags();
  });
  function startFade(target, durMs, onDone, isOut) {
    if (!audio) return;
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    var gen = ++fadeGen;
    var from = audio.volume;
    var t0 = performance.now();
    fadeTarget = target;
    fadeOnDone = onDone || null;
    fadeIsOut = !!isOut;
    if (document.hidden) {
      // rAF não roda escondido: aplica o alvo na hora em vez de congelar no 0
      audio.volume = target;
      fadeTarget = null;
      fadeOnDone = null;
      fadeIsOut = false;
      if (isOut && onDone) onDone();
      return;
    }
    function step(now) {
      if (gen !== fadeGen) return;
      var p = Math.min(1, (now - t0) / durMs);
      audio.volume = from + (target - from) * p;
      if (p < 1) fadeRaf = requestAnimationFrame(step);
      else {
        fadeRaf = null;
        fadeIsOut = false;
        var cb = fadeOnDone;
        fadeOnDone = null;
        fadeTarget = null;
        if (cb) cb();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }
  function fadeIn() {
    if (!audio) return;
    // nunca parte do 0: se o fade morrer no meio, ainda sai som
    if (audio.volume < userVolume * 0.35) audio.volume = userVolume * 0.35;
    startFade(userVolume, 900, null, false);
  }
  function fadeOutThenPause() {
    wantPlay = false;
    intentionalPause = true;
    if (playerEl) playerEl.classList.remove("tap-hint");
    if (!audio || audio.paused) { invalidatePlay(); setPlayerState("paused", "fade-out"); return; }
    setPlayerState("paused", "fade-out");
    startFade(0, 750, function () { audio.pause(); }, true);
  }
  var wantPlay = false;
  var bgWasPlaying = false;
  var intentionalPause = false;
  var wantPlayUntil = 0;
  var playGen = 0;
  var playTimeout = null;
  var audioUnlocked = false;
  var codecFallbackTried = false;
  var opusSrcEl = null;

  function armWantPlay() {
    wantPlay = true;
    wantPlayUntil = performance.now() + 60000;
  }
  function invalidatePlay() {
    playGen++;
    playPending = false;
    if (playTimeout) { window.clearTimeout(playTimeout); playTimeout = null; }
  }

  function fallbackFromOpus(reason) {
    if (codecFallbackTried || !audio) return false;
    var srcEl = opusSrcEl || audio.querySelector('source[src$=".opus"]');
    var cur = audio.currentSrc || "";
    codecFallbackTried = true;
    dbg("fallback opus->aac/mp3 (" + reason + ") cur=" + cur.split("/").pop());
    invalidatePlay();
    cancelFade(false);
    if (srcEl) removeEl(srcEl);
    if (opusSrcEl === srcEl) opusSrcEl = null;
    // se o navegador já saiu do opus sozinho, não recarregar por cima
    if (cur.indexOf(".opus") > -1) {
      try { audio.load(); } catch (e) {}
    }
    return true;
  }

  if (audio) {
    // gate de codec já rodou no loader (antes de qualquer download); aqui só o fallback
    opusSrcEl = audio.querySelector('source[src$=".opus"]');
    if (opusSrcEl) {
      opusSrcEl.addEventListener("error", function () { fallbackFromOpus("source error"); });
    }
    function warmAudio() { ensureLoaded(false); }
    document.addEventListener("pointerdown", warmAudio);
    document.addEventListener("touchstart", warmAudio, { passive: true });
    window.addEventListener("load", function () {
      var conn = navigator.connection || {};
      var slow = conn.saveData || /2g/.test(conn.effectiveType || "");
      if (slow) return; // rede econômica: só baixa no primeiro gesto
      if (window.requestIdleCallback) window.requestIdleCallback(warmAudio, { timeout: 2500 });
      else window.setTimeout(warmAudio, 800);
    });

    if (dbgOn) {
      dbg("ctx ua=" + navigator.userAgent.slice(0, 90));
      dbg("canplay opus=" + audio.canPlayType('audio/ogg; codecs="opus"') + " aac=" + audio.canPlayType('audio/mp4; codecs="mp4a.40.2"') + " mp3=" + audio.canPlayType("audio/mpeg"));
    }
  }

  function handlePlayError(gen, err, fromButton) {
    if (gen !== playGen) return;
    playPending = false;
    clearWatchdog();
    if (!audio || !audio.paused) { audioUnlocked = true; return; }
    var name = err && err.name ? err.name : "unknown";
    dbg("play rejected " + name + " rs=" + audio.readyState);
    if (name === "NotAllowedError") {
      // navegador barrou o autoplay: pede o toque em vez de mostrar erro
      setPlayerState("paused", "not-allowed");
      if (opened && playerEl) playerEl.classList.add("tap-hint");
    } else if (name === "AbortError") {
      setPlayerState(wantPlay && opened ? "loading" : "paused", "abort");
    } else {
      setPlayerState("error", name);
      if (opened && errorBox) errorBox.hidden = false;
    }
  }

  var watchdogTimer = null;
  var watchdogBufferedEnd = 0;
  var watchdogRearms = 0;
  var lastProgressTime = -1;
  function bufferedEnd() {
    try {
      if (audio && audio.buffered && audio.buffered.length) return audio.buffered.end(audio.buffered.length - 1);
    } catch (e) {}
    return 0;
  }
  function clearWatchdog() { if (watchdogTimer) { window.clearTimeout(watchdogTimer); watchdogTimer = null; } if (playTimeout) { window.clearTimeout(playTimeout); playTimeout = null; } }
  function armWatchdog(gen, rearmed) {
    clearWatchdog();
    if (!rearmed) watchdogRearms = 0;
    if (audio) lastProgressTime = audio.currentTime;
    watchdogBufferedEnd = bufferedEnd();
    watchdogTimer = window.setTimeout(function () {
      watchdogTimer = null;
      if (gen !== undefined && gen !== playGen) return;
      if (opened && wantPlay && playerState === "loading" && audio && audio.readyState < 3) {
        // rede lenta baixando não é erro: buffer cresceu, espera mais um ciclo
        if (watchdogRearms < 4 && bufferedEnd() > watchdogBufferedEnd + 0.1) {
          watchdogRearms++;
          armWatchdog(gen, true);
          return;
        }
        playPending = false;
        setPlayerState("error", "watchdog-progresso");
        if (errorBox) { errorBox.hidden = false; if (window.__bioPlaceHandle) window.__bioPlaceHandle(); }
      }
    }, 8000);
    playTimeout = watchdogTimer;
  }
  function noteProgress() {
    if (!audio) return;
    if (audio.currentTime !== lastProgressTime) {
      lastProgressTime = audio.currentTime;
      if (playerState === "loading" && audio.readyState >= 3 && wantPlay && opened) setPlayerState("playing", "progresso");
      clearWatchdog();
    }
  }
  function recoverAndPlay(fromButton, isGesture) {
    if (forceBuffering) { setPlayerState("loading", "forced-buffering"); return; }
    if (!audio) return;
    if (audio.error || audio.networkState === 3 || playerState === "error") {
      audioWarm = false;
      try { if (audio.preload === "none") audio.preload = "metadata"; audio.load(); } catch (e) {}
    }
    attemptPlay(fromButton, isGesture);
  }
  function attemptPlay(fromButton, isGesture) {
    if (forceBuffering) { setPlayerState("loading", "forced-buffering"); return; }
    if (!audio) return;
    var gestureNow = !!isGesture || (navigator.userActivation && navigator.userActivation.isActive);
    dbg("play attempt paused=" + audio.paused + " rs=" + audio.readyState + " net=" + audio.networkState + " gest=" + gestureNow);
    if (!audio.paused) {
      // já tocando (ex.: reabrindo durante o fade-out): retoma o volume sem reiniciar
      armWantPlay();
      if (fadeIsOut) {
        cancelFade(false);
        startFade(userVolume, 600, null, false);
      }
      if (playerEl) playerEl.classList.remove("tap-hint");
      return;
    }
    if (playPending) return;
    armWantPlay();
    if (!gestureNow && !audioUnlocked) {
      // sem gesto o play() só rejeita; melhor pedir o toque
      setLoading(false);
      if (opened && playerEl) playerEl.classList.add("tap-hint");
      dbg("play blocked: no gesture");
      return;
    }
    if (errorBox) errorBox.hidden = true;
    if (playerEl) playerEl.classList.remove("tap-hint");
    intentionalPause = false;
    if (userVolume > 0) audio.volume = userVolume;
    setPlayerState("loading", "attempt");
    playPending = true;
    var gen = ++playGen;
    armWatchdog(gen);
    var pr = null;
    try { pr = audio.play(); } catch (err) {
      handlePlayError(gen, err, fromButton);
      return;
    }
    if (gestureNow) audioUnlocked = true;
    if (!pr || typeof pr.then !== "function") {
      // Safari/WebView antiga: sem promise; timeout acima e eventos decidem
      playPending = false;
      return;
    }
    pr.then(function () {
      if (gen !== playGen) return;
      playPending = false;
      // promise resolvida não é som: quem decide é playing/waiting
      if (playerEl) playerEl.classList.remove("tap-hint");
    }, function (err) {
      handlePlayError(gen, err, fromButton);
    });
  }

  try {
  if (audio && playBtn) {
    playBtn.addEventListener("click", function () {
      if (forceBuffering) { setPlayerState("loading", "forced-buffering"); return; }
      if (playerState === "loading" || (audio.paused && playPending)) {
        // tocar durante o carregamento cancela a tentativa em vez de ignorar
        invalidatePlay();
        wantPlay = false;
        intentionalPause = true;
        setPlayerState("paused", "cancel-loading");
        try { audio.pause(); } catch (e) {}
        return;
      }
      if (fadeIsOut && !audio.paused) {
        armWantPlay(); intentionalPause = false;
        cancelFade(false); startFade(userVolume, 600, null, false);
        setPlayerState("playing", "retoma-fade-out");
      } else if (audio.paused) {
        recoverAndPlay(true, true);
      } else {
        fadeOutThenPause();
      }
    });

    audio.addEventListener("playing", function () {
      if ((!opened || !wantPlay) && !fadeIsOut) {
        intentionalPause = true; setPlayerState("paused", "playing-sem-intencao");
        try { audio.pause(); } catch (e) {}
        return;
      }
      audioUnlocked = true;
      playPending = false;
      clearWatchdog();
      if (errorBox) errorBox.hidden = true;
      if (playerEl) playerEl.classList.remove("tap-hint");
      setPlayerState("playing", "playing-event");
      if (userVolume > 0 && audio.volume < userVolume * 0.9 && !fadeRaf) fadeIn();
      dbg("playing vol=" + audio.volume.toFixed(2));
    });
    audio.addEventListener("waiting", function () {
      if (wantPlay && opened) { setPlayerState("loading", "waiting"); armWatchdog(playGen); }
    });
    audio.addEventListener("stalled", function () {
      if (wantPlay && opened && audio.readyState < 3) { setPlayerState("loading", "stalled"); armWatchdog(playGen); }
    });
    audio.addEventListener("seeking", function () {
      if (wantPlay && opened && !audio.paused) setPlayerState("loading", "seeking");
    });
    audio.addEventListener("seeked", function () {
      if (wantPlay && opened && !audio.paused && audio.readyState >= 3) setPlayerState("playing", "seeked");
      else if (playerState === "loading" && audio.paused) setPlayerState("paused", "seeked");
    });
    audio.addEventListener("ended", function () { wantPlay = false; clearWatchdog(); setPlayerState("paused", "ended"); });
    audio.addEventListener("emptied", function () {
      if (playPending || (wantPlay && opened)) setPlayerState("loading", "emptied");
      else if (playerState !== "error") setPlayerState("idle", "emptied");
    });
    audio.addEventListener("play", function () {
      dbg("play ev");
      // ligou sem intenção (fechado/pause): desliga, mas deixa baixar
      if (!opened || !wantPlay) {
        invalidatePlay();
        cancelFade(false);
        intentionalPause = true;
        if (audio) { audio.pause(); audio.volume = userVolume; }
        return;
      }
      // play é pedido, não som: UI fica em loading até o evento playing
      audioUnlocked = true;
      if (playerState !== "playing") setPlayerState("loading", "play-event");
      try { localStorage.setItem("pf_audio_playing", String(Date.now())); } catch (e) {}
    });
    // tocou na outra aba? pausa aqui pra não duplicar a faixa
    window.addEventListener("storage", function (e) {
      if (e.key === "pf_audio_playing" && !audio.paused) {
        wantPlay = false;
        intentionalPause = true;
        cancelFade(false);
        audio.pause();
        audio.volume = userVolume;
      }
    });
    audio.addEventListener("pause", function () {
      cancelFade(false);
      invalidatePlay();
      if (audio) audio.volume = userVolume;
      if (intentionalPause || !opened) {
        wantPlay = false;
        intentionalPause = false;
        setPlayerState("paused", "pause");
      } else if (wantPlay) {
        // pausa do sistema: mantém a intenção e pede o toque
        setPlayerState("paused", "system-pause");
        if (playerEl) playerEl.classList.add("tap-hint");
      } else {
        setPlayerState("paused", "pause");
      }
      dbg("pause ev");
    });
    audio.addEventListener("loadedmetadata", function () {
      if (seek) seek.max = (audio.duration && isFinite(audio.duration)) ? audio.duration : 37.3;
      if (tDuration) tDuration.textContent = fmt((audio.duration && isFinite(audio.duration)) ? audio.duration : 37.3);
      if (pendingSeek !== null) { try { audio.currentTime = pendingSeek; } catch (e) {} pendingSeek = null; }
      paintProgress();
    });
    // baixou depois do arraste? toca sem precisar arrastar de novo
    audio.addEventListener("canplay", function () {
      dbg("canplay");
      if (playerState === "loading" && audio.paused && !wantPlay) setPlayerState("ready", "canplay");
      if (wantPlay && performance.now() < wantPlayUntil && opened && audio.paused) attemptPlay(false, false);
    });
    // erro na última <source> não chega ao <audio>: escuta todas
    var allSources = audio.querySelectorAll("source");
    if (allSources.length) {
      allSources[allSources.length - 1].addEventListener("error", function () {
        if (audio.networkState === 3) {
          audioWarm = false;
          setPlayerState("error", "last-source");
          if (opened && errorBox) { errorBox.hidden = false; if (window.__bioPlaceHandle) window.__bioPlaceHandle(); }
        }
      });
    }
    var retryBtn = document.getElementById("retryBtn");
    if (retryBtn) retryBtn.addEventListener("click", function () {
      if (errorBox) errorBox.hidden = true;
      armWantPlay();
      recoverAndPlay(true, true);
    });
    audio.addEventListener("timeupdate", function () { noteProgress(); paintProgress(); });
    audio.addEventListener("error", function () {
      dbg("audio error code=" + (audio.error && audio.error.code) + " src=" + (audio.currentSrc || "").split("/").pop());
      // erro no elemento com opus de origem: mesma troca de fonte do erro de <source>
      if (audio.currentSrc && audio.currentSrc.indexOf(".opus") > -1 && fallbackFromOpus("element error")) return;
      invalidatePlay();
      audioWarm = false;
      setPlayerState("error", "audio-error");
      if (opened && errorBox) { errorBox.hidden = false; if (window.__bioPlaceHandle) window.__bioPlaceHandle(); }
    });

    var seekLastSet = 0;
    var seekPendingTimer = null;
    function applySeek() {
      seekLastSet = performance.now();
      seekPendingTimer = null;
      if (!seek) return;
      if (audio && audio.duration > 0 && isFinite(audio.duration)) { try { audio.currentTime = Number(seek.value); } catch (e) {} }
      else pendingSeek = Number(seek.value);
      paintProgress();
    }
    if (seek) seek.addEventListener("pointerdown", function () { scrubbing = true; });
    if (seek) seek.addEventListener("pointerup", function () { scrubbing = false; });
    if (seek) seek.addEventListener("pointercancel", function () { scrubbing = false; });
    if (seek) seek.addEventListener("input", function () {
      scrubbing = true; paintProgress();
      if (performance.now() - seekLastSet > 150) {
        applySeek();
      } else {
        if (seekPendingTimer) window.clearTimeout(seekPendingTimer);
        seekPendingTimer = window.setTimeout(applySeek, 150);
      }
    });
    if (seek) seek.addEventListener("change", function () {
      scrubbing = false;
      if (seekPendingTimer) { window.clearTimeout(seekPendingTimer); seekPendingTimer = null; }
      applySeek();
    });

    paintProgress();

    function paintVol() {
      if (!volRange) return;
      var v = Number(volRange.value);
      volRange.style.setProperty("--fill", v + "%");
      volRange.setAttribute("aria-valuetext", v + "%");
      if (volumeRow) volumeRow.classList.toggle("muted", v === 0);
    }
    if (volRange) {
      paintVol();
      volRange.addEventListener("input", function () {
        userVolume = Number(volRange.value) / 100;
        var wasOut = cancelFade(false);
        if (userVolume > 0 && wasOut) armWantPlay();
        if (audio) audio.volume = userVolume;
        paintVol();
        if (window.__bioRenewVol) window.__bioRenewVol();
      });
    }

    // volume começa recolhido, só o ícone
    var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIOS && volumeRow) volumeRow.classList.add("ios-volume");
    var volCollapseTimer = null;
    function renewVolTimer() {
      if (volCollapseTimer) { window.clearTimeout(volCollapseTimer); volCollapseTimer = null; }
      if (!volumeRow || !volumeRow.classList.contains("vol-open")) return;
      volCollapseTimer = window.setTimeout(function () {
        if (volumeRow.contains(document.activeElement)) { renewVolTimer(); return; }
        setVolOpen(false);
      }, 2500);
    }
    window.__bioRenewVol = renewVolTimer;
    function setVolOpen(on) {
      if (!volumeRow) return;
      volumeRow.classList.toggle("vol-open", on);
      if (volBtn && !isIOS) {
        volBtn.setAttribute("aria-expanded", on ? "true" : "false");
        volBtn.setAttribute("aria-label", on ? "Ocultar controle de volume" : "Mostrar controle de volume");
      }
      renewVolTimer();
    }
    if (volumeRow) {
      volumeRow.addEventListener("focusin", renewVolTimer);
      volumeRow.addEventListener("pointerdown", renewVolTimer);
    }
    if (isIOS && volBtn) { volBtn.setAttribute("aria-label", "Mutar a música"); volBtn.setAttribute("aria-pressed", "false"); volBtn.removeAttribute("aria-expanded"); }
    if (volBtn) {
      volBtn.addEventListener("click", function () {
        if (isIOS) {
          audio.muted = !audio.muted;
          volumeRow.classList.toggle("muted", audio.muted);
          volBtn.setAttribute("aria-label", audio.muted ? "Desmutar a música" : "Mutar a música");
          volBtn.setAttribute("aria-pressed", audio.muted ? "true" : "false");
          return;
        }
        setVolOpen(!volumeRow.classList.contains("vol-open"));
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && volumeRow && volumeRow.classList.contains("vol-open")) {
        window.__bioEscVolAt = performance.now();
        setVolOpen(false);
      }
    });
    // watchdog: tocando com volume preso em 0 e slider alto = restaura
    window.setInterval(function () {
      if (playerState === "playing" && userVolume > 0.05 && audio.volume < 0.01 && !fadeRaf && !audio.muted) {
        audio.volume = userVolume;
        dbg("volume watchdog restore");
      }
    }, 700);
    document.addEventListener("pointerdown", function (e) {
      if (!volumeRow || !volumeRow.classList.contains("vol-open")) return;
      if (e.target && volumeRow.contains && volumeRow.contains(e.target)) return;
      setVolOpen(false);
    });
  }

  } catch (e) {}
  var underCard = document.getElementById("underCard");
  var sheet = document.getElementById("enterSheet");
  var enterBtn = document.getElementById("enterBtn");
  var stackEl = document.querySelector(".stack");
  var lainStage = document.getElementById("lainStage");
  var lainShiftPx = 0;
  var tiltCurX = 0;
  var tiltCurY = 0;
  var landscapeMQ = window.matchMedia("(orientation: landscape) and (max-height: 500px) and ((pointer: coarse) or (hover: none))");
  function paintLain() {
    if (!lainStage) return;
    lainStage.style.transform =
      "translate3d(var(--lain-x, 0px), " + lainShiftPx.toFixed(1) + "px, 0) rotateX(" + (-tiltCurX).toFixed(2) + "deg) rotateY(" + (-tiltCurY).toFixed(2) + "deg)";
  }
  function setLainShift(px) {
    // no landscape ela anda em X (syncLandscapeAux); nada de descer ao abrir
    lainShiftPx = landscapeMQ.matches ? 0 : px;
    paintLain();
  }

  var lainHome = lainStage ? lainStage.parentNode : null;
  function placeLainStage() {
    if (!lainStage || !lainHome) return;
    lainStage.style.removeProperty("--lain-x");
    // girar pro landscape aberto não pode herdar o deslocamento do portrait
    if (landscapeMQ.matches) lainShiftPx = 0;
    if (landscapeMQ.matches || window.matchMedia("(max-width: 640px)").matches) {
      // mobile/landscape: filha do body, fora da stack que se move
      if (lainStage.parentNode !== document.body) {
        document.body.insertBefore(lainStage, document.querySelector("main.stage"));
      }
    } else if (lainStage.parentNode !== lainHome) {
      lainHome.insertBefore(lainStage, lainHome.firstChild);
    }
    paintLain();
  }
  placeLainStage();
  mqChange(window.matchMedia("(max-width: 640px)"), placeLainStage);
  mqChange(landscapeMQ, placeLainStage);
  if (lainStage) {
    var stackForLain = document.querySelector(".stack");

    function setPeek(on) {
      if (!stackForLain) return;
      if (on) {
        // a lain grande só baixa quando o peek abre, não na entrada
        var im = document.querySelector(".lain-out-img");
        if (im && im.dataset.src && im.getAttribute("src") !== im.dataset.src) {
          im.src = im.dataset.src;
        }
      }
      stackForLain.classList.toggle("peek-lain", on);
      document.body.classList.toggle("peek-lain", on);
    }
    var lainDown = null;
    document.addEventListener("pointerdown", function (e) { lainDown = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
    function lainClickOk(e) { return !lainDown || (Math.hypot(e.clientX - lainDown.x, e.clientY - lainDown.y) <= 12 && performance.now() - lainDown.t <= 600); }
    var cardClickEl = document.getElementById("card");
    if (cardClickEl) {
      cardClickEl.addEventListener("click", function (e) {
        if (landscapeMQ.matches) return; // peek continua só portrait/desktop
        if (!stackForLain || !lainClickOk(e)) return;
        if (e.target && e.target.closest && e.target.closest("a, button")) return;
        // ela é pointer-events:none; o clique vem pelo retângulo dela
        var r = lainStage.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        setPeek(!stackForLain.classList.contains("peek-lain"));
      });
    }
    var lainOutEl = document.getElementById("lainOut");
    if (lainOutEl) {
      lainOutEl.addEventListener("click", function (e) { if (lainClickOk(e)) setPeek(false); });
    }

    document.addEventListener("click", function (e) {
      if (!stackForLain || !stackForLain.classList.contains("peek-lain") || !lainClickOk(e)) return;
      if (e.target && e.target.closest && e.target.closest("a, button")) return;
      var lo = document.getElementById("lainOut");
      if (!lo) return;
      var r = lo.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      setPeek(false);
    });
  }
  if (underCard && sheet) {

    var gated = document.querySelectorAll(".player, .links, #playerError");
    function setGated(on) {
      Array.prototype.forEach.call(gated, function (el) {
        el.inert = on;
        if (!("inert" in el)) {
          if (on) {
            el.setAttribute("aria-hidden", "true");
            Array.prototype.forEach.call(el.querySelectorAll("a,button,input"), function (f) {
              if (!f.hasAttribute("data-inert-tab")) f.setAttribute("data-inert-tab", String(f.tabIndex));
              f.tabIndex = -1;
            });
          } else {
            el.removeAttribute("aria-hidden");
            Array.prototype.forEach.call(el.querySelectorAll("[data-inert-tab]"), function (f) {
              f.tabIndex = Number(f.getAttribute("data-inert-tab")); f.removeAttribute("data-inert-tab");
            });
          }
        }
      });
    }
    if (!failOpen) setGated(true); else setGated(false);

    var PEEK = 132;
    var openedAt = 0;
    var currentTuck = 240;
    /* landscape: painéis lado a lado, arrasta pro lado. Portrait: pra baixo. */
    function isLandscape() { return landscapeMQ.matches; }
    /* geometria do landscape cacheada: nada de ler layout a cada frame */
    var closedShiftPx = 0, stackShiftPx = 0, cardRightPx = 0;
    var underLeftPx = 0, underWPx = 0, stackWPx = 0;
    var lainProg = 0, auxAnim = null, lastLandscape = isLandscape();
    function measureLandscape() {
      var cardEl = document.getElementById("card");
      if (!cardEl || !stackEl) return;
      cardRightPx = cardEl.offsetLeft + cardEl.offsetWidth;
      underLeftPx = underCard.offsetLeft;
      underWPx = underCard.offsetWidth;
      stackWPx = stackEl.offsetWidth;
      // fechado: sobra a faixa de 64px à direita; quem esconde é o z-index
      closedShiftPx = cardRightPx + 64 - (underLeftPx + underWPx);
      stackShiftPx = Math.max(0, 0.30 * stackWPx - 32);
    }
    function landscapeClosedShift() {
      if (!stackWPx) measureLandscape();
      return closedShiftPx;
    }
    function stackClosedShift() {
      if (!stackWPx) measureLandscape();
      return stackShiftPx;
    }
    function stackShift(px) {
      if (!stackEl) return;
      var max = stackClosedShift();
      var v = Math.max(0, Math.min(max, px));
      // 0 explícito: limpar o inline traria o translate do CSS de volta
      stackEl.style.transform = "translateX(" + v + "px)";
    }
    /* sincroniza hint, barrinha e Lain com o painel (p: 0 fechado, 1 aberto).
       No tease eles andam com o pulso, sem revelar o conteúdo. */
    function syncLandscapeAux(p, hintPx, lainTeasePx) {
      if (!isLandscape() || !stackEl) return;
      p = Math.max(0, Math.min(1, p));
      lainProg = p;
      underCard.style.setProperty("--under-reveal", p.toFixed(3));
      // setinha some antes da borda do painel alcançar ela (p≈0.06)
      stackEl.style.setProperty("--fresta-opacity", String(Math.max(0, Math.min(1, (0.06 - p) * 16.667))));
      stackEl.style.setProperty("--tease-x", (hintPx || 0).toFixed(1) + "px");
      stackEl.style.setProperty("--hint-opacity", String(Math.max(0, Math.min(1, 1 - p * 1.6))));
      stackEl.style.setProperty("--handle-x", (closedShiftPx * (1 - p)).toFixed(1) + "px");
      /* Lain anda pra direita conforme abre; no tease, 0.35 do pulso */
      if (lainStage) {
        var lainTravel = Math.min(64, Math.max(40, stackWPx * 0.07));
        lainStage.style.setProperty("--lain-x",
          (-lainTravel * (1 - p) + (lainTeasePx || 0) * 0.35).toFixed(1) + "px");
        paintLain();
      }
    }
    /* mesma curva do CSS, senão a barrinha atrasa ~60px da borda */
    function landscapeEase(t) {
      var lo = 0, hi = 1, u = t;
      for (var i = 0; i < 12; i++) {
        u = (lo + hi) / 2;
        var x = 3 * (1 - u) * (1 - u) * u * 0.22 + 3 * (1 - u) * u * u * 0.36 + u * u * u;
        if (x < t) lo = u; else hi = u;
      }
      return 1 - Math.pow(1 - u, 3);
    }
    function animateLandscapeAux(to) {
      if (!isLandscape()) return;
      if (auxAnim) cancelAnimationFrame(auxAnim);
      if (reduceMotion) { syncLandscapeAux(to, 0, 0); return; }
      var from = lainProg, t0 = performance.now(), dur = 550;
      function step(now) {
        var t = Math.min(1, (now - t0) / dur);
        syncLandscapeAux(from + (to - from) * landscapeEase(t), 0, 0);
        auxAnim = t < 1 ? requestAnimationFrame(step) : null;
      }
      auxAnim = requestAnimationFrame(step);
    }
    /* card de trás ligeiramente menor em repouso (0.94), escala 1 aberto */
    function landscapeTransform(shiftPx, p) {
      return "translateX(" + shiftPx.toFixed(1) + "px) scale(" + (0.94 + 0.06 * Math.max(0, Math.min(1, p))).toFixed(3) + ")";
    }
    function syncHint() {
      if (enterBtn) enterBtn.setAttribute("aria-label", isLandscape()
        ? "Arraste para o lado ou toque para entrar: tocar a música e revelar os links"
        : "Arraste para baixo ou toque para entrar: tocar a música e revelar os links");
      var ch = document.getElementById("closeHandle");
      if (ch) ch.setAttribute("aria-label", isLandscape()
        ? "Arraste para a esquerda ou toque para fechar a música e os links"
        : "Arraste para cima ou toque para fechar a música e os links");
    }

    function tuckOffset() {
      return Math.max(120, underCard.offsetHeight - PEEK - 30);
    }

    function leakBase() {
      var cardEl = document.getElementById("card");
      if (!cardEl) return 0;
      var ur = underCard.getBoundingClientRect();
      var cr = cardEl.getBoundingClientRect();
      // os +8px escondem a fresta entre um card e o outro
      return cr.top + 8 - ur.top;
    }
    function setClip(leak) {
      underCard.style.clipPath = leak > 0 ? "inset(" + leak.toFixed(1) + "px 0px 0px 0px)" : "inset(0px 0px 0px 0px)";
    }
    function landscapeClip(shiftPx) {
      // sem clip no landscape: quem esconde é o z-index do card da frente
      underCard.style.clipPath = "none";
    }
    function clipUnder(shiftPx) {
      if (isLandscape()) { landscapeClip(shiftPx || 0); return; }
      setClip(leakBase());
    }
    function applyTuck() {
      if (opened) return;
      if (isLandscape()) {
        measureLandscape();
        underCard.style.transform = landscapeTransform(closedShiftPx, 0);
        underCard.style.marginBottom = "0px";
        landscapeClip(closedShiftPx);
        syncLandscapeAux(0, 0, 0);
        return;
      }
      var tuck = tuckOffset();
      underCard.style.transform = "translateY(" + (-tuck) + "px)";
      currentTuck = tuck;
      clipUnder();

      underCard.style.marginBottom = (-tuck) + "px";
    }
    /* landscape: o hint mora na stack, senão o painel escondido corta ele.
       Portrait: dentro do under-card. */
    function syncSheetHome() {
      if (!sheet || !stackEl) return;
      if (isLandscape()) {
        if (sheet.parentNode !== stackEl) stackEl.appendChild(sheet);
      } else if (sheet.parentNode !== underCard) {
        underCard.appendChild(sheet);
      }
    }
    syncSheetHome();
    if (failOpen) {
      opened = true;
      underCard.classList.add("is-open");
      if (stackEl) stackEl.classList.add("is-open");
      underCard.style.transform = "none"; underCard.style.marginBottom = "0px"; underCard.style.clipPath = "none";
      if (stackEl) stackEl.style.transform = "none";
      sheet.classList.add("prompt-hide"); sheet.inert = true;
      document.body.classList.add("player-open");
      measureLandscape();
      syncLandscapeAux(1, 0, 0);
    } else applyTuck();
    syncHint();
    function placeHandle() {
      var ch = document.getElementById("closeHandle");
      if (!ch) return;
      if (isLandscape()) { ch.style.top = ""; return; }
      // pad = margin-top cheio do hint - 10, medido com ele visível; a conta
      // usa a ocupação atual do sheet, senão resize com card aberto subtrai
      // o hint 2x (offsetHeight já não o contém depois do colapso)
      if (sheet && !sheet.classList.contains("prompt-hide") && sheet.offsetHeight > 0) {
        sheet.dataset.pad = String((parseFloat(window.getComputedStyle(sheet).marginTop) || 0) - 10);
      }
      if (!opened) return;
      var sheetNow = sheet ? sheet.offsetHeight + (parseFloat(window.getComputedStyle(sheet).marginTop) || 0) : 0;
      var pad = Number(sheet && sheet.dataset.pad);
      if (!isFinite(pad)) pad = 8; // margin 18 - 10, se nunca medido (abriu em landscape)
      ch.style.top = (underCard.offsetTop + underCard.offsetHeight - sheetNow + pad) + "px";
    }
    window.__bioPlaceHandle = placeHandle;
    var resizeRaf = null;
    function onResizeLayout() {
      resizeRaf = null;
      var landNow = isLandscape();
      var flipped = landNow !== lastLandscape;
      lastLandscape = landNow;
      placeLainStage();
      syncSheetHome();
      syncHint();
      currentTuck = tuckOffset();
      measureLandscape();
      if (opened) {
        underCard.style.transform = isLandscape() ? landscapeTransform(0, 1) : "translateY(0px)";
        if (stackEl) stackEl.style.transform = isLandscape() ? "" : "translateY(" + (-currentTuck / 2) + "px)";
        underCard.style.marginBottom = isLandscape() ? "0px" : (-currentTuck) + "px";
        clipUnder();
        syncLandscapeAux(1, 0, 0);
      } else if (!failOpen) {
        applyTuck();
      }
      if (flipped) {
        stopTease();
        teaseCycles = 0;
        if (!opened && !failOpen) scheduleTease();
      }
      placeHandle();
    }
    window.addEventListener("resize", function () {
      if (window.__bioCancelDrags) window.__bioCancelDrags();
      if (!resizeRaf) resizeRaf = requestAnimationFrame(onResizeLayout);
    });
    window.addEventListener("orientationchange", function () { if (window.__bioCancelDrags) window.__bioCancelDrags(); });
    window.addEventListener("blur", function () { if (window.__bioCancelDrags) window.__bioCancelDrags(); });
    window.addEventListener("load", applyTuck);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(applyTuck);

    function openCard(skipPlay) {
      if (skipPlay !== true) skipPlay = false;
      if (opened) {
        // clique que chega depois do arraste: tenta tocar de novo
        if (!skipPlay && audio && audio.paused && wantPlay) attemptPlay(false, true);
        return;
      }
      if (performance.now() < dragLockUntil) return;
      opened = true;
      openedAt = performance.now();
      if (syncAmvWithCard) syncAmvWithCard();
      if (bioCountOpen) bioCountOpen();
      stopTease();
      teaseOffset = 0;
      grabBase = 0;
      setGated(false);
      underCard.classList.remove("dragging");
      if (stackEl) stackEl.classList.remove("dragging");

      underCard.style.transform = isLandscape() ? landscapeTransform(0, 1) : "translateY(0px)";
      if (stackEl) stackEl.style.transform = isLandscape() ? "" : "translateY(" + (-currentTuck / 2) + "px)";
      underCard.classList.add("is-open");

      if (sheet.offsetHeight > 0) sheet.dataset.h = String(sheet.offsetHeight);
      sheet.style.maxHeight = sheet.offsetHeight + "px";
      void sheet.offsetHeight;
      if (stackEl) stackEl.classList.add("is-open");
      clipUnder();
      animateLandscapeAux(1);
      placeHandle();
      if (lainStage) {
        lainStage.classList.remove("dragging");
        setLainShift(currentTuck * 0.35);
      }
      sheet.classList.add("prompt-hide");
      sheet.inert = true;
      document.body.classList.add("player-open");
      if (enterBtn) enterBtn.setAttribute("aria-expanded", "true");
      var chOpen = document.getElementById("closeHandle");
      if (chOpen) chOpen.setAttribute("aria-expanded", "true");
      if (playerState === "error" && errorBox) errorBox.hidden = false;
      placeHandle();
      if (!skipPlay) recoverAndPlay(false, true);
      var oAt = openedAt;
      window.setTimeout(function () { if (opened && openedAt === oAt && audio && audio.paused && wantPlay) attemptPlay(false, false); }, 400);
    }

    var dragDy = 0;
    var dragDx = 0;
    var startX = null;
    var grabBase = 0;
    var teaseOffset = 0;
    var teaseTimer = null;
    var teaseRaf = null;
    var dragLeak0 = 0;
    var openPid = null;
    var enterSuppressUntil = 0;

    function inRect(x, y, r, up, down, side) {
      return x >= r.left - side && x <= r.right + side && y >= r.top - up && y <= r.bottom + down;
    }

    var DRAG_SLOP = 10;
    var dragCand = null;
    var suppressClickUntil = 0;
    document.addEventListener("click", function (e) {
      if (e.detail === 0) return;
      if (performance.now() >= suppressClickUntil) return;
      if (!e.target.closest || !e.target.closest(".stack")) return;
      suppressClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    // abre pelo prompt ou pela faixa de baixo do card
    document.addEventListener("pointerdown", function (e) {
      if (opened || startY !== null) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (performance.now() < dragLockUntil) return;
      var t = e.target;
      var land = isLandscape();
      if (land) {
        if (dragCand) return;
        if (e.clientX < 16 || e.clientX > window.innerWidth - 16) return;
        // seek/volume/play ficam fora; resto do card arrasta
        // (soltou dentro do slop, vira clique)
        if (t && t.closest && t.closest('input[type="range"], #volumeRow, #playBtn, #retryBtn')) return;
      } else {
        if (t && t.closest && t.closest("#underCard a")) return;
        if (t && t.closest && t.closest("a, button, input, textarea, select") && !t.closest("#enterBtn")) return;
      }
      var cardForDrag = document.getElementById("card");
      var cardR = cardForDrag ? cardForDrag.getBoundingClientRect() : null;
      var sheetR = sheet.getBoundingClientRect();
      var ok = inRect(e.clientX, e.clientY, sheetR, 110, 28, 28);
      if (!ok && cardR && isLandscape()) {
        // landscape: arrasta do painel esquerdo ou da fresta
        var underR = underCard.getBoundingClientRect();
        ok = inRect(e.clientX, e.clientY, cardR, 24, 24, 24) ||
          inRect(e.clientX, e.clientY, underR, 24, 24, 24);
      }
      if (!ok && cardR && !isLandscape()) ok = e.clientY >= cardR.bottom - 150 && inRect(e.clientX, e.clientY, cardR, 0, 40, 24);
      if (!ok) return;
      if (land) {
        dragCand = { pid: e.pointerId, x: e.clientX, y: e.clientY, mode: "open", el: t };
        return;
      }
      grabBase = teaseOffset;
      stopTease();
      document.body.classList.add("dragging");
      teaseOffset = 0;
      startY = e.clientY;
      startX = e.clientX;
      openPid = e.pointerId;
      dragDy = 0;
      dragDx = 0;
      dragLeak0 = leakBase();
      underCard.classList.add("dragging");
      if (stackEl) stackEl.classList.add("dragging");
      if (lainStage) lainStage.classList.add("dragging");
      try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch (err) {}
    });
    var dragPendingY = null;
    var dragPendingX = null;
    var dragRafId = null;
    function applyOpenDrag() {
      dragRafId = null;
      if (startY === null || opened || dragPendingY === null) return;
      if (isLandscape()) {
        var shift = closedShiftPx;
        dragDx = Math.max(0, dragPendingX - startX);
        var visualDx = Math.min(-shift, Math.max(0, grabBase + dragDx));
        var prog = shift < 0 ? visualDx / -shift : 0;
        underCard.style.transform = landscapeTransform(shift + visualDx, prog);
        landscapeClip(shift + visualDx);
        stackShift(stackShiftPx * Math.max(0, 1 - prog));
        syncLandscapeAux(prog, Math.min(visualDx, 64) * 0.35, 0);
        if (bioDragAmv) bioDragAmv(prog);
        return;
      }
      dragDy = Math.max(0, Math.min(currentTuck + 24, dragPendingY - startY));
      underCard.style.transform = "translateY(" + (-currentTuck + grabBase + dragDy) + "px)";
      if (stackEl) stackEl.style.transform = "translateY(" + (-dragDy / 2) + "px)";
      // clip da base do toque, sem reler layout por frame
      setClip(dragLeak0 - dragDy);
      setLainShift(dragDy * 0.35);
      if (bioDragAmv) bioDragAmv(currentTuck > 0 ? Math.max(0, Math.min(1, dragDy / currentTuck)) : 0);
    }
    window.addEventListener("pointermove", function (e) {
      if (dragCand && dragCand.mode === "open" && !dragCand.promoted && e.pointerId === dragCand.pid && !opened) {
        var cdx = e.clientX - dragCand.x, cdy = e.clientY - dragCand.y;
        if (cdx > DRAG_SLOP && cdx > Math.abs(cdy)) {
          // promove 1x, origem no toque inicial. senão cada move
          // reseta startX e o painel não segue o dedo
          dragCand.promoted = true;
          measureLandscape();
          grabBase = teaseOffset;
          stopTease();
          document.body.classList.add("dragging");
          teaseOffset = 0;
          startY = dragCand.y; startX = dragCand.x;
          openPid = e.pointerId;
          dragDy = 0; dragDx = 0;
          dragLeak0 = leakBase();
          underCard.classList.add("dragging");
          if (stackEl) stackEl.classList.add("dragging");
          if (lainStage) lainStage.classList.add("dragging");
          try { dragCand.el.setPointerCapture(e.pointerId); } catch (err) {}
        }
      }
      if (startY === null || opened) return;
      if (openPid !== null && e.pointerId !== openPid) return;
      if (e.pointerType === "mouse" && e.buttons === 0) { if (window.__bioCancelDrags) window.__bioCancelDrags(); return; }
      dragPendingY = e.clientY;
      dragPendingX = e.clientX;
      if (!dragRafId) dragRafId = requestAnimationFrame(applyOpenDrag);
    }, { passive: true });
    function endDrag(e) {
      var candTravelX = null;
      if (dragCand && dragCand.mode === "open" && (!e || e.pointerId === dragCand.pid)) {
        var c0 = dragCand; dragCand = null;
        if (e) {
          candTravelX = e.clientX - c0.x;
          if (e.type !== "pointercancel" &&
              Math.hypot(e.clientX - c0.x, e.clientY - c0.y) > DRAG_SLOP)
            suppressClickUntil = performance.now() + 400;
        }
        if (startY === null) return;
      }
      if (startY === null) return;
      if (openPid !== null && e && e.pointerId !== openPid) return;
      if (dragPendingY !== null) dragDy = Math.max(0, Math.min(currentTuck + 24, dragPendingY - startY));
      if (dragPendingX !== null && startX !== null) dragDx = Math.max(0, dragPendingX - startX);
      if (dragRafId) { cancelAnimationFrame(dragRafId); dragRafId = null; }
      dragPendingY = null;
      dragPendingX = null;
      var wasDrag = isLandscape() ? (candTravelX !== null ? candTravelX : dragDx) : dragDy;
      var cancelled = !!(e && e.type === "pointercancel");
      var lockedNow = performance.now() < dragLockUntil;
      startY = null;
      startX = null;
      openPid = null;
      dragDy = 0;
      dragDx = 0;
      grabBase = 0;
      document.body.classList.remove("dragging");
      underCard.classList.remove("dragging");
      if (stackEl) stackEl.classList.remove("dragging");
      if (lainStage) lainStage.classList.remove("dragging");
      if (wasDrag > 10) enterSuppressUntil = performance.now() + 400;
      dbg("endDrag dy=" + Math.round(wasDrag) + " cancel=" + cancelled + " lock=" + lockedNow);
      if (wasDrag > 60 && !lockedNow && !(cancelled && isLandscape())) {
        if (cancelled) {
          // navegador roubou o gesto: abre e deixa o play pro próximo toque
          armWantPlay();
          openCard(true);
        } else {
          openCard(false);
        }
      } else {
        if (stackEl) stackEl.style.transform = "";
        setLainShift(0);
        var p0 = lainProg;
        applyTuck();
        lainProg = p0;
        animateLandscapeAux(0);
        teaseCycles = Math.min(teaseCycles, 2);
        scheduleTease();
      }
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    if (enterBtn) enterBtn.addEventListener("click", function (e) {
      if (performance.now() < enterSuppressUntil) return;
      var byKeyboard = e.detail === 0;
      openCard(false);
      if (byKeyboard && opened && playBtn) window.setTimeout(function () { try { playBtn.focus(); } catch (err) {} }, 60);
    });

    // toque com card aberto retenta o play barrado,
    // fora dos controles (capa, handle, volume, seek, link)
    var retryExcluded = function (e) {
      var t = e.target;
      return t && t.closest && t.closest("#playBtn, #closeHandle, #volBtn, #volRange, #seek, #retryBtn, a");
    };
    document.addEventListener("pointerdown", function (e) {
      if (!opened || !audio.paused || !wantPlay || retryExcluded(e)) return;
      attemptPlay(false, false);
    });
    window.addEventListener("pointerup", function (e) {
      if (!opened || !audio.paused || !wantPlay || retryExcluded(e)) return;
      attemptPlay(false, true);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !opened) return;
      if (window.__bioEscVolAt && performance.now() - window.__bioEscVolAt < 80) return;
      closeCard();
    });
    var closeHandle = document.getElementById("closeHandle");
    function closeCard() {
      if (!opened) return;
      var focusInside = underCard.contains(document.activeElement) ||
        document.activeElement === document.getElementById("closeHandle");
      opened = false;
      if (syncAmvWithCard) syncAmvWithCard();
      invalidatePlay();
      stopTease();
      setGated(true);
      underCard.classList.remove("is-open");
      underCard.classList.remove("dragging");
      if (stackEl) {
        stackEl.classList.remove("is-open");
        stackEl.classList.remove("dragging");
        stackEl.style.transform = "";
      }
      if (lainStage) {
        lainStage.classList.remove("dragging");
        setLainShift(0);
      }
      underCard.style.transform = isLandscape()
        ? landscapeTransform(landscapeClosedShift(), 0)
        : "translateY(" + (-currentTuck) + "px)";
      clipUnder(isLandscape() ? landscapeClosedShift() : 0);
      animateLandscapeAux(0);
      fadeOutThenPause();
      wantPlay = false;
      setLoading(false);
      if (playerEl) playerEl.classList.remove("tap-hint");
      // fechar não aborta o download
      sheet.style.maxHeight = sheet.scrollHeight + "px";
      sheet.classList.remove("prompt-hide");
      sheet.inert = false;
      document.body.classList.remove("player-open");
      if (enterBtn) enterBtn.setAttribute("aria-expanded", "false");
      var chClose = document.getElementById("closeHandle");
      if (chClose) chClose.setAttribute("aria-expanded", "false");
      if (errorBox) errorBox.hidden = true;
      if (focusInside && enterBtn) window.setTimeout(function () { try { enterBtn.focus(); } catch (err) {} }, 60);
      window.setTimeout(function () { sheet.style.maxHeight = ""; }, 620);
      teaseCycles = 0;
      scheduleTease();
    }
    if (closeHandle) {
      var cDy = 0;
      var cDx = 0;
      var cStartX = null;
      var closeLeak0 = 0;
      var closePid = null;
      var cPressDownMoved = false;
      var closeSuppressUntil = 0;
      // fecha pelo handle ou pelo topo do undercard
      document.addEventListener("pointerdown", function (e) {
        if (!opened || cStartY !== null) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        var t = e.target;
        var land = isLandscape();
        if (land) {
          if (dragCand) return;
          if (e.clientX < 16 || e.clientX > window.innerWidth - 16) return;
          if (t && t.closest && t.closest('input[type="range"], #volumeRow, #playBtn, #retryBtn')) return;
        } else if (t && t.closest) {
          if (t.closest("a, input, textarea, select")) return;
          if (t.closest("button") && !t.closest("#closeHandle")) return;
        }
        var hr = closeHandle.getBoundingClientRect();
        var ur = underCard.getBoundingClientRect();
        var cardEl2 = document.getElementById("card");
        var cr2 = cardEl2 ? cardEl2.getBoundingClientRect() : null;
        var ok = inRect(e.clientX, e.clientY, hr, 64, 64, 56) ||
          (land
            ? ((cr2 && inRect(e.clientX, e.clientY, cr2, 24, 24, 24)) ||
               inRect(e.clientX, e.clientY, ur, 24, 24, 24))
            : (e.clientY >= ur.top - 16 && e.clientY <= ur.top + 160 && e.clientX >= ur.left - 24 && e.clientX <= ur.right + 24));
        if (!ok) return;
        if (land) {
          dragCand = { pid: e.pointerId, x: e.clientX, y: e.clientY, mode: "close", el: t };
          return;
        }
        cStartY = e.clientY;
        cStartX = e.clientX;
        cDx = 0;
        closePid = e.pointerId;
        cPressDownMoved = false;
        cDy = 0;
        closeLeak0 = leakBase();
        document.body.classList.add("dragging");
        underCard.classList.add("dragging");
        if (stackEl) stackEl.classList.add("dragging");
        if (lainStage) lainStage.classList.add("dragging");
        try { if (e.target && e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } catch (err) {}
      });
      var closePendingY = null;
      var closePendingX = null;
      var closeRafId = null;
      function applyCloseDrag() {
        closeRafId = null;
        if (cStartY === null || !opened || closePendingY === null) return;
        if (isLandscape()) {
          var cShift = closedShiftPx;
          cDx = Math.max(cShift, Math.min(0, closePendingX - cStartX));
          var cProg = cShift < 0 ? 1 + cDx / -cShift : 1;
          underCard.style.transform = landscapeTransform(cDx, cProg);
          landscapeClip(cDx);
          stackShift(stackShiftPx * Math.min(1, Math.max(0, cDx / cShift)));
          syncLandscapeAux(cProg, 0, 0);
          if (bioDragAmv) bioDragAmv(cProg);
          return;
        }
        cDy = Math.max(-(currentTuck + 24), Math.min(0, closePendingY - cStartY));
        underCard.style.transform = "translateY(" + cDy + "px)";
        if (stackEl) stackEl.style.transform = "translateY(" + (-currentTuck / 2 - cDy / 2) + "px)";
        setClip(closeLeak0 - cDy);
        setLainShift(currentTuck * 0.35 + cDy * 0.35);
        if (bioDragAmv) bioDragAmv(currentTuck > 0 ? Math.max(0, Math.min(1, 1 + cDy / currentTuck)) : 1);
      }
      window.addEventListener("pointermove", function (e) {
        if (dragCand && dragCand.mode === "close" && !dragCand.promoted && e.pointerId === dragCand.pid && opened) {
          var cdx = e.clientX - dragCand.x, cdy = e.clientY - dragCand.y;
          if (cdx < -DRAG_SLOP && -cdx > Math.abs(cdy)) {
            dragCand.promoted = true;
            measureLandscape();
            cStartY = dragCand.y; cStartX = dragCand.x;
            cDx = 0; cDy = 0;
            closePid = e.pointerId;
            cPressDownMoved = false;
            closeLeak0 = leakBase();
            document.body.classList.add("dragging");
            underCard.classList.add("dragging");
            if (stackEl) stackEl.classList.add("dragging");
            if (lainStage) lainStage.classList.add("dragging");
            try { dragCand.el.setPointerCapture(e.pointerId); } catch (err) {}
          }
        }
        if (cStartY === null || !opened) return;
        if (closePid !== null && e.pointerId !== closePid) return;
        if (e.pointerType === "mouse" && e.buttons === 0) { if (window.__bioCancelDrags) window.__bioCancelDrags(); return; }
        if (e.clientY - cStartY > 10 || Math.abs(e.clientX - cStartX) > 10) cPressDownMoved = true;
        closePendingY = e.clientY;
        closePendingX = e.clientX;
        if (!closeRafId) closeRafId = requestAnimationFrame(applyCloseDrag);
      }, { passive: true });
      function endCloseDrag(e) {
        var candTravelX = null;
        if (dragCand && dragCand.mode === "close" && (!e || e.pointerId === dragCand.pid)) {
          var c0 = dragCand; dragCand = null;
          if (e) {
            candTravelX = e.clientX - c0.x;
            if (e.type !== "pointercancel" &&
                Math.hypot(e.clientX - c0.x, e.clientY - c0.y) > DRAG_SLOP)
              suppressClickUntil = performance.now() + 400;
          }
          if (cStartY === null) return;
        }
        if (cStartY === null) return;
        if (closePid !== null && e && e.pointerId !== closePid) return;
        if (closePendingY !== null) {
          if (closePendingY - cStartY > 10 || (closePendingX !== null && cStartX !== null && Math.abs(closePendingX - cStartX) > 10)) cPressDownMoved = true;
          cDy = Math.max(-(currentTuck + 24), Math.min(0, closePendingY - cStartY));
        }
        if (closePendingX !== null && cStartX !== null) cDx = Math.min(0, closePendingX - cStartX);
        if (closeRafId) { cancelAnimationFrame(closeRafId); closeRafId = null; }
        closePendingY = null;
        closePendingX = null;
        var wasUp = isLandscape() ? (candTravelX !== null ? candTravelX : cDx) : cDy;
        var cancelled = !!(e && e.type === "pointercancel");
        cStartY = null;
        cStartX = null;
        closePid = null;
        cDy = 0;
        cDx = 0;
        document.body.classList.remove("dragging");
        if (!cancelled && wasUp < -60) {
          closeCard();
        } else {
          if (cPressDownMoved || cancelled || Math.abs(wasUp) > 10) closeSuppressUntil = performance.now() + 400;
          cPressDownMoved = false;
          underCard.classList.remove("dragging");
          if (stackEl) stackEl.classList.remove("dragging");
          if (lainStage) lainStage.classList.remove("dragging");
          underCard.style.transform = isLandscape() ? landscapeTransform(0, 1) : "translateY(0px)";
          if (stackEl) stackEl.style.transform = isLandscape() ? "" : "translateY(" + (-currentTuck / 2) + "px)";
          clipUnder();
          animateLandscapeAux(1);
          if (!isLandscape()) setLainShift(currentTuck * 0.35);
        }
      }
      window.addEventListener("pointerup", endCloseDrag);
      window.addEventListener("pointercancel", endCloseDrag);
      closeHandle.addEventListener("click", function () {
        if (performance.now() < closeSuppressUntil) return;
        closeCard();
      });
    }

    var teaseLeak0 = 0;
    var teaseCycles = 0;
    function stopTease() {
      window.clearTimeout(teaseTimer);
      if (teaseRaf) { cancelAnimationFrame(teaseRaf); teaseRaf = null; }
      underCard.classList.remove("teasing");
      if (stackEl) stackEl.classList.remove("teasing");
      if (lainStage) lainStage.classList.remove("teasing");
      document.body.classList.remove("teasing");
    }
    function scheduleTease() {
      if (opened || failOpen || reduceMotion || teaseCycles >= 3) return;
      window.clearTimeout(teaseTimer);
      teaseTimer = window.setTimeout(function () {
        if (opened || startY !== null || document.hidden ||
            (loaderEl && !loaderEl.classList.contains("done"))) { scheduleTease(); return; }
        teaseCycles++;
        teaseLeak0 = leakBase();
        if (isLandscape()) measureLandscape();
        underCard.classList.add("teasing");
        if (stackEl) stackEl.classList.add("teasing");
        if (lainStage) lainStage.classList.add("teasing");
        document.body.classList.add("teasing");
        var t0 = performance.now();
        var dur = 1100;
        function step(now) {
          if (opened || startY !== null) {
            teaseOffset = 0;
            stopTease();
            return;
          }
          var p = (now - t0) / dur;
          if (p >= 1) {
            teaseOffset = 0;
            stopTease();
            applyTuck();
            scheduleTease();
            return;
          }
          teaseOffset = 22 * Math.sin(Math.PI * p) * (1 - 0.25 * p);
          if (isLandscape()) {
            underCard.style.transform = landscapeTransform(closedShiftPx + teaseOffset, 0);
            landscapeClip(closedShiftPx + teaseOffset);
            syncLandscapeAux(0, teaseOffset, teaseOffset);
          } else {
            underCard.style.transform = "translateY(" + (-currentTuck + teaseOffset) + "px)";
            setClip(teaseLeak0 - teaseOffset);
          }
          teaseRaf = window.requestAnimationFrame(step);
        }
        teaseRaf = window.requestAnimationFrame(step);
      }, 1500);
    }
    window.__bioCancelDrags = function () {
      dragCand = null;
      if (startY !== null) {
        startY = null; startX = null; openPid = null; dragDy = 0; dragDx = 0; grabBase = 0;
        if (dragRafId) { cancelAnimationFrame(dragRafId); dragRafId = null; }
        dragPendingY = null; dragPendingX = null;
        document.body.classList.remove("dragging");
        underCard.classList.remove("dragging");
        if (stackEl) { stackEl.classList.remove("dragging"); stackEl.style.transform = ""; }
        if (lainStage) lainStage.classList.remove("dragging");
        setLainShift(0);
        if (!opened && !failOpen) {
          applyTuck(); animateLandscapeAux(0);
          // espelha o endDrag: tease volta a poder rodar após o cancel
          teaseCycles = Math.min(teaseCycles, 2); scheduleTease();
        } else if (opened) {
          underCard.style.transform = isLandscape() ? landscapeTransform(0, 1) : "translateY(0px)";
          if (stackEl) stackEl.style.transform = isLandscape() ? "" : "translateY(" + (-currentTuck / 2) + "px)";
          clipUnder(); animateLandscapeAux(1);
          if (!isLandscape()) setLainShift(currentTuck * 0.35);
        }
      }
      if (cStartY !== null) {
        cStartY = null; cStartX = null; closePid = null;
        document.body.classList.remove("dragging");
        underCard.classList.remove("dragging");
        if (stackEl) stackEl.classList.remove("dragging");
        if (lainStage) lainStage.classList.remove("dragging");
        if (opened) {
          underCard.style.transform = isLandscape() ? landscapeTransform(0, 1) : "translateY(0px)";
          if (stackEl) stackEl.style.transform = isLandscape() ? "" : "translateY(" + (-currentTuck / 2) + "px)";
          clipUnder();
          animateLandscapeAux(1);
          if (!isLandscape()) setLainShift(currentTuck * 0.35);
        } else if (!failOpen) {
          if (stackEl) stackEl.style.transform = "";
          setLainShift(0);
          applyTuck(); animateLandscapeAux(0);
          teaseCycles = Math.min(teaseCycles, 2); scheduleTease();
        }
      }
    };
    scheduleTease();
    bioReady();
  } else {
    bioReady();
  }

  function initScramble(el) {
    if (reduceMotion) return;
    var inHidden = el.closest && el.closest('[aria-hidden="true"]');
    if (!inHidden) {
      if (el.tagName === "H1") el.setAttribute("aria-label", el.textContent.trim());
      else {
        var sr = document.createElement("span");
        sr.className = "sr-only";
        sr.textContent = el.textContent.trim();
        if (el.parentNode) el.parentNode.insertBefore(sr, el);
        el.setAttribute("aria-hidden", "true");
      }
    }
    var chars = [];
    [].slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split("").forEach(function (ch) {
          var s = document.createElement("span");
          s.setAttribute("aria-hidden", "true");
          s.textContent = ch;
          frag.appendChild(s);
          if (ch !== " ") chars.push({ span: s, orig: ch, energy: 0, rect: null });
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== "BR") {
        node.setAttribute("aria-hidden", "true");
      }
    });
    if (!chars.length) return;

    var SCRAMBLE_CHARS = ".:";
    var frameMod = (el.closest && el.closest(".typographics")) ? 4 : 2;
    var RADIUS = 100, SPEED = 0.5;
    var raf = null, forceTimer = null, hovering = false, mx = -9999, my = -9999, frameCount = 0;
    var introStart = null, introDur = 1200;
    var forceScramble = false;

    function randChar() { return SCRAMBLE_CHARS.charAt(Math.floor(Math.random() * SCRAMBLE_CHARS.length)); }
    function measure() {
      chars.forEach(function (c) {
        var r = c.span.getBoundingClientRect();
        c.rect = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    }
    function restore() {
      chars.forEach(function (c) { c.span.textContent = c.orig; c.energy = 0; });
    }
    function loop(now) {
      frameCount++;
      var progress = introStart !== null ? Math.min(1, (now - introStart) / introDur) : 1;
      var moving = 0;
      chars.forEach(function (c, i) {
        if (!c.rect) return;
        var inIntro = introStart !== null;
        var revealed = !inIntro || i / chars.length < progress;
        var d = Math.hypot(c.rect.x - mx, c.rect.y - my);
        if (forceScramble) {
          c.energy = 1; moving++;
          if (frameCount % frameMod === 0) c.span.textContent = "▪▮▯".charAt(Math.floor(Math.random() * 3));
        } else if (hovering && !inIntro && d < RADIUS) {
          c.energy = 1; moving++;
          if (frameCount % frameMod === 0) c.span.textContent = randChar();
        } else if (inIntro && !revealed) {
          moving++;
          if (frameCount % frameMod === 0) c.span.textContent = randChar();
        } else if (c.energy > 0) {
          c.energy = Math.max(0, c.energy - 0.06 - SPEED * 0.02);
          moving++;
          c.span.textContent = c.energy > 0.3 && frameCount % frameMod === 0 ? randChar() : c.orig;
        } else if (c.span.textContent !== c.orig) {
          c.span.textContent = c.orig;
        }
      });
      if (introStart !== null && progress >= 1) { introStart = null; restore(); }
      if (forceScramble && !hovering && introStart === null) {
        // decorativo só troca a cada frameMod frames; entre trocas, timer basta
        raf = null;
        forceTimer = window.setTimeout(function () {
          forceTimer = null;
          frameCount += frameMod - 1 - (frameCount % frameMod);
          kick();
        }, frameMod * 16.7);
      } else if (hovering || introStart !== null || moving > 0) raf = requestAnimationFrame(loop);
      else { raf = null; restore(); }
    }
    function kick() {
      if (forceTimer && (hovering || introStart !== null)) { window.clearTimeout(forceTimer); forceTimer = null; }
      if (!raf && !forceTimer) raf = requestAnimationFrame(loop);
    }

    el.__replayScramble = function () {
      introStart = performance.now();
      introDur = 750;
      measure();
      kick();
    };
    el.__setForceScramble = function (on) {
      forceScramble = on;
      if (on) { measure(); kick(); }
    };

    el.addEventListener("pointerenter", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      hovering = true; mx = e.clientX; my = e.clientY; measure(); kick();
    });
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mx = e.clientX; my = e.clientY;
      if (!raf) { measure(); kick(); }
    });
    el.addEventListener("pointerleave", function () {
      hovering = false; introStart = null; kick();
    });

  }

  try {
    Array.prototype.forEach.call(document.querySelectorAll(".scramble-text"), function (el) {
      try { initScramble(el); } catch (e) {}
    });
  } catch (e) {}

  var typoZone = document.querySelector(".typographics");
  if (typoZone && !reduceMotion) {
    /* começa ilegível; clique revela, clique de novo esconde */
    var rotSquaresTimer = null;
    function applyTypoState() {
      if (!window.matchMedia("(min-width: 821px)").matches) {
        if (rotSquaresTimer) { window.clearInterval(rotSquaresTimer); rotSquaresTimer = null; }
        Array.prototype.forEach.call(typoZone.querySelectorAll(".scramble-text"), function (el) {
          if (el.__setForceScramble) el.__setForceScramble(false);
        });
        return;
      }
      typoZone.classList.toggle("typo-revealed", typoRevealed);
      var rot = document.getElementById("typoRotator");
      if (typoRevealed) {
        if (rotSquaresTimer) { window.clearInterval(rotSquaresTimer); rotSquaresTimer = null; }
        if (rot) rot.textContent = typoWords[typoIdx];
      } else if (rot && !rotSquaresTimer) {
        rotSquaresTimer = window.setInterval(function () {
          if (document.hidden || typoRevealed) return;
          rot.textContent = rot.textContent.split("").map(function (ch) {
            return ch === " " ? " " : "▮▯▪".charAt(Math.floor(Math.random() * 3));
          }).join("");
        }, 110);
      }
      Array.prototype.forEach.call(typoZone.querySelectorAll(".scramble-text"), function (el) {
        if (el.id === "typoRotator" || !el.__setForceScramble) return;
        if (typoRevealed) {
          el.__setForceScramble(false);
          if (el.__replayScramble) el.__replayScramble();
        } else {
          el.__setForceScramble(true);
        }
      });
    }
    applyTypoState();
    mqChange(window.matchMedia("(min-width: 821px)"), applyTypoState);
    /* mobile: só toque curto e parado no canto inferior esquerdo.
       sem isso qualquer arraste terminando na área ligava o easter egg. */
    var typoDown = null;
    document.addEventListener("pointerdown", function (e) {
      typoDown = { x: e.clientX, y: e.clientY, t: performance.now() };
    }, true);
    document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("a, button")) return;
      var r = typoZone.getBoundingClientRect();
      if (!typoDown) return;
      var movedEgg = Math.hypot(e.clientX - typoDown.x, e.clientY - typoDown.y);
      if (movedEgg > 12 || performance.now() - typoDown.t > 600) return;
      if (window.matchMedia("(pointer: coarse)").matches) {
        var inCorner = e.clientX >= r.left - 6 && e.clientX <= r.left + 150 &&
          e.clientY >= r.bottom - 96 && e.clientY <= r.bottom + 6;
        if (!inCorner) return;
      } else if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        return;
      }
      typoRevealed = !typoRevealed;
      applyTypoState();
    });
  }

    try {
  var fluxVideo = document.getElementById("fluxVideo");
  var cardCopyCanvas = document.getElementById("cardFluxCopy");
  var amvVideo = document.getElementById("amvVideo");
  if (fluxVideo) {
    var posterImg = new Image();
    var fluxDone = false;
    function fluxDoneOnce() { if (fluxDone) return; fluxDone = true; loaderFluxDone(); }
    var coarseV = window.matchMedia("(pointer: coarse)").matches;
    var slowNet = false;
    try { slowNet = !!(navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""))); } catch (e) {}
    var videoEnabled = !reduceMotion && !slowNet;
    function variantNow() { return window.matchMedia("(orientation: portrait)").matches ? "portrait" : "landscape"; }
    var curVariant = variantNow();
    var webmOK = false;
    try { webmOK = fluxVideo.canPlayType('video/webm;codecs="vp9"') !== ""; } catch (e) {}
    function applyPoster() {
      var url = "/assets/hub/flux-poster-" + curVariant + ".webp";
      fluxVideo.poster = url;
      posterImg.onload = fluxDoneOnce;
      posterImg.onerror = fluxDoneOnce;
      posterImg.src = url;
    }
    applyPoster();
    window.setTimeout(fluxDoneOnce, 1200);
    if (videoEnabled) {
      fluxVideo.src = "/assets/hub/flux-" + curVariant + (webmOK ? ".webm" : ".mp4");
      fluxVideo.addEventListener("canplay", function () {
        if (!amvOn) {
          fluxVideo.classList.add("on");
          var pr = fluxVideo.play();
          if (pr && pr.catch) pr.catch(function () { fluxVideo.classList.remove("on"); });
        }
        fluxDoneOnce();
      });
      fluxVideo.addEventListener("error", function () { fluxDoneOnce(); }, true);
      var pv = fluxVideo.play();
      if (pv && pv.catch) pv.catch(function () {});
    }
    var amvEnabled = videoEnabled && !!amvVideo;
    var amvOn = false;
    var amvArmed = false;
    function amvSrcNow() { return "/assets/hub/flux-amv-" + curVariant + (webmOK ? ".webm" : ".mp4"); }
    function armAmv() {
      if (!amvEnabled || amvArmed) return;
      amvArmed = true;
      amvVideo.poster = "/assets/hub/flux-amv-poster-" + curVariant + ".webp";
      amvVideo.src = amvSrcNow();
      amvVideo.load();
    }
    function showAmv() {
      if (amvOn || !amvEnabled) return;
      amvOn = true;
      amvVideo.classList.add("on");
      var pr = amvVideo.play();
      if (pr && pr.catch) pr.catch(function () { hideAmv(); });
      fluxVideo.pause();
    }
    function hideAmv() {
      if (!amvOn) return;
      amvOn = false;
      amvVideo.classList.remove("on");
      amvVideo.pause();
      var pf = fluxVideo.play();
      if (pf && pf.catch) pf.catch(function () {});
    }
    function syncAmvInner() {
      if (!amvEnabled) return;
      if (opened) {
        if (amvVideo.readyState >= 3) showAmv();
      } else if (amvOn) {
        hideAmv();
      }
    }
    syncAmvWithCard = syncAmvInner;
    var lastDragTry = 0;
    function syncAmvDragInner(progOpen) {
      if (!amvEnabled) return;
      if (progOpen >= 0.5) {
        if (!amvOn && amvVideo.readyState >= 3 && performance.now() - lastDragTry > 600) {
          lastDragTry = performance.now();
          showAmv();
        }
      } else if (amvOn) {
        hideAmv();
      }
    }
    bioDragAmv = syncAmvDragInner;
    if (amvEnabled) {
      amvVideo.loop = true;
      amvVideo.addEventListener("canplay", function () { if (opened) showAmv(); });
      amvVideo.addEventListener("error", function () { amvEnabled = false; }, true);
      armAmv();
    }
    var copyCtx = cardCopyCanvas ? cardCopyCanvas.getContext("2d") : null;
    var btnCopies = [];
    Array.prototype.forEach.call(document.querySelectorAll(".btn-flux-copy"), function (cv) {
      btnCopies.push({ canvas: cv, ctx2: cv.getContext("2d"), btn: cv.parentNode });
    });
    var cardElCopy = document.getElementById("card");
    function sizeCopies() {
      if (cardCopyCanvas && cardElCopy) {
        var cr = cardElCopy.getBoundingClientRect();
        var cs2 = coarseV ? 0.75 : Math.min(window.devicePixelRatio || 1, 1);
        var cw = Math.max(2, Math.round((cr.width + 56) * cs2));
        var ch = Math.max(2, Math.round((cr.height + 56) * cs2));
        if (cardCopyCanvas.width !== cw) cardCopyCanvas.width = cw;
        if (cardCopyCanvas.height !== ch) cardCopyCanvas.height = ch;
      }
      btnCopies.forEach(function (b) {
        var br = b.btn.getBoundingClientRect();
        var cs3 = coarseV ? 0.75 : Math.min(window.devicePixelRatio || 1, 1);
        var bw = Math.max(2, Math.round((br.width + 28) * cs3));
        var bh = Math.max(2, Math.round((br.height + 28) * cs3));
        if (b.canvas.width !== bw) b.canvas.width = bw;
        if (b.canvas.height !== bh) b.canvas.height = bh;
      });
    }
    function activeSrcEl() {
      if (amvOn && amvVideo && amvVideo.readyState >= 2 && amvVideo.videoWidth) return amvVideo;
      if (fluxVideo.readyState >= 2 && fluxVideo.videoWidth) return fluxVideo;
      return posterImg;
    }
    function srcVisibleRect() {
      var srcEl0 = activeSrcEl();
      var sw = srcEl0.videoWidth || srcEl0.naturalWidth || 0, sh = srcEl0.videoHeight || srcEl0.naturalHeight || 0;
      if (!sw || !sh) return null;
      var va = window.innerWidth / window.innerHeight, sa = sw / sh;
      var x = 0, y = 0, w = sw, h = sh;
      if (sa > va) { w = sh * va; x = (sw - w) / 2; } else { h = sw / va; y = (sh - h) / 2; }
      return { x: x, y: y, w: w, h: h };
    }
    function drawCopyRegion(ctx2, canvasEl, hostEl, pad) {
      if (!ctx2 || !canvasEl || !hostEl) return;
      var rect = srcVisibleRect();
      if (!rect) return;
      var srcEl = activeSrcEl();
      var r = hostEl.getBoundingClientRect();
      var fx = (r.left - pad) / window.innerWidth;
      var fy = (r.top - pad) / window.innerHeight;
      var fw = (r.width + pad * 2) / window.innerWidth;
      var fh = (r.height + pad * 2) / window.innerHeight;
      ctx2.clearRect(0, 0, canvasEl.width, canvasEl.height);
      ctx2.drawImage(srcEl, rect.x + fx * rect.w, rect.y + fy * rect.h, fw * rect.w, fh * rect.h, 0, 0, canvasEl.width, canvasEl.height);
    }
    var lastCopyAt = 0;
    function drawCopy() {
      var nowMs = performance.now();
      var draggingNow = startY !== null || cStartY !== null;
      if (nowMs - lastCopyAt < (draggingNow ? (coarseV ? 120 : 100) : (coarseV ? 66 : 33))) return;
      lastCopyAt = nowMs;
      drawCopyRegion(copyCtx, cardCopyCanvas, cardElCopy, 28);
      btnCopies.forEach(function (b) { drawCopyRegion(b.ctx2, b.canvas, b.btn, 14); });
    }
    sizeCopies();
    (function copyLoop() { drawCopy(); window.requestAnimationFrame(copyLoop); })();
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        sizeCopies();
        var nv = variantNow();
        if (nv !== curVariant) {
          curVariant = nv;
          applyPoster();
          if (amvArmed && amvVideo) {
            if (amvOn) hideAmv();
            amvVideo.poster = "/assets/hub/flux-amv-poster-" + curVariant + ".webp";
            amvVideo.src = amvSrcNow();
            amvVideo.load();
          }
          if (videoEnabled) {
            fluxVideo.classList.remove("on");
            fluxVideo.src = "/assets/hub/flux-" + curVariant + (webmOK ? ".webm" : ".mp4");
            var pr2 = fluxVideo.play();
            if (pr2 && pr2.catch) pr2.catch(function () {});
          }
        }
      }, 250);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { fluxVideo.pause(); if (amvVideo) amvVideo.pause(); return; }
      if (!videoEnabled) return;
      var target = amvOn ? amvVideo : fluxVideo;
      var pr3 = target.play();
      if (pr3 && pr3.catch) pr3.catch(function () {});
    });
  } else {
    loaderFluxDone();
  }
  } catch (e) { loaderFluxDone(); }
  var typoRotator = document.getElementById("typoRotator");
  if (typoRotator && !reduceMotion) {

    window.setInterval(function () {
      if (document.hidden) return;
      if (!typoRevealed) return;
      typoIdx = (typoIdx + 1) % typoWords.length;
      typoRotator.classList.remove("typo-flip");
      void typoRotator.offsetWidth;
      typoRotator.textContent = typoWords[typoIdx];
      typoRotator.classList.add("typo-flip");
    }, 3400);
  }

  /* gyro (produção, feature aprovada): inclina card + parallax, só transform.
     android liga direto, sem permissão; ios fica fora (decisão minha, sem aviso nativo).
     brave bloqueia sensor -> fallback deslizando o dedo.
     ?debug=1&gyro=1 = diag na tela (só o overlay é diagnóstico, o gyro não).
     sem gate pointer:coarse (modo desktop reporta fine e não registrava)
     e perspective() no transform, senão o rotate some. */
  try { (function initGyro() {
    var gyroDiag = dbgOn && /[?&]gyro=1(?:&|#|$)/.test(location.search + location.hash);
    var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var coarse = window.matchMedia("(pointer: coarse)").matches;
    var diagEl = null, diagState = {
      events: 0, nullEvents: 0, beta: null, gamma: null, alpha: null,
      baseBeta: null, baseGamma: null, dx: 0, dy: 0,
      sensorAlive: false, fallbackOn: false, attached: false
    };
    var diagLastAt = 0;
    function screenAngle() {
      if (screen.orientation && typeof screen.orientation.angle === "number") return screen.orientation.angle;
      if (typeof window.orientation === "number") return window.orientation;
      return 0;
    }
    function paintDiag(extra) {
      if (!gyroDiag) return;
      var nowD = performance.now();
      if (!extra && nowD - diagLastAt < 250) return;
      diagLastAt = nowD;
      if (!diagEl) {
        diagEl = document.createElement("pre");
        diagEl.id = "gyrodiag";
        document.body.appendChild(diagEl);
      }
      function fmt(v) { return v === null || v === undefined ? "null" : Number(v).toFixed(1); }
      diagEl.textContent =
        "gyro diag (?gyro=1)\n" +
        "isIOS=" + isIOS + " coarse=" + coarse + " reduceMotion=" + reduceMotion + "\n" +
        "DeviceOrientationEvent=" + !!window.DeviceOrientationEvent +
        " requestPermission=" + !!(window.DeviceOrientationEvent && window.DeviceOrientationEvent.requestPermission) + " (não chamado)\n" +
        "listener=" + diagState.attached + " sensorAlive=" + diagState.sensorAlive +
        " fallback=" + diagState.fallbackOn + "\n" +
        "eventos=" + diagState.events + " nulos=" + diagState.nullEvents + "\n" +
        "beta=" + fmt(diagState.beta) + " gamma=" + fmt(diagState.gamma) + " alpha=" + fmt(diagState.alpha) + "\n" +
        "base beta=" + fmt(diagState.baseBeta) + " gamma=" + fmt(diagState.baseGamma) +
        " dx=" + fmt(diagState.dx) + " dy=" + fmt(diagState.dy) + "\n" +
        "anguloTela=" + screenAngle() + "\n" +
        "alvo rotateX=" + tgtX.toFixed(2) + " rotateY=" + tgtY.toFixed(2) +
        " atual X=" + curX.toFixed(2) + " Y=" + curY.toFixed(2) +
        (extra ? "\n" + extra : "");
    }
    var gyroCard = document.getElementById("card");
    var gyroBg = document.querySelector(".bg");
    var baseBeta = null, baseGamma = null;
    var tgtX = 0, tgtY = 0, curX = 0, curY = 0, gyroRaf = null, attached = false;
    var sensorAlive = false, fallbackOn = false, fallbackTimer = null;
    var nullStreak = 0, baseSetAt = 0, lastAngle = null, lastPaintAt = 0, activePid = null;
    function clamp(v, m) { return v < -m ? -m : (v > m ? m : v); }
    if (!gyroCard) { paintDiag("sem #card"); return; }
    // ios fora: sem sensor, sem fallback, sem aviso
    if (isIOS) { paintDiag("iOS: giroscópio desligado por decisão, sem aviso"); return; }
    if (reduceMotion && !gyroDiag) return;
    function paintGyro(now) {
      gyroRaf = null;
      var dt = lastPaintAt ? Math.min(64, Math.max(1, (now || performance.now()) - lastPaintAt)) : 16.7;
      lastPaintAt = now || performance.now();
      var k = 1 - Math.pow(1 - 0.12, dt / 16.7);
      curX += (tgtX - curX) * k;
      curY += (tgtY - curY) * k;
      if (Math.abs(tgtX - curX) < 0.01) curX = tgtX;
      if (Math.abs(tgtY - curY) < 0.01) curY = tgtY;
      if (!reduceMotion) {
        tiltCurX = curX;
        tiltCurY = curY;
        // perspective aqui mesmo, o da .stage não chega no card
        gyroCard.style.setProperty("transform",
          "perspective(900px) rotateX(" + curX.toFixed(2) + "deg) rotateY(" + curY.toFixed(2) + "deg)", "important");
        if (gyroBg) gyroBg.style.transform =
          "scale(1.06) translate3d(" + (-curY * 1.3).toFixed(1) + "px," + (curX * 1.3).toFixed(1) + "px,0)";
        paintLain();
      }
      paintDiag(reduceMotion ? "reduceMotion: sensor lido, sem animar" : "");
      if (curX !== tgtX || curY !== tgtY) gyroRaf = requestAnimationFrame(paintGyro);
    }
    function queueGyro() { if (Math.abs(tgtX - curX) < 0.005 && Math.abs(tgtY - curY) < 0.005) return; if (!gyroRaf) gyroRaf = requestAnimationFrame(paintGyro); }
    /* sem sensor (brave manda beta/gamma null): deslizar o dedo inclina.
       pausa no arrasto, solta = volta ao neutro. sensor acordou, ele assume. */
    function onPointerParallax(e) {
      if (sensorAlive) return;
      if (e.pointerType && e.pointerType !== "touch" && e.pointerType !== "pen") return;
      if (activePid === null) activePid = e.pointerId;
      if (e.pointerId !== activePid) return;
      if (e.target && e.target.closest && e.target.closest("a, button, input")) return;
      if (startY !== null || cStartY !== null) return;
      var nx = (e.clientX / window.innerWidth - 0.5) * 2;
      var ny = (e.clientY / window.innerHeight - 0.5) * 2;
      tgtY = clamp(nx, 1) * 5;
      tgtX = -clamp(ny, 1) * 4;
      queueGyro();
    }
    function resetParallax(e) {
      if (e && activePid !== null && e.pointerId !== activePid) return;
      activePid = null;
      if (sensorAlive) return;
      tgtX = 0; tgtY = 0;
      queueGyro();
    }
    function enableFallback() {
      if (fallbackOn || sensorAlive) return;
      // fallback só no touch; desktop é hover, senão brigam pelo transform
      if (!coarse) { paintDiag("sensor mudo e pointer fine: sem fallback"); return; }
      fallbackOn = true;
      diagState.fallbackOn = true;
      document.body.classList.add("gyro-on");
      window.addEventListener("pointermove", onPointerParallax, { passive: true });
      window.addEventListener("pointerup", resetParallax, { passive: true });
      window.addEventListener("pointercancel", resetParallax, { passive: true });
      document.addEventListener("visibilitychange", function () { if (document.hidden) resetParallax(); });
    }
    function onOrient(e) {
      diagState.events++;
      diagState.beta = e.beta; diagState.gamma = e.gamma; diagState.alpha = e.alpha;
      if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) {
        diagState.nullEvents++;
        nullStreak++;
        if (nullStreak >= 30 && sensorAlive) {
          sensorAlive = false; gyroSensorAlive = false; diagState.sensorAlive = false;
          tgtX = 0; tgtY = 0; queueGyro();
          document.body.classList.remove("gyro-on");
        }
        paintDiag("evento com beta/gamma nulos (sensor bloqueado no navegador)");
        enableFallback();
        return;
      }
      nullStreak = 0;
      if (!sensorAlive) {
        sensorAlive = true; gyroSensorAlive = true;
        diagState.sensorAlive = true;
        document.body.classList.add("gyro-on");
        if (fallbackTimer) { window.clearTimeout(fallbackTimer); fallbackTimer = null; }
      }
      var angNow = screenAngle();
      if (lastAngle !== null && angNow !== lastAngle) { baseBeta = null; baseGamma = null; tgtX = 0; tgtY = 0; }
      lastAngle = angNow;
      if (baseBeta === null) {
        baseBeta = e.beta; baseGamma = e.gamma; baseSetAt = performance.now();
        diagState.baseBeta = baseBeta; diagState.baseGamma = baseGamma;
        paintDiag("neutro definido na primeira leitura");
        return;
      }
      function wrapDelta(d) { while (d > 180) d -= 360; while (d < -180) d += 360; return d; }
      var dBeta = wrapDelta(e.beta - baseBeta);
      var dGamma = wrapDelta(e.gamma - baseGamma);
      /* primeira leitura em pose extrema saturava o delta (parecia morto).
         passou de 28°, neutro desliza pra pose atual. */
      if (performance.now() - baseSetAt < 3000) {
        if (Math.abs(dBeta) > 28) { baseBeta += dBeta * 0.04; dBeta = wrapDelta(e.beta - baseBeta); }
        if (Math.abs(dGamma) > 28) { baseGamma += dGamma * 0.04; dGamma = wrapDelta(e.gamma - baseGamma); }
      }
      diagState.baseBeta = baseBeta; diagState.baseGamma = baseGamma;
      var angle = screenAngle();
      var dx, dy;
      if (angle === 90) { dx = -dBeta; dy = dGamma; }
      else if (angle === -90 || angle === 270) { dx = dBeta; dy = -dGamma; }
      else if (angle === 180 || angle === -180) { dx = -dGamma; dy = -dBeta; }
      else { dx = dGamma; dy = dBeta; }
      if (Math.abs(dx) < 0.4) dx = 0;
      if (Math.abs(dy) < 0.4) dy = 0;
      diagState.dx = dx; diagState.dy = dy;
      if (startY !== null || cStartY !== null) { paintDiag("arrastando: alvo congelado"); return; }
      // teto em 18° de aparelho
      tgtY = clamp(dx, 18) / 18 * 7;
      tgtX = -clamp(dy, 18) / 18 * 5.5;
      queueGyro();
    }
    function attachGyro() {
      if (attached) return;
      attached = true;
      diagState.attached = true;
      window.addEventListener("deviceorientation", onOrient, { passive: true });
      window.addEventListener("orientationchange", function () { baseBeta = null; baseGamma = null; tgtX = 0; tgtY = 0; lastAngle = null; queueGyro(); });
      window.addEventListener("pageshow", function (e) {
        if (e.persisted) { baseBeta = null; baseGamma = null; tgtX = 0; tgtY = 0; lastAngle = null; queueGyro(); }
      });
      paintDiag("listener deviceorientation registrado");
    }
    /* android liga direto, não chama requestPermission (isso é do ios,
       que já saiu). sem gate coarse: modo desktop reporta fine. */
    if (window.DeviceOrientationEvent) attachGyro();
    else { paintDiag("sem DeviceOrientationEvent neste navegador"); enableFallback(); }
    // sensor mudo -> fallback por toque
    fallbackTimer = window.setTimeout(function () {
      if (!sensorAlive) paintDiag("1,5s sem leitura válida do sensor");
      enableFallback();
    }, 1500);
    paintDiag("init");
  })(); } catch (e) {}

  var card = document.getElementById("card");
  if (
    card &&
    !reduceMotion &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    var rafId = null;
    var targetX = 0;
    var targetY = 0;
    var tiltResetTimer = null;
    var tiltRect = null;

    function applyTilt() {
      rafId = null;
      tiltCurX = targetX;
      tiltCurY = targetY;
      card.style.setProperty(
        "transform",
        "rotateX(" + targetX.toFixed(2) + "deg) rotateY(" + targetY.toFixed(2) + "deg)",
        "important"
      );
      paintLain();
    }

    function queueTilt() {
      if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
    }

    function resetTilt() {
      targetX = 0;
      targetY = 0;
      tiltRect = null;
      if (lainStage) lainStage.classList.remove("dragging");
      queueTilt();
      if (tiltResetTimer) window.clearTimeout(tiltResetTimer);
      tiltResetTimer = window.setTimeout(function () {
        tiltResetTimer = null;
        if (!gyroSensorAlive && targetX === 0 && targetY === 0) card.style.removeProperty("transform");
      }, 180);
    }

    card.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (gyroSensorAlive) return;
      if (startY !== null || cStartY !== null) return;
      if (tiltResetTimer) { window.clearTimeout(tiltResetTimer); tiltResetTimer = null; }
      if (lainStage) lainStage.classList.add("dragging");
      if (!tiltRect) tiltRect = card.getBoundingClientRect();
      var rect = tiltRect;
      var px = (e.clientX - rect.left) / rect.width - 0.5;
      var py = (e.clientY - rect.top) / rect.height - 0.5;
      targetY = px * 28;
      targetX = -py * 22;
      queueTilt();
    }, { passive: true });

    card.addEventListener("pointerleave", resetTilt);
    window.addEventListener("resize", function () { tiltRect = null; }, { passive: true });
  }
})();
