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
  if (window.__bioFailsafe) { window.clearTimeout(window.__bioFailsafe); window.__bioFailsafe = null; }
  var bioVer = "";
  try { bioVer = window.getComputedStyle(document.documentElement).getPropertyValue("--bio-v").replace(/\s+/g, ""); } catch (e) {}
  // versão esperada vem do próprio <script src="...?v=N">: nunca hardcoded,
  // senão um bump de cache-bust liga o fail-open e a página abre já aberta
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
  var startY = null;
  var cStartY = null;
  var playPending = false;
  // modo de avaliação visual (só bio-teste): ?buffering=1 força o estado
  // loading do player de forma estável, sem baixar nem tocar áudio.
  // Persiste até recarregar sem o parâmetro; arrastar continua normal.
  var forceBuffering = /\/bio-teste\//.test(location.pathname) && /[?&]buffering=1(?:&|#|$)/.test(location.search + location.hash);
  var typoWords = ["NO RACE", "NO NATION", "WEIRD", "NAVI", "PROTOCOL 7"];
  var typoIdx = 0;
  var typoRevealed = false;

  // tela de entrada: sai quando tudo que importa está pronto (áudio incluso); timer é só seguro
  var loaderEl = document.getElementById("loader");
  var loaderT0 = performance.now();
  var loaderGone = false;
  var dragLockUntil = 0;
  var lDom = document.readyState !== "loading";
  var lFonts = !(document.fonts && document.fonts.ready);
  var lFlux = false;
  var lAvatar = false;
  var lLain = false;
  var lAudio = false;
  var opusDropped = false;
  var audioWarm = false;
  // um dono só pro download: nunca recarrega por cima de play pendente ou playback
  function ensureLoaded(force) {
    if (forceBuffering) return; // avaliação visual: nem baixa o áudio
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
  function loaderCheck() { if (lDom && lFonts && lFlux && lAvatar && lLain) hideLoader(); }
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
    function setLain() { if (lLain) return; lLain = true; loaderCheck(); }
    var lainImgL = document.querySelector(".lain-1");
    if (lainImgL && lainImgL.decode) { try { lainImgL.decode().then(setLain, setLain); } catch (e) { setLain(); } window.setTimeout(setLain, 1200); }
    else setLain();
    if (!document.getElementById("fluxBg")) loaderFluxDone();
    if (!window.WebGLRenderingContext) loaderFluxDone();
    // áudio fora do gate: loader é só visual, download acontece em idle/gesto
    var a0 = document.getElementById("track");
    if (a0) {
      // gate de codec ANTES de qualquer download: sem suporte a ogg/opus, nem busca
      var preOpus = a0.querySelector('source[src$=".opus"]');
      if (preOpus && a0.canPlayType('audio/ogg; codecs="opus"') === "") {
        removeEl(preOpus);
        opusDropped = true;
      }
    }
    lAudio = true;
    window.setTimeout(hideLoader, 1200);
    loaderCheck();
  }

  if (reduceMotion) {
    console.log("%c" + eggText, "color:#1a2ffb;font-family:monospace;font-size:11px;line-height:1.3");
  } else {
    /* rainbow animado: redesenha com o hue girando por ~3,6s e para no gradiente final */
    var eggHue = 0;
    var eggTicks = 0;
    var eggTimer = window.setInterval(function () {
      eggHue = (eggHue + 18) % 360;
      eggTicks++;
      console.clear();
      console.log(
        "%c" + eggText,
        "color:transparent;background:linear-gradient(90deg,hsl(" + eggHue + ",100%,72%),hsl(" + ((eggHue + 70) % 360) + ",100%,72%),hsl(" + ((eggHue + 140) % 360) + ",100%,72%));-webkit-background-clip:text;background-clip:text;font-family:monospace;font-size:11px;line-height:1.3"
      );
      if (eggTicks >= 40) window.clearInterval(eggTimer);
    }, 90);
  }

  var copyYear = document.getElementById("copyYear");
  if (copyYear) copyYear.textContent = String(new Date().getFullYear());

  var audio = document.getElementById("track");
  var playBtn = document.getElementById("playBtn");
  var iconPlay = document.getElementById("iconPlay");
  var iconPause = document.getElementById("iconPause");
  var seek = document.getElementById("seek");
  var tCurrent = document.getElementById("tCurrent");
  var tDuration = document.getElementById("tDuration");
  var errorBox = document.getElementById("playerError");
  var playerEl = document.querySelector(".player");

  // telemetria temporária: só com ?debug na URL, pro log voltar do aparelho de quem testou
  var dbgOn = /[?&]debug/.test(location.search);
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

  // máquina de estados: intenção (wantPlay) separada do fato (playerState).
  // "tocando" só nasce no evento playing; waiting/stalled derrubam pra loading.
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
        bufferNote.hidden = false; // avaliação: microtexto visível de imediato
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
    if (forceBuffering) next = "loading"; // estado forçado até recarregar
    if (playerState === next) { renderPlayer(); return; }
    playerState = next;
    dbg("state=" + next + (why ? " (" + why + ")" : ""));
    renderPlayer();
  }
  function setLoading(on) {
    if (on) setPlayerState("loading", "setLoading");
    else if (playerState === "loading") setPlayerState("ready", "setLoading off");
  }
  function setPlaying(playing) {
    // compat: só o evento playing pode ligar; desligar vira paused
    if (playing) setPlayerState("playing", "setPlaying");
    else if (playerState === "playing" || playerState === "loading") setPlayerState("paused", "setPlaying off");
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
    // fade-in escondido só congela (sem salto de volume); fade-out conclui e pausa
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
    if (document.hidden) finishFadeNow();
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
    // só recarrega se o recurso corrente ainda é o opus; se o UA já avançou, não briga com ele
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
      // navegador barrou: convida o toque, sem fingir erro nem loading eterno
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
  var lastProgressAt = 0;
  var lastProgressTime = -1;
  function clearWatchdog() { if (watchdogTimer) { window.clearTimeout(watchdogTimer); watchdogTimer = null; } if (playTimeout) { window.clearTimeout(playTimeout); playTimeout = null; } }
  function armWatchdog(gen) {
    clearWatchdog();
    lastProgressAt = performance.now();
    if (audio) lastProgressTime = audio.currentTime;
    watchdogTimer = window.setTimeout(function () {
      watchdogTimer = null;
      if (gen !== undefined && gen !== playGen) return;
      if (opened && wantPlay && playerState === "loading" && audio && audio.readyState < 3) {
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
      lastProgressAt = performance.now();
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
      // sem gesto e elemento travado: chamar play() só rejeita; convida o toque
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
      // ligou sem intenção (fechado ou pause intencional): desliga na hora, mas o download continua vivo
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
        // pausa do sistema não mata a intenção: convida o toque e mantém retry vivo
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

    // volume nasce recolhido (só o ícone); ícone/outside alterna a barrinha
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
      // landscape e portrait mobile: filha do body, fixa na borda da
      // tela, fora da stack que se move ao abrir/fechar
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
    /* landscape: dois painéis lado a lado, arraste pro lado (direção do
       Pedro). Portrait segue arraste pra baixo, sem mudança. */
    function isLandscape() { return landscapeMQ.matches; }
    /* geometria landscape cacheada: medir em applyTuck/resize/toque,
       nunca ler layout a cada frame do arraste/tease (portrait já faz
       isso com dragLeak0; aqui é o equivalente no eixo X) */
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
      // fechado: card de trás completo atrás do esquerdo, faixa de
      // vidro de 64px à direita (card inteiro, oclusão por z-index)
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
      // 0 explícito: limpar o inline ressuscitaria o translate do CSS
      // fechado e a stack pularia de volta segurando o arraste no fim
      stackEl.style.transform = "translateX(" + v + "px)";
    }
    /* um lugar só sincroniza o entorno do painel no landscape:
       conteúdo revelando, hint acompanhando, barrinha na borda do
       painel e a Lain andando pra faixa da direita. p: 0 fechado,
       1 aberto. No tease, hint/Lain andam com o pulso (Lain a 0.35,
       mesmo fator do portrait) sem revelar conteúdo fatiado. */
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
      /* Lain acompanha o gesto: fechado ela fica mais pra esquerda,
         perto da fresta; conforme arrasta/abre, anda pra direita até
         a extremidade (o lugar devido dela), sem sair da base.
         No tease ela respira junto, a 0.35 do pulso. */
      if (lainStage) {
        var lainTravel = Math.min(64, Math.max(40, stackWPx * 0.07));
        lainStage.style.setProperty("--lain-x",
          (-lainTravel * (1 - p) + (lainTeasePx || 0) * 0.35).toFixed(1) + "px");
        paintLain();
      }
    }
    /* mesma curva das transições CSS do painel/stack: sem isso a
       barrinha atrasava até ~60px da borda no meio do abrir/fechar */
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
    /* landscape: o painel direito (53%) é mais largo que o esquerdo (45%),
       então escondido atrás dele vazava pela esquerda do card. O clip
       esquerdo esconde tudo que está atrás do card e deixa só a fresta
       intencional à direita; conforme o painel desliza pra fora, o clip
       relaxa até sumir no aberto. shiftPx = translateX atual do painel. */
    function landscapeClip(shiftPx) {
      /* sem clip: card de trás completo, quem oclui é o card da
         frente (z-index). Conteúdo fechado é opacity 0. */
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
    /* landscape: o enter-sheet (hint "arraste pro lado") sai de dentro do
       painel escondido e vira filho da stack — dentro do painel, o
       clip-path que o esconde cortava o hint junto e ele não aparecia.
       Portrait: volta pra dentro do under-card, como sempre foi. */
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
      if (sheet && sheet.offsetHeight > 0 && !sheet.classList.contains("prompt-hide")) sheet.dataset.h = String(sheet.offsetHeight);
      if (isLandscape()) { ch.style.top = ""; return; }
      var sheetH = Number(sheet && sheet.dataset.h) || (sheet ? sheet.offsetHeight : 0);
      if (opened) ch.style.top = (underCard.offsetTop + underCard.offsetHeight - sheetH - 10) + "px";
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
        // click do enterBtn chegando depois do arraste vira retry em gesto forte
        if (!skipPlay && audio && audio.paused && wantPlay) attemptPlay(false, true);
        return;
      }
      if (performance.now() < dragLockUntil) return;
      opened = true;
      openedAt = performance.now();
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

    // abre pelo prompt ou pela faixa de baixo do card, sem precisar acertar o ponto
    document.addEventListener("pointerdown", function (e) {
      if (opened || startY !== null) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (performance.now() < dragLockUntil) return;
      var t = e.target;
      var land = isLandscape();
      if (land) {
        if (dragCand) return;
        if (e.clientX < 16 || e.clientX > window.innerWidth - 16) return;
        // seek/volume/play são donos do gesto; o resto do card,
        // inclusive sociais, vira candidato (clique se soltar no slop)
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
        // landscape: arrasta pro lado a partir do painel esquerdo ou da fresta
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
        return;
      }
      dragDy = Math.max(0, Math.min(currentTuck + 24, dragPendingY - startY));
      underCard.style.transform = "translateY(" + (-currentTuck + grabBase + dragDy) + "px)";
      if (stackEl) stackEl.style.transform = "translateY(" + (-dragDy / 2) + "px)";
      // clip pela base medida no toque: nada de reler layout a cada frame
      setClip(dragLeak0 - dragDy);
      setLainShift(dragDy * 0.35);
    }
    window.addEventListener("pointermove", function (e) {
      if (dragCand && dragCand.mode === "open" && !dragCand.promoted && e.pointerId === dragCand.pid && !opened) {
        var cdx = e.clientX - dragCand.x, cdy = e.clientY - dragCand.y;
        if (cdx > DRAG_SLOP && cdx > Math.abs(cdy)) {
          // promove uma vez só, com a origem no toque inicial:
          // sem isso cada move resetava startX e o painel não seguia o dedo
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
          // gesto roubado pelo navegador não conta pra mídia: abre e arma a intenção pro próximo toque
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

    // qualquer toque com o card aberto retenta o play que o navegador barrou,
    // menos nos controles donos do gesto (capa, handle, volume, seek, links)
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
      // não pausa quem ainda está baixando: fechar não pode abortar o download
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
      // fecha pelo handle (área grande) ou pelo topo do undercard, fora dos controles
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
          return;
        }
        cDy = Math.max(-(currentTuck + 24), Math.min(0, closePendingY - cStartY));
        underCard.style.transform = "translateY(" + cDy + "px)";
        if (stackEl) stackEl.style.transform = "translateY(" + (-currentTuck / 2 - cDy / 2) + "px)";
        setClip(closeLeak0 - cDy);
        setLainShift(currentTuck * 0.35 + cDy * 0.35);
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
        if (!opened && !failOpen) { applyTuck(); animateLandscapeAux(0); }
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
        }
      }
    };
    scheduleTease();
    window.__bioReady = true;
  } else {
    window.__bioReady = true;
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
    var raf = null, hovering = false, mx = -9999, my = -9999, frameCount = 0;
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
      if (hovering || introStart !== null || moving > 0) raf = requestAnimationFrame(loop);
      else { raf = null; restore(); }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }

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
    /* nascida ilegível (quadradinhos em loop); clicar nela revela, clicar de novo volta a esconder */
    var rotSquaresTimer = null;
    function applyTypoState() {
      if (!window.matchMedia("(min-width: 821px)").matches) return;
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
    /* mobile: só revela com toque específico no canto inferior esquerdo —
       toque curto, parado, dentro da zoninha do canto. Sem isso, qualquer
       toque/arraste que terminasse na área (220x175, meia altura do
       landscape) ligava o easter egg como se já tivesse clicado. */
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
  var fluxCanvas = document.getElementById("fluxBg");
  var cardCopyCanvas = document.getElementById("cardFluxCopy");
  if (fluxCanvas) {
    // preserveDrawingBuffer: sem ele não dá pra copiar esse canvas depois
    var fgl = null;
    try { fgl = fluxCanvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true }); } catch (e) { fgl = null; }
    if (fgl) {
      var FVS = "attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }";
      var FFS = [
        "precision highp float;",
        "uniform vec2 u_res;",
        "uniform float u_time;",
        "uniform vec2 u_mouse;",
        "uniform float u_mouseOn;",
        "uniform vec2 u_swirl;",
        "uniform float u_swirlAge;",
        "void main(){",
        "  vec2 uv = gl_FragCoord.xy / u_res;",
        "  float aspect = u_res.x / u_res.y;",
        "  vec2 p = vec2(uv.x * aspect, uv.y);",
        "  float t = u_time * 0.35;",
        "  vec2 sp = vec2(u_swirl.x * aspect, u_swirl.y);",
        "  vec2 rel = p - sp;",
        "  float sd = length(rel);",
        "  float swirlAmp = exp(-u_swirlAge * 1.6) * exp(-sd * 3.5);",
        "  float ang = swirlAmp * 2.2 * smoothstep(0.6, 0.0, sd);",
        "  float ca = cos(ang); float sa = sin(ang);",
        "  p = sp + mat2(ca, -sa, sa, ca) * rel;",
        "  vec2 mp = vec2(u_mouse.x * aspect, u_mouse.y);",
        "  vec2 mr = p - mp;",
        "  float md = length(mr);",
        "  p += normalize(mr + vec2(0.0001)) * exp(-md * 4.0) * 0.1 * u_mouseOn;",
        "  float warp = sin(p.y * 3.0 - t * 2.0 + sin(p.x * 4.0 + t * 0.7) * 1.2) * 0.35;",
        "  float x = p.x * 14.0 + warp;",
        "  float line1 = abs(sin(x * 3.14159));",
        "  float dash = 0.55 + 0.45 * sin(p.y * 7.0 - t * 7.0 + sin(x * 1.7));",
        "  float body = pow(1.0 - line1, 3.0) * dash;",
        "  float x2 = p.x * 30.0 - warp * 1.5;",
        "  float body2 = pow(abs(sin(x2 * 3.14159)), 6.0) * 0.35 * (0.5 + 0.5 * sin(p.y * 11.0 - t * 9.0));",
        "  float v = clamp(body + body2, 0.0, 1.0);",
        "  float edgeFade = smoothstep(0.0, 0.18, uv.y) * smoothstep(1.0, 0.82, uv.y);",
        "  vec3 bg = vec3(0.027, 0.043, 0.078);",
        "  vec3 lineCol = vec3(0.80, 0.87, 1.0);",
        "  vec3 col = mix(bg, lineCol, v * 0.5 * edgeFade);",
        "  col += lineCol * pow(v, 3.0) * 0.22 * edgeFade;",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n");

      function fcompile(type, src) {
        var sh = fgl.createShader(type);
        fgl.shaderSource(sh, src);
        fgl.compileShader(sh);
        if (!fgl.getShaderParameter(sh, fgl.COMPILE_STATUS)) dbg("shader falhou");
        return sh;
      }
      var fluxDead = false;
      fluxCanvas.addEventListener("webglcontextlost", function (e) {
        e.preventDefault();
        fluxDead = true;
        fluxCanvas.style.opacity = "0";
        document.body.classList.add("webgl-off");
        loaderFluxDone();
      });
      var fprog = fgl.createProgram();
      fgl.attachShader(fprog, fcompile(fgl.VERTEX_SHADER, FVS));
      fgl.attachShader(fprog, fcompile(fgl.FRAGMENT_SHADER, FFS));
      fgl.linkProgram(fprog);
      if (!fgl.getProgramParameter(fprog, fgl.LINK_STATUS)) {
        document.body.classList.add("webgl-off");
        loaderFluxDone();
        throw new Error("webgl link falhou");
      }
      fgl.useProgram(fprog);

      var fbuf = fgl.createBuffer();
      fgl.bindBuffer(fgl.ARRAY_BUFFER, fbuf);
      fgl.bufferData(fgl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), fgl.STATIC_DRAW);
      var floc = fgl.getAttribLocation(fprog, "a_pos");
      fgl.enableVertexAttribArray(floc);
      fgl.vertexAttribPointer(floc, 2, fgl.FLOAT, false, 0, 0);

      function funi(name) { return fgl.getUniformLocation(fprog, name); }
      var fuRes = funi("u_res"), fuTime = funi("u_time"), fuMouse = funi("u_mouse"),
          fuMouseOn = funi("u_mouseOn"), fuSwirl = funi("u_swirl"), fuSwirlAge = funi("u_swirlAge");
      fgl.uniform1f(fuMouseOn, 0);

      var fMouseX = 0.5, fMouseY = 0.5, fSwirlX = 0.5, fSwirlY = 0.5, fSwirlT0 = -10;
      var copyCtx = cardCopyCanvas ? cardCopyCanvas.getContext("2d") : null;
      var btnCopies = [];
      Array.prototype.forEach.call(document.querySelectorAll(".btn-flux-copy"), function (cv) {
        btnCopies.push({ canvas: cv, ctx2: cv.getContext("2d"), btn: cv.parentNode });
      });
      var cardElCopy = document.getElementById("card");

      var coarsePointer = window.matchMedia("(pointer: coarse)").matches;
      function sizeFlux() {
        var scale = Math.min(window.devicePixelRatio || 1, 1.5) * (coarsePointer ? 0.4 : 0.75);
        fluxCanvas.width = Math.max(2, Math.round(window.innerWidth * scale));
        fluxCanvas.height = Math.max(2, Math.round(window.innerHeight * scale));
        fgl.viewport(0, 0, fluxCanvas.width, fluxCanvas.height);
        fgl.uniform2f(fuRes, fluxCanvas.width, fluxCanvas.height);
        if (cardCopyCanvas && cardElCopy) {
          var cr = cardElCopy.getBoundingClientRect();
          var cs2 = coarsePointer ? 0.75 : Math.min(window.devicePixelRatio || 1, 1);
          cardCopyCanvas.width = Math.max(2, Math.round((cr.width + 56) * cs2));
          cardCopyCanvas.height = Math.max(2, Math.round((cr.height + 56) * cs2));
        }
        btnCopies.forEach(function (b) {
          var br = b.btn.getBoundingClientRect();
          var cs3 = coarsePointer ? 0.75 : Math.min(window.devicePixelRatio || 1, 1);
          b.canvas.width = Math.max(2, Math.round((br.width + 28) * cs3));
          b.canvas.height = Math.max(2, Math.round((br.height + 28) * cs3));
        });
      }
      function drawCopyRegion(ctx2, canvasEl, hostEl, pad) {
        if (!ctx2 || !canvasEl || !hostEl) return;
        var r = hostEl.getBoundingClientRect();
        var sx = ((r.left - pad) / window.innerWidth) * fluxCanvas.width;
        var sy = (1 - (r.bottom + pad) / window.innerHeight) * fluxCanvas.height;
        var sw = ((r.width + pad * 2) / window.innerWidth) * fluxCanvas.width;
        var sh = ((r.height + pad * 2) / window.innerHeight) * fluxCanvas.height;
        ctx2.clearRect(0, 0, canvasEl.width, canvasEl.height);
        ctx2.drawImage(fluxCanvas, sx, sy, sw, sh, 0, 0, canvasEl.width, canvasEl.height);
      }
      var lastCopyAt = 0;
      function drawCopy() {
        // durante o arrasto o fundo descansa: cópia parada não compete com o gesto
        if (startY !== null || cStartY !== null) return;
        // mobile: recortar as cópias a ~15fps já basta, o borrão esconde o passo
        var nowMs = performance.now();
        if (nowMs - lastCopyAt < (coarsePointer ? 66 : 33)) return;
        lastCopyAt = nowMs;
        // mesmo fundo recortado atrás do card; o blur é do css
        drawCopyRegion(copyCtx, cardCopyCanvas, cardElCopy, 28);
        if (opened) btnCopies.forEach(function (b) { drawCopyRegion(b.ctx2, b.canvas, b.btn, 14); });
      }
      function drawFlux(now) {
        loaderFluxDone();
        fgl.uniform1f(fuTime, (now - fluxT0) / 1000);
        fgl.uniform2f(fuMouse, fMouseX, fMouseY);
        fgl.uniform2f(fuSwirl, fSwirlX, fSwirlY);
        fgl.uniform1f(fuSwirlAge, (now - fSwirlT0) / 1000);
        fgl.drawArrays(fgl.TRIANGLES, 0, 3);
        drawCopy();
      }

      sizeFlux();
      var fluxT0 = performance.now();
      if (reduceMotion) {
        fSwirlT0 = fluxT0;
        drawFlux(fluxT0 + 2000);
      } else {
        var fluxLastDraw = 0;
        (function fluxLoop(now) {
          if (fluxDead) return;
          var draggingNow = startY !== null || cStartY !== null || document.body.classList.contains("teasing");
          if (draggingNow) {
            if (now - fluxLastDraw >= 100) { fluxLastDraw = now; drawFlux(now); }
          } else if (!coarsePointer || now - fluxLastDraw >= 33) {
            // mobile: ~30fps já basta pras linhas, metade do custo
            fluxLastDraw = now;
            drawFlux(now);
          }
          requestAnimationFrame(fluxLoop);
        })(fluxT0);
      }
      // fundo não reage a dedo: toque é só pro arraste dos cards
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        fMouseX = e.clientX / window.innerWidth;
        fMouseY = 1 - e.clientY / window.innerHeight;
        fgl.uniform1f(fuMouseOn, 1);
      }, { passive: true });
      window.addEventListener("pointerdown", function (e) {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        fSwirlX = e.clientX / window.innerWidth;
        fSwirlY = 1 - e.clientY / window.innerHeight;
        fSwirlT0 = performance.now();
      });
      var fluxResizeRaf = null;
      window.addEventListener("resize", function () {
        if (fluxResizeRaf) return;
        fluxResizeRaf = requestAnimationFrame(function () {
          fluxResizeRaf = null;
          sizeFlux();
          if (reduceMotion && !fluxDead) drawFlux(performance.now());
        });
      });
    } else {
      document.body.classList.add("webgl-off");
      loaderFluxDone();
    }
  }

  } catch (e) { document.body.classList.add("webgl-off"); loaderFluxDone(); }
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


  /* giroscópio (só bio-teste): inclinação do card + parallax do fundo,
     só transform — nenhum blur recalculado por movimento.
     Android/Chromium: deviceorientation direto, sem requestPermission.
     iPhone/iOS: decisão do Pedro — nem pede permissão nem ativa, pra não
     aparecer o aviso nativo; a página funciona igual, só sem inclinar.
     Brave Android bloqueia sensores por padrão (evento com valores nulos):
     aí entra fallback de parallax pelo dedo/mouse deslizando.
     ?gyro=1 mostra diagnóstico na tela (beta/gamma, contagem de eventos,
     gates) pra confirmar se o sensor chega no aparelho.
     Correções v9 (não funcionava nem em Chromium Android): sem gate de
     pointer:coarse pro sensor (navegador em modo desktop/tablet reporta
     pointer:fine e o listener nem registrava), perspective() no próprio
     transform (o perspective da .stage não alcança o card dentro da
     .stack — rotate sem perspectiva quase não se percebe), amplitude
     maior e neutro que se recentra se a primeira leitura foi numa pose
     extrema (delta saturado parecia sensor morto). */
  try { (function initGyro() {
    var gyroDiag = /[?&]gyro=1(?:&|#|$)/.test(location.search + location.hash);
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
    // iOS pede permissão nativa: fora, nem sensor nem fallback nem aviso.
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
        // perspective() aqui: o da .stage não alcança o card (neto dela,
        // dentro da .stack) e rotate ortográfico quase não se percebe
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
    /* Fallback (Brave Android bloqueia sensores de movimento por padrão e
       entrega deviceorientation com beta/gamma nulos, sem aviso): se o
       sensor não responder, o dedo/mouse deslizando inclina o card de
       leve. Pausa durante o arrasto de abrir/fechar e volta ao neutro
       ao soltar. Se um dia o sensor acordar, ele assume e o fallback sai. */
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
      // fallback por toque só em pointer coarse; no desktop quem manda
      // no tilt é o hover, e os dois brigariam pelo transform do card
      if (!coarse) { paintDiag("sensor mudo e pointer fine: sem fallback"); return; }
      fallbackOn = true;
      diagState.fallbackOn = true;
      document.body.classList.add("gyro-on");
      window.addEventListener("pointermove", onPointerParallax, { passive: true });
      window.addEventListener("pointerup", resetParallax, { passive: true });
      window.addEventListener("pointercancel", resetParallax, { passive: true });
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
      /* Pose extrema na primeira leitura (celular deitado, pegando o
         aparelho) saturava o delta e inclinar não mudava nada — parecia
         sensor morto. Se o delta passa de 28°, o neutro desliza devagar
         pra pose atual e o movimento volta a responder. */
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
      // amplitude perceptível mas elegante: 18° de aparelho = teto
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
    /* Android/Chromium não pede permissão: liga direto mesmo se o
       navegador expuser requestPermission (não chama — quem pede é só o
       iOS, que já saiu acima). Sem gate de pointer:coarse: em modo
       desktop/tablet o Chromium reporta pointer:fine e o listener nem
       registrava. */
    if (window.DeviceOrientationEvent) attachGyro();
    else { paintDiag("sem DeviceOrientationEvent neste navegador"); enableFallback(); }
    // sensor mudo (Brave com sensores bloqueados) -> fallback por toque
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
