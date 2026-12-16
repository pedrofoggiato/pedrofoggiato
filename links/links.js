(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- player (opt-in, preload desligado no HTML) ---------- */
  var audio = document.getElementById("track");
  var playBtn = document.getElementById("playBtn");
  var iconPlay = document.getElementById("iconPlay");
  var iconPause = document.getElementById("iconPause");
  var seek = document.getElementById("seek");
  var tCurrent = document.getElementById("tCurrent");
  var tDuration = document.getElementById("tDuration");
  var errorBox = document.getElementById("playerError");

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function setPlaying(playing) {
    document.body.classList.toggle("playing", playing);
    iconPlay.hidden = playing;
    iconPause.hidden = !playing;
    playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    playBtn.setAttribute(
      "aria-label",
      playing
        ? "Pausar trecho de provavelmente — memórias corrompidas"
        : "Tocar trecho de provavelmente — memórias corrompidas"
    );
  }

  function paintProgress() {
    var dur = audio.duration || 0;
    var pct = dur > 0 ? (audio.currentTime / dur) * 100 : 0;
    seek.style.setProperty("--fill", pct + "%");
    tCurrent.textContent = fmt(audio.currentTime);
  }

  if (audio && playBtn) {
    playBtn.addEventListener("click", function () {
      if (audio.paused) {
        errorBox.hidden = true;
        var p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {
            setPlaying(false);
            errorBox.hidden = false;
          });
        }
      } else {
        audio.pause();
      }
    });

    audio.addEventListener("play", function () { setPlaying(true); });
    audio.addEventListener("pause", function () { setPlaying(false); });
    audio.addEventListener("ended", function () {
      setPlaying(false);
      audio.currentTime = 0;
      seek.value = 0;
      paintProgress();
    });
    audio.addEventListener("loadedmetadata", function () {
      seek.max = audio.duration || 35;
      tDuration.textContent = fmt(audio.duration);
      paintProgress();
    });
    audio.addEventListener("timeupdate", paintProgress);
    audio.addEventListener("error", function () {
      setPlaying(false);
      errorBox.hidden = false;
    });

    seek.addEventListener("input", function () {
      var dur = audio.duration || 0;
      if (dur > 0) audio.currentTime = Number(seek.value);
      paintProgress();
    });

    paintProgress();
  }

  /* ---------- tilt leve do card (só desktop, mouse fino) ---------- */
  var card = document.getElementById("card");
  if (
    card &&
    !reduceMotion &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    var rafId = null;
    var targetX = 0;
    var targetY = 0;

    function applyTilt() {
      rafId = null;
      card.style.setProperty(
        "transform",
        "rotateX(" + targetX.toFixed(2) + "deg) rotateY(" + targetY.toFixed(2) + "deg)",
        "important"
      );
    }

    card.addEventListener("pointermove", function (e) {
      if (window.innerWidth < 820) return;
      var rect = card.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width - 0.5;
      var py = (e.clientY - rect.top) / rect.height - 0.5;
      targetY = px * 5;   // máx ~2.5deg para cada lado
      targetX = -py * 4;  // máx ~2deg
      if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
    });

    card.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
      window.setTimeout(function () {
        card.style.removeProperty("transform");
      }, 180);
    });
  }
})();
