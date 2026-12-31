// Phonograph OST Player — E. M. Holloway (1816)
// Native HTML5 Audio · Lockscreen MediaSession · Hash Deep-Links · Keyboard Shortcuts
(function () {
  const TRACKS = Array.isArray(window.EMH_TRACKS) ? window.EMH_TRACKS : [];
  const ACTS = Array.isArray(window.EMH_ACTS) ? window.EMH_ACTS : [];
  const I18N = window.EMH_I18N;

  const LS_TRACK = "emh_last_track";
  const LS_MODE = "emh_mode";
  const MODES = ["order", "repeat", "shuffle"];

  const ICON_PLAY =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5z"/></svg>';
  const ICON_PAUSE =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7V5zm6 0h4v14h-4V5z"/></svg>';

  function initPlayer() {
    const audio = document.getElementById("audioEl");
    if (!audio || TRACKS.length === 0) return;

    const stage = document.getElementById("playerStage");
    const nowAct = document.getElementById("nowAct");
    const nowTitle = document.getElementById("nowTitle");
    const nowSub = document.getElementById("nowSub");
    const seekSlider = document.getElementById("seekSlider");
    const currentTimeEl = document.getElementById("currentTime");
    const totalTimeEl = document.getElementById("totalTime");
    const playBtn = document.getElementById("playBtn");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const modeBtn = document.getElementById("modeBtn");
    const modeLabel = document.getElementById("modeLabel");
    const copyBtn = document.getElementById("copyBtn");
    const volSlider = document.getElementById("volSlider");
    const statusLine = document.getElementById("statusLine");
    const actTabs = document.getElementById("actTabs");
    const tracklistEl = document.getElementById("tracklist");
    const miniBar = document.getElementById("miniBar");
    const miniJump = document.getElementById("miniJump");
    const miniNum = document.getElementById("miniNum");
    const miniTitle = document.getElementById("miniTitle");
    const miniPlayBtn = document.getElementById("miniPlayBtn");
    const miniNextBtn = document.getElementById("miniNextBtn");
    const toastEl = document.getElementById("toast");

    let activeAct = "ALL";
    let currentIndex = 0;
    let mode = "order";
    let isSeeking = false;
    let toastTimer = null;
    let hasError = false;

    try {
      const savedMode = localStorage.getItem(LS_MODE);
      if (MODES.includes(savedMode)) mode = savedMode;
    } catch (_) {}

    function lang() {
      return I18N.getLang();
    }

    function t(key) {
      return I18N.dict(lang())[key] || "";
    }

    function actLabelById(actId) {
      const found = ACTS.find((a) => a.id === actId);
      return found ? found.label[lang()] : "";
    }

    function parseHashTrackIndex() {
      const raw = (location.hash || "").replace(/^#/, "").trim();
      if (!raw) return -1;
      const m = raw.match(/^(?:track=)?(\d{1,2})$/i);
      if (!m) return -1;
      const padded = m[1].padStart(2, "0");
      return TRACKS.findIndex((tr) => tr.id === padded);
    }

    function initialTrackIndex() {
      const fromHash = parseHashTrackIndex();
      if (fromHash >= 0) return fromHash;
      try {
        const savedId = localStorage.getItem(LS_TRACK);
        const idx = TRACKS.findIndex((tr) => tr.id === savedId);
        if (idx >= 0) return idx;
      } catch (_) {}
      return 0;
    }

    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add("is-open");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove("is-open"), 1900);
    }

    function setStatus(msg, isErr = false) {
      hasError = isErr;
      statusLine.textContent = msg;
      statusLine.classList.toggle("is-error", isErr);
    }

    function updateSeekVisual(ratio) {
      const pct = Math.max(0, Math.min(100, ratio * 100));
      seekSlider.style.setProperty("--progress", `${pct.toFixed(2)}%`);
    }

    function syncPlayButtons(playing) {
      const label = playing ? t("pauseLabel") : t("playLabel");
      const icon = playing ? ICON_PAUSE : ICON_PLAY;
      playBtn.innerHTML = icon;
      playBtn.setAttribute("aria-label", label);
      miniPlayBtn.innerHTML = icon;
      miniPlayBtn.setAttribute("aria-label", label);
      stage.classList.toggle("is-playing", playing);
      tracklistEl.querySelectorAll(".track-row").forEach((row) => {
        const isCurrent = Number(row.dataset.index) === currentIndex;
        row.classList.toggle("is-playing", isCurrent && playing);
      });
    }

    function updateModeUI() {
      const key =
        mode === "repeat" ? "modeRepeat" : mode === "shuffle" ? "modeShuffle" : "modeOrder";
      const txt = t(key);
      modeLabel.textContent = txt;
      modeBtn.setAttribute("aria-label", txt);
      modeBtn.setAttribute("title", txt);
      modeBtn.classList.toggle("is-active", mode !== "order");
      const modeSvg = modeBtn.querySelector("svg");
      if (modeSvg) {
        if (mode === "repeat") {
          modeSvg.innerHTML =
            '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><text x="12" y="14.5" font-size="7" text-anchor="middle" fill="currentColor" stroke="none">1</text>';
        } else if (mode === "shuffle") {
          modeSvg.innerHTML =
            '<path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/>';
        } else {
          modeSvg.innerHTML =
            '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>';
        }
      }
    }

    function updateMediaSession(track) {
      if (!("mediaSession" in navigator)) return;
      try {
        const artUrl = new URL("../assets/cover-1816.png", location.href).href;
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${track.num} · ${track.title[lang()]}`,
          artist: "E. M. Holloway",
          album: t("albumTitle"),
          artwork: [
            { src: artUrl, sizes: "512x512", type: "image/png" },
          ],
        });
      } catch (_) {}
    }

    function updatePositionState() {
      if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      try {
        navigator.mediaSession.setPositionState({
          duration: audio.duration,
          playbackRate: audio.playbackRate || 1,
          position: Math.min(audio.duration, Math.max(0, audio.currentTime || 0)),
        });
      } catch (_) {}
    }

    function renderNowPlaying() {
      const track = TRACKS[currentIndex];
      const l = lang();
      nowAct.textContent = `${track.num} · ${actLabelById(track.act)}`;
      nowTitle.textContent = track.title[l];
      nowSub.textContent = track.subtitle[l];
      miniNum.textContent = track.num;
      miniTitle.textContent = track.title[l];
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : track.durationSec;
      totalTimeEl.textContent = I18N.formatDuration(dur);
      prevBtn.setAttribute("aria-label", t("prevLabel"));
      nextBtn.setAttribute("aria-label", t("nextLabel"));
      miniNextBtn.setAttribute("aria-label", t("nextLabel"));
      seekSlider.setAttribute("aria-label", t("seekLabel"));
      if (volSlider) volSlider.setAttribute("aria-label", t("volLabel"));
      copyBtn.setAttribute("aria-label", t("copyLink"));
      copyBtn.setAttribute("title", t("copyLink"));
      updateModeUI();
      updateMediaSession(track);
    }

    function renderTabs() {
      const l = lang();
      const buttons = [
        { id: "ALL", label: `${t("actAll")} (${TRACKS.length})` },
        ...ACTS.map((a) => ({
          id: a.id,
          label: `${a.label[l]} (${TRACKS.filter((tr) => tr.act === a.id).length})`,
        })),
      ];
      actTabs.innerHTML = "";
      buttons.forEach((b) => {
        const el = document.createElement("button");
        el.type = "button";
        el.role = "tab";
        el.className = "act-tab";
        el.dataset.act = b.id;
        el.setAttribute("aria-selected", activeAct === b.id ? "true" : "false");
        el.textContent = b.label;
        el.addEventListener("click", () => {
          activeAct = b.id;
          renderTabs();
          renderTracklist();
        });
        actTabs.appendChild(el);
      });
    }

    function visibleIndices() {
      if (activeAct === "ALL") return TRACKS.map((_, i) => i);
      return TRACKS.map((tr, i) => (tr.act === activeAct ? i : -1)).filter((i) => i >= 0);
    }

    function renderTracklist() {
      const l = lang();
      const indices = visibleIndices();
      tracklistEl.innerHTML = "";
      if (indices.length === 0) {
        const li = document.createElement("li");
        li.className = "empty-state";
        li.textContent = t("emptyFilter");
        tracklistEl.appendChild(li);
        return;
      }
      const playing = !audio.paused;
      indices.forEach((idx) => {
        const tr = TRACKS[idx];
        const li = document.createElement("li");
        li.className = "track-item";
        li.setAttribute("role", "listitem");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "track-row";
        btn.dataset.index = String(idx);
        const isCurrent = idx === currentIndex;
        if (isCurrent) btn.classList.add("is-active");
        if (isCurrent && playing) btn.classList.add("is-playing");
        btn.setAttribute("aria-current", isCurrent ? "true" : "false");

        const indexSpan = document.createElement("span");
        indexSpan.className = "track-index";
        if (isCurrent) {
          indexSpan.innerHTML = '<span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>';
        } else {
          indexSpan.textContent = tr.num;
        }

        const textDiv = document.createElement("div");
        textDiv.className = "track-text";
        const titleDiv = document.createElement("div");
        titleDiv.className = "track-title";
        titleDiv.textContent = tr.title[l];
        const subDiv = document.createElement("div");
        subDiv.className = "track-sub";
        subDiv.textContent = tr.subtitle[l];
        textDiv.appendChild(titleDiv);
        textDiv.appendChild(subDiv);

        const durSpan = document.createElement("span");
        durSpan.className = "track-dur";
        durSpan.textContent = I18N.formatDuration(tr.durationSec);

        btn.appendChild(indexSpan);
        btn.appendChild(textDiv);
        btn.appendChild(durSpan);

        btn.addEventListener("click", () => {
          if (idx === currentIndex && !hasError) {
            togglePlay();
          } else {
            loadTrack(idx, true, true);
          }
        });

        li.appendChild(btn);
        tracklistEl.appendChild(li);
      });
    }

    function loadTrack(idx, autoplay = false, writeHash = false) {
      currentIndex = (idx + TRACKS.length) % TRACKS.length;
      const track = TRACKS[currentIndex];
      const nextSrc = `../assets/audio/${track.file}`;
      setStatus(autoplay ? t("statusLoading") : t("statusReady"), false);
      seekSlider.value = "0";
      updateSeekVisual(0);
      currentTimeEl.textContent = "0:00";

      audio.src = nextSrc;
      audio.load();

      try {
        localStorage.setItem(LS_TRACK, track.id);
      } catch (_) {}

      if (writeHash && history && history.replaceState) {
        history.replaceState(null, "", `#${track.id}`);
      }

      renderNowPlaying();
      renderTracklist();

      if (autoplay) {
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            syncPlayButtons(false);
            if (!hasError) setStatus("", false);
          });
        }
      } else {
        syncPlayButtons(false);
      }
    }

    function togglePlay() {
      if (hasError) {
        loadTrack(currentIndex, true, false);
        return;
      }
      if (audio.paused) {
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => syncPlayButtons(false));
        }
      } else {
        audio.pause();
      }
    }

    function pickNextIndex(direction) {
      if (mode === "shuffle" && TRACKS.length > 1) {
        let next = currentIndex;
        while (next === currentIndex) {
          next = Math.floor(Math.random() * TRACKS.length);
        }
        return next;
      }
      return (currentIndex + direction + TRACKS.length) % TRACKS.length;
    }

    // Audio events
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        totalTimeEl.textContent = I18N.formatDuration(audio.duration);
        updatePositionState();
      }
    });

    audio.addEventListener("canplay", () => {
      if (!hasError) setStatus("", false);
    });

    audio.addEventListener("playing", () => {
      hasError = false;
      setStatus("", false);
      syncPlayButtons(true);
      updatePositionState();
    });

    audio.addEventListener("pause", () => {
      syncPlayButtons(false);
      updatePositionState();
    });

    audio.addEventListener("waiting", () => {
      if (!audio.paused && !hasError) setStatus(t("statusLoading"), false);
    });

    audio.addEventListener("error", () => {
      syncPlayButtons(false);
      setStatus(t("statusError"), true);
    });

    audio.addEventListener("timeupdate", () => {
      if (isSeeking || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const ratio = audio.currentTime / audio.duration;
      seekSlider.value = String(Math.round(ratio * 1000));
      updateSeekVisual(ratio);
      currentTimeEl.textContent = I18N.formatDuration(audio.currentTime);
      updatePositionState();
    });

    audio.addEventListener("ended", () => {
      if (mode === "repeat") {
        audio.currentTime = 0;
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } else {
        loadTrack(pickNextIndex(1), true, true);
      }
    });

    // Transport bindings
    playBtn.addEventListener("click", togglePlay);
    miniPlayBtn.addEventListener("click", togglePlay);
    prevBtn.addEventListener("click", () => {
      if (audio.currentTime > 4) {
        audio.currentTime = 0;
      } else {
        loadTrack(pickNextIndex(-1), true, true);
      }
    });
    nextBtn.addEventListener("click", () => loadTrack(pickNextIndex(1), true, true));
    miniNextBtn.addEventListener("click", () => loadTrack(pickNextIndex(1), true, true));
    miniJump.addEventListener("click", () => {
      stage.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    modeBtn.addEventListener("click", () => {
      const next = (MODES.indexOf(mode) + 1) % MODES.length;
      mode = MODES[next];
      try {
        localStorage.setItem(LS_MODE, mode);
      } catch (_) {}
      updateModeUI();
    });

    copyBtn.addEventListener("click", () => {
      const track = TRACKS[currentIndex];
      const url = `${location.origin}${location.pathname}#${track.id}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(url)
          .then(() => showToast(t("linkCopied")))
          .catch(() => showToast(url));
      } else {
        showToast(url);
      }
    });

    seekSlider.addEventListener("input", () => {
      isSeeking = true;
      const ratio = Number(seekSlider.value) / 1000;
      updateSeekVisual(ratio);
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : TRACKS[currentIndex].durationSec;
      currentTimeEl.textContent = I18N.formatDuration(ratio * dur);
    });

    const commitSeek = () => {
      if (!isSeeking) return;
      isSeeking = false;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      if (dur > 0) {
        audio.currentTime = (Number(seekSlider.value) / 1000) * dur;
        updatePositionState();
      }
    };
    seekSlider.addEventListener("change", commitSeek);
    seekSlider.addEventListener("pointerup", commitSeek);

    if (volSlider) {
      volSlider.addEventListener("input", () => {
        audio.volume = Math.max(0, Math.min(1, Number(volSlider.value)));
      });
    }

    // MediaSession lockscreen controls
    if ("mediaSession" in navigator) {
      const safeAction = (name, fn) => {
        try {
          navigator.mediaSession.setActionHandler(name, fn);
        } catch (_) {}
      };
      safeAction("play", () => {
        const p = audio.play();
        if (p && typeof p.catch === "function") p.catch(() => syncPlayButtons(false));
      });
      safeAction("pause", () => audio.pause());
      safeAction("previoustrack", () => {
        if (audio.currentTime > 4) {
          audio.currentTime = 0;
          updatePositionState();
        } else {
          loadTrack(pickNextIndex(-1), true, true);
        }
      });
      safeAction("nexttrack", () => loadTrack(pickNextIndex(1), true, true));
      safeAction("seekbackward", (d) => {
        const offset = d && typeof d.seekOffset === "number" && Number.isFinite(d.seekOffset) ? d.seekOffset : 10;
        audio.currentTime = Math.max(0, audio.currentTime - offset);
        updatePositionState();
      });
      safeAction("seekforward", (d) => {
        const offset = d && typeof d.seekOffset === "number" && Number.isFinite(d.seekOffset) ? d.seekOffset : 10;
        const dur = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + offset;
        audio.currentTime = Math.min(dur, audio.currentTime + offset);
        updatePositionState();
      });
      safeAction("seekto", (d) => {
        if (d && typeof d.seekTime === "number" && Number.isFinite(d.seekTime)) {
          const maxDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : d.seekTime;
          audio.currentTime = Math.max(0, Math.min(maxDur, d.seekTime));
          updatePositionState();
        }
      });
    }

    // Keyboard shortcuts (ignore modified browser shortcuts like Ctrl+N / Cmd+P)
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" && tag !== "BUTTON" && tag !== "A") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        if (Number.isFinite(audio.duration)) {
          audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
        }
      } else if (e.code === "ArrowLeft") {
        audio.currentTime = Math.max(0, audio.currentTime - 5);
      } else if (e.key === "n" || e.key === "N") {
        loadTrack(pickNextIndex(1), true, true);
      } else if (e.key === "p" || e.key === "P") {
        loadTrack(pickNextIndex(-1), true, true);
      }
    });

    // Hash change deep-link
    window.addEventListener("hashchange", () => {
      const idx = parseHashTrackIndex();
      if (idx >= 0 && idx !== currentIndex) {
        loadTrack(idx, false, false);
      }
    });

    // Sticky mini-bar visibility when stage scrolls offscreen
    function setMiniVisible(visible) {
      miniBar.classList.toggle("is-visible", visible);
      miniBar.setAttribute("aria-hidden", visible ? "false" : "true");
      if ("inert" in miniBar) miniBar.inert = !visible;
    }
    setMiniVisible(false);

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            setMiniVisible(!entry.isIntersecting);
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(stage);
    }

    // Live language toggle update
    window.addEventListener("emh:langchange", () => {
      renderTabs();
      renderNowPlaying();
      renderTracklist();
      syncPlayButtons(!audio.paused);
      if (hasError) setStatus(t("statusError"), true);
    });

    // Initial boot
    renderTabs();
    loadTrack(initialTrackIndex(), false, false);
  }

  window.addEventListener("DOMContentLoaded", () => {
    I18N.init();
    initPlayer();
  });
})();
