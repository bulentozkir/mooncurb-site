(function () {
  const I18N = window.MOONCURB_I18N || { languages: [], strings: {}, atlas: {}, playable: [] };
  const translationsUrl = new URL("i18n-translations.js?v=16", document.currentScript.src);
  const STORAGE_LANG = "mc_site_lang";
  const STORAGE_CLEAR = "mc_clear_view";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("lang");
    const supported = (code) => I18N.languages.some((language) => language.code === code);
    if (supported(q)) return q;
    try {
      const saved = localStorage.getItem(STORAGE_LANG);
      if (supported(saved)) return saved;
    } catch (_) {}
    return "en";
  }

  const preferredLang = getInitialLang();
  let currentLang = "en";
  const languagePicker = document.getElementById("site-language");
  let translations;
  let languageRequest = 0;
  let languageError;

  function t(key, fallback) {
    const table = I18N.strings[currentLang] || I18N.strings.en || {};
    return table[key] || I18N.strings.en?.[key] || fallback || key;
  }

  function loadTranslations() {
    if (!translations) {
      translations = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = translationsUrl.href;
        script.onload = () => {
          const strings = window.MOONCURB_TRANSLATIONS;
          if (!strings || !I18N.languages.every(({ code }) => code === "en" || Object.hasOwn(strings, code))) {
            script.remove();
            reject(new Error("Missing MoonCurb translation data"));
            return;
          }
          Object.assign(I18N.strings, strings);
          resolve();
        };
        script.onerror = () => {
          script.remove();
          reject(new Error(`Could not load ${translationsUrl.pathname}`));
        };
        document.head.append(script);
      }).catch((error) => {
        translations = undefined;
        throw error;
      });
    }
    return translations;
  }

  async function chooseLanguage(code, updateUrl) {
    const request = ++languageRequest;
    if (languageError) languageError.hidden = true;
    if (code !== "en" && !Object.hasOwn(I18N.strings, code)) {
      try {
        await loadTranslations();
      } catch (error) {
        console.warn("MoonCurb language could not load:", error);
        if (request !== languageRequest) return;
        if (languagePicker) languagePicker.value = currentLang;
        if (languageError) languageError.hidden = false;
        return;
      }
    }
    if (request === languageRequest) applyLanguage(code, updateUrl);
  }

  function applyLanguage(code, updateUrl) {
    if (!I18N.strings[code]) code = "en";
    currentLang = code;
    try {
      localStorage.setItem(STORAGE_LANG, code);
    } catch (_) {}

    if (updateUrl && window.history && typeof window.history.replaceState === "function") {
      try {
        const url = new URL(window.location.href);
        if (code === "en") url.searchParams.delete("lang");
        else url.searchParams.set("lang", code);
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (_) {}
    }

    const meta = I18N.languages.find((l) => l.code === code) || {
      code: "en",
      native: "English",
      english: "English",
      rtl: false,
    };

    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.rtl ? "rtl" : "ltr";

    if (languagePicker) languagePicker.value = code;

    const table = I18N.strings[code] || {};
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      el.textContent = t(key, el.textContent.trim());
      const localized = Boolean(table[key]);
      if (code !== "en" && !localized) el.lang = "en";
      else el.removeAttribute("lang");
    });

    syncCurbDioramaState();
    renderQuoteLine(quoteIndex);
    updateAtlasLocalizedNames();
    inspectRound(selectedRoundIdx);
    renderPlayableBoard();
    renderActiveHelpPage();
  }

  function initNavigation() {
    if (languagePicker && I18N.languages.length > 0) {
      languagePicker.replaceChildren(...I18N.languages.map((lang) => {
        const option = new Option(lang.native, lang.code);
        option.lang = lang.code;
        option.dir = lang.rtl ? "rtl" : "ltr";
        return option;
      }));
      languagePicker.closest("label").hidden = false;
      languageError = document.createElement("p");
      languageError.className = "language-error";
      languageError.hidden = true;
      languageError.setAttribute("role", "status");
      languageError.textContent = "Could not load this language. Choose it again to retry.";
      languagePicker.closest(".toolbar-actions").append(languageError);
      languagePicker.addEventListener("change", () => chooseLanguage(languagePicker.value, true));
    }

    const menu = document.querySelector(".site-menu");
    if (!menu) return;
    document.addEventListener("click", (event) => {
      if (menu.open && (!menu.contains(event.target) || event.target.closest(".menu-panel a"))) menu.open = false;
    });

    menu.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus();
      }
    });
  }

  function initStoreHighlight() {
    const link = document.querySelector(".msstore-cta");
    if (!link || !("IntersectionObserver" in window)) return;

    const forcedColors = matchMedia("(forced-colors: active)");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      observer.disconnect();
      if (!reducedMotion.matches && !forcedColors.matches && !link.matches(":hover, :focus")) {
        link.classList.add("is-pulsing");
      }
    }, { threshold: 0.5 });

    const finish = () => link.classList.remove("is-pulsing");
    link.addEventListener("animationend", finish);
    link.addEventListener("animationcancel", finish);
    observer.observe(link);
  }

  function setClearView(enabled) {
    document.body.classList.toggle("clear-view", enabled);
    try {
      localStorage.setItem(STORAGE_CLEAR, enabled ? "1" : "0");
    } catch (_) {}
    document.querySelectorAll("[data-clear-view-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.classList.toggle("active", enabled);
    });
  }

  try {
    if (localStorage.getItem(STORAGE_CLEAR) === "1") setClearView(true);
  } catch (_) {}

  document.querySelectorAll("[data-clear-view-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setClearView(!document.body.classList.contains("clear-view"));
    });
  });

  function setGrayscaleProof(enabled) {
    document.body.classList.toggle("grayscale-proof", enabled);
    document.querySelectorAll("[data-grayscale-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
      btn.classList.toggle("active", enabled);
    });
  }

  document.querySelectorAll("[data-grayscale-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setGrayscaleProof(!document.body.classList.contains("grayscale-proof"));
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "F9") {
      e.preventDefault();
      setClearView(!document.body.classList.contains("clear-view"));
    }
  });

  // Sun Tzu & Talking Bakery Lady (24 curated EN/TR exchanges + Web Audio murmur voices)
  const QUOTE_COUNT = 24;
  let quoteIndex = 0;
  let banterVoiceOn = true;
  let banterTimers = [];
  let murmurCtx = null;
  const quoteTextEl = document.getElementById("quote-ticker-line");
  const bakerReplyEl = document.getElementById("quote-baker-reply");
  const quotePageEl = document.getElementById("quote-index");
  const chatSunTzuEl = document.getElementById("chat-suntzu-balloon");
  const chatBakerEl = document.getElementById("chat-baker-balloon");
  const speakerSunTzuEl = document.getElementById("speaker-suntzu");
  const speakerBakerEl = document.getElementById("speaker-baker");
  const banterIndexEl = document.getElementById("banter-index");

  function clearBanterTimers() {
    banterTimers.forEach((id) => clearTimeout(id));
    banterTimers = [];
    speakerSunTzuEl?.classList.remove("is-speaking");
    speakerBakerEl?.classList.remove("is-speaking");
  }

  function playMurmurVoice(isBaker, syllables = 5) {
    if (!banterVoiceOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!murmurCtx) murmurCtx = new AC();
      if (murmurCtx.state === "suspended") murmurCtx.resume().catch(() => {});
      const now = murmurCtx.currentTime;
      const baseHz = isBaker ? 295 : 152;
      for (let i = 0; i < syllables; i++) {
        const start = now + i * 0.095;
        const osc = murmurCtx.createOscillator();
        const filter = murmurCtx.createBiquadFilter();
        const gain = murmurCtx.createGain();
        osc.type = isBaker ? "triangle" : "sawtooth";
        const jitter = ((i * 37 + quoteIndex * 13) % 5) - 2;
        osc.frequency.setValueAtTime(baseHz + jitter * (isBaker ? 18 : 9), start);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(isBaker ? 1080 : 520, start);
        filter.Q.setValueAtTime(2.6, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(isBaker ? 0.045 : 0.038, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.082);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(murmurCtx.destination);
        osc.start(start);
        osc.stop(start + 0.086);
      }
    } catch (_) {}
  }

  function splitQuoteAttribution(fullQuote) {
    const idx = fullQuote.lastIndexOf(" — ");
    if (idx > 0) {
      return [fullQuote.slice(0, idx), `— ${fullQuote.slice(idx + 3)}`];
    }
    return [fullQuote, "— Sun Tzu, The Art of War"];
  }

  function renderQuoteLine(index, animateDialogue = false) {
    clearBanterTimers();
    quoteIndex = (index + QUOTE_COUNT) % QUOTE_COUNT;
    const fullQuote = t(`quote_${quoteIndex}`);
    const replyTxt = t(`reply_${quoteIndex}`, "");
    const citeTxt = t("baker_cite", "— Bakery Lady, Juniper Street");
    const pageStr = `${String(quoteIndex + 1).padStart(2, "0")} / ${QUOTE_COUNT}`;

    if (quoteTextEl) quoteTextEl.textContent = fullQuote;
    if (bakerReplyEl) {
      bakerReplyEl.innerHTML = replyTxt ? `“${replyTxt}” <cite>${citeTxt}</cite>` : "";
    }
    if (quotePageEl) quotePageEl.textContent = pageStr;
    if (banterIndexEl) banterIndexEl.textContent = pageStr;

    if (chatSunTzuEl && chatBakerEl) {
      const [qBody, qCite] = splitQuoteAttribution(fullQuote);
      chatSunTzuEl.innerHTML = `${qBody}<cite>${qCite}</cite>`;

      const showBakerReply = () => {
        chatBakerEl.classList.remove("is-waiting");
        chatBakerEl.innerHTML = `“${replyTxt}”<cite>${citeTxt}</cite>`;
        if (animateDialogue) {
          speakerSunTzuEl?.classList.remove("is-speaking");
          speakerBakerEl?.classList.add("is-speaking");
          playMurmurVoice(true, 6);
          banterTimers.push(setTimeout(() => speakerBakerEl?.classList.remove("is-speaking"), 720));
        }
      };

      if (animateDialogue && !reducedMotion.matches) {
        speakerSunTzuEl?.classList.add("is-speaking");
        playMurmurVoice(false, 5);
        chatBakerEl.classList.add("is-waiting");
        chatBakerEl.textContent = t("banter_waiting", "Baking a reply…");
        banterTimers.push(setTimeout(showBakerReply, 850));
      } else {
        showBakerReply();
      }
    }
  }

  if (quotePageEl) {
    quotePageEl.parentElement.hidden = false;
    document.getElementById("quote-prev")?.addEventListener("click", () => renderQuoteLine(quoteIndex - 1, true));
    document.getElementById("quote-next")?.addEventListener("click", () => renderQuoteLine(quoteIndex + 1, true));
  }

  function initTalkingBakeryStage() {
    const nextBtn = document.getElementById("btn-banter-next");
    const randBtn = document.getElementById("btn-banter-random");
    const voiceBtn = document.getElementById("btn-banter-voice");
    const sunBtn = document.getElementById("btn-talk-suntzu");
    const bakerBtn = document.getElementById("btn-talk-baker");

    nextBtn?.addEventListener("click", () => renderQuoteLine(quoteIndex + 1, true));
    randBtn?.addEventListener("click", () => {
      let pick = Math.floor(Math.random() * QUOTE_COUNT);
      if (pick === quoteIndex) pick = (pick + 1) % QUOTE_COUNT;
      renderQuoteLine(pick, true);
    });
    voiceBtn?.addEventListener("click", () => {
      banterVoiceOn = !banterVoiceOn;
      voiceBtn.setAttribute("aria-pressed", String(banterVoiceOn));
      if (banterVoiceOn) playMurmurVoice(true, 3);
    });
    sunBtn?.addEventListener("click", () => {
      clearBanterTimers();
      speakerSunTzuEl?.classList.add("is-speaking");
      playMurmurVoice(false, 5);
      banterTimers.push(setTimeout(() => speakerSunTzuEl?.classList.remove("is-speaking"), 650));
    });
    bakerBtn?.addEventListener("click", () => {
      clearBanterTimers();
      speakerBakerEl?.classList.add("is-speaking");
      playMurmurVoice(true, 6);
      banterTimers.push(setTimeout(() => speakerBakerEl?.classList.remove("is-speaking"), 720));
    });
  }

  // Dual 432 Hz Soundtrack Player (matching relicmaze-site track switcher)
  function initSoundtrack() {
    const audio = document.getElementById("mc-audio");
    const menuButton = document.getElementById("toolbar-music-btn");
    const picker = document.getElementById("audio-track");
    const metaLabel = document.getElementById("audio-track-meta");
    const error = document.getElementById("soundtrack-error");
    if (!audio) return;
    const tracks = [
      { src: "assets/media/mooncurb.mp3?v=16", meta: "01 / Gameplay · DEAF KEV — Invincible 8bit (432 Hz)" },
      { src: "assets/media/mooncurb-arcade-432hz.mp3?v=16", meta: "02 / Opening Menu · Retro Arcade (432 Hz)" },
    ];
    let track = 0;
    audio.volume = 0.75;

    const reportAudioError = (reason) => {
      if (reason?.name === "AbortError") return;
      if (error) error.hidden = false;
      console.warn("MoonCurb soundtrack could not play:", reason);
    };

    const setTrack = (index, play) => {
      track = (index + tracks.length) % tracks.length;
      if (error) error.hidden = true;
      if (picker) picker.value = String(track);
      if (metaLabel) metaLabel.textContent = tracks[track].meta;
      audio.src = tracks[track].src;
      if (play) audio.play().catch(reportAudioError);
    };

    audio.addEventListener("play", () => {
      if (error) error.hidden = true;
      menuButton?.setAttribute("aria-pressed", "true");
    });
    audio.addEventListener("pause", () => menuButton?.setAttribute("aria-pressed", "false"));
    audio.addEventListener("ended", () => setTrack((track + 1) % tracks.length, true));
    audio.addEventListener("error", () => reportAudioError(audio.error));
    menuButton?.addEventListener("click", () => {
      if (audio.paused) audio.play().catch(reportAudioError);
      else audio.pause();
    });
    picker?.addEventListener("change", () => setTrack(Number(picker.value), !audio.paused));
  }

  const trailer = document.getElementById("trailer-video");
  if (trailer) {
    const trailerError = document.getElementById("trailer-error");
    const showTrailerError = () => { if (trailerError) trailerError.hidden = false; };
    trailer.addEventListener("error", showTrailerError);
    trailer.querySelector("source")?.addEventListener("error", showTrailerError);
    trailer.addEventListener("playing", () => { if (trailerError) trailerError.hidden = true; });
  }

  // =========================================================================
  // 4-Track x 99-Round Campaign Atlas Explorer
  // =========================================================================
  const SCENES = [
    { idx: 0, color: "#e5a93c", count: 100 },
    { idx: 1, color: "#5a9be6", count: 100 },
    { idx: 2, color: "#7bd1be", count: 100 },
    { idx: 3, color: "#e07a9a", count: 96 },
  ];
  const TIERS = [
    { key: "Easy", parRange: "Par 3–8" },
    { key: "Medium", parRange: "Par 9–16" },
    { key: "Hard", parRange: "Par 17–27" },
    { key: "Extreme", parRange: "Par 28–36" },
  ];

  let activeTier = "Easy";
  let activeSceneFilter = null;
  let selectedRoundIdx = 0;
  let activeBatch = 0;
  const batchPicker = document.getElementById("atlas-batch-select");
  const atlasHover = matchMedia("(min-width: 1120px) and (hover: hover) and (pointer: fine)");

  function updateAtlasLocalizedNames() {
    document.querySelectorAll("[data-tier-tab]").forEach((btn) => {
      const tk = btn.dataset.tierTab;
      btn.textContent = `${t(`tier_${tk}`)} (99)`;
    });
    document.querySelectorAll(".region-btn[data-scene]").forEach((btn) => {
      const sIdx = Number(btn.dataset.scene);
      const nameEl = btn.querySelector(".region-name");
      if (nameEl) nameEl.textContent = t(`scene_${sIdx}`);
    });
  }

  function syncBatchVisibility() {
    const start = activeBatch * 18;
    const end = start + 18;
    document.querySelectorAll(".round-cell").forEach((cell) => {
      const idx = Number(cell.dataset.index);
      cell.classList.toggle("is-batch-visible", idx >= start && idx < end);
    });
  }

  function inspectRound(idx) {
    const list = I18N.atlas[activeTier] || [];
    if (!list.length) return;
    selectedRoundIdx = Math.max(0, Math.min(list.length - 1, idx));
    const [id, par, vehCount, sceneIdx, hash8, isTwin] = list[selectedRoundIdx];

    const numEl = document.getElementById("inspector-num");
    const titleEl = document.getElementById("inspector-title");
    const metaEl = document.getElementById("inspector-meta");
    if (!numEl || !titleEl || !metaEl) return;

    const batchForIdx = Math.floor(selectedRoundIdx / 18);
    if (batchForIdx !== activeBatch) {
      activeBatch = batchForIdx;
      if (batchPicker) batchPicker.value = String(activeBatch);
      syncBatchVisibility();
    }

    document.querySelector('.round-grid [aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    document.querySelector(`.round-cell[data-index="${selectedRoundIdx}"]`)?.setAttribute("aria-pressed", "true");

    numEl.textContent = String(selectedRoundIdx + 1).padStart(2, "0");
    const twinBadge = isTwin ? " · Jam Twin (shifted blocker)" : "";
    titleEl.textContent = `${t(`tier_${activeTier}`)} · Round ${selectedRoundIdx + 1} / 99 (${id})${twinBadge}`;
    metaEl.textContent = `BFS Par ${par} moves · ${vehCount} vehicles · Destination: ${t(`scene_${sceneIdx}`)} · SHA-256 ${hash8}…`;
  }

  function buildRoundCells() {
    const grid = document.getElementById("round-grid");
    if (!grid) return;
    const list = I18N.atlas[activeTier] || [];
    grid.replaceChildren();

    list.forEach((entry, idx) => {
      const [id, par, , sceneIdx, , isTwin] = entry;
      const sc = SCENES[sceneIdx] || SCENES[0];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "round-cell";
      if (isTwin) btn.classList.add("is-twin");
      if (activeSceneFilter !== null && sceneIdx !== activeSceneFilter) btn.classList.add("dimmed");
      btn.dataset.index = String(idx);
      btn.dataset.scene = String(sceneIdx);
      btn.style.setProperty("--cell-color", sc.color);
      btn.setAttribute("aria-pressed", String(idx === selectedRoundIdx));
      btn.setAttribute("aria-label", `${activeTier} Round ${idx + 1} (${id}), Par ${par}${isTwin ? ", Jam Twin" : ""}`);

      const numSpan = document.createElement("bdi");
      numSpan.textContent = String(idx + 1).padStart(2, "0");
      const parSpan = document.createElement("span");
      parSpan.className = "round-par-sub";
      parSpan.textContent = `p${par}`;
      btn.append(numSpan, parSpan);

      btn.addEventListener("pointerenter", (ev) => {
        if (ev.pointerType === "mouse" && atlasHover.matches) inspectRound(idx);
      });
      btn.addEventListener("click", () => inspectRound(idx));
      grid.appendChild(btn);
    });

    syncBatchVisibility();
    inspectRound(selectedRoundIdx);
  }

  function initAtlasExplorer() {
    const tabsWrap = document.getElementById("track-tabs");
    const sceneWrap = document.getElementById("scene-list");
    if (!tabsWrap || !sceneWrap) return;

    tabsWrap.replaceChildren();
    TIERS.forEach((tr) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      btn.dataset.tierTab = tr.key;
      btn.setAttribute("aria-pressed", String(tr.key === activeTier));
      btn.textContent = `${t(`tier_${tr.key}`)} (99)`;
      btn.addEventListener("click", () => {
        activeTier = tr.key;
        tabsWrap.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        selectedRoundIdx = 0;
        activeBatch = 0;
        if (batchPicker) batchPicker.value = "0";
        buildRoundCells();
      });
      tabsWrap.appendChild(btn);
    });

    if (batchPicker) {
      batchPicker.replaceChildren();
      const ranges = ["01–18", "19–36", "37–54", "55–72", "73–90", "91–99"];
      ranges.forEach((lbl, i) => batchPicker.add(new Option(lbl, String(i))));
      batchPicker.closest("label").hidden = false;
      batchPicker.addEventListener("change", () => {
        activeBatch = Number(batchPicker.value);
        syncBatchVisibility();
        inspectRound(activeBatch * 18);
      });
    }

    sceneWrap.replaceChildren();
    SCENES.forEach((sc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "region-btn";
      btn.dataset.scene = String(sc.idx);
      btn.setAttribute("aria-pressed", "false");
      btn.style.setProperty("--reg-color", sc.color);
      const name = document.createElement("span");
      name.className = "region-name";
      name.textContent = t(`scene_${sc.idx}`);
      const cnt = document.createElement("bdi");
      cnt.className = "region-range";
      cnt.textContent = `${sc.count}`;
      btn.append(name, cnt);
      btn.addEventListener("click", () => {
        activeSceneFilter = activeSceneFilter === sc.idx ? null : sc.idx;
        sceneWrap.querySelectorAll(".region-btn").forEach((b) => {
          b.setAttribute("aria-pressed", String(Number(b.dataset.scene) === activeSceneFilter));
        });
        document.querySelectorAll(".round-cell").forEach((c) => {
          c.classList.toggle("dimmed", activeSceneFilter !== null && Number(c.dataset.scene) !== activeSceneFilter);
        });
        if (activeSceneFilter !== null) {
          const list = I18N.atlas[activeTier] || [];
          const firstMatch = list.findIndex((x) => x[3] === activeSceneFilter);
          if (firstMatch >= 0) inspectRound(firstMatch);
        }
      });
      sceneWrap.appendChild(btn);
    });

    buildRoundCells();
  }

  // =========================================================================
  // Interactive 6x6 Playable Street Intersection + Live BFS Solver
  // =========================================================================
  const PLAYABLE_BOARDS = I18N.playable || [];
  const SELECTOR_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let activeBoardIdx = 1; // Default bakery-01 (Easy Round 1, Par 3)
  let liveVehicles = [];
  let moveHistory = [];
  let redoHistory = [];
  let selectorMap = new Map(); // keyChar -> vehId
  let badgeByVehId = new Map(); // vehId -> keyChar
  let selectedVehId = "courier";
  let isBoardSolved = false;
  let freeHintUsed = false;
  let isAssistedAttempt = false;
  let activeHintMove = null;
  let solutionPlaybackTimer = null;

  function cancelSolutionPlayback() {
    if (solutionPlaybackTimer !== null) {
      clearInterval(solutionPlaybackTimer);
      solutionPlaybackTimer = null;
    }
  }

  function computeSelectorMaps(def) {
    selectorMap = new Map();
    badgeByVehId = new Map();
    const initial = def.vehicles.map(([id, axis, len, row, col]) => ({ id, axis, len, row, col }));
    initial.sort((a, b) => {
      const aT = a.id === def.target ? 1 : 0;
      const bT = b.id === def.target ? 1 : 0;
      if (aT !== bT) return bT - aT;
      if (a.row !== b.row) return a.row - b.row;
      if (a.col !== b.col) return a.col - b.col;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    initial.forEach((v, i) => {
      if (i >= SELECTOR_ALPHABET.length) return;
      const ch = SELECTOR_ALPHABET[i];
      selectorMap.set(ch, v.id);
      badgeByVehId.set(v.id, ch);
    });
  }

  // Exact CVD-verified Okabe-Ito palette from VehicleColorPalette (WCAG >= 3:1 against #111318 & spatial graph-colored)
  const ACCESSIBLE_PALETTE = [
    ["#F02B3E", "#ffffff"], // 0: Crimson Hero (twin white stripes + ★0)
    ["#006EC4", "#ffffff"], // 1: Cobalt Blue   (L* 45.8)
    ["#F5E83D", "#05060a"], // 2: Bright Yellow (L* 90.5)
    ["#56B4E9", "#05060a"], // 3: Sky Cyan      (L* 69.8)
    ["#EB9600", "#05060a"], // 4: Amber Orange  (L* 69.2)
    ["#008A66", "#ffffff"], // 5: Bluish Green  (L* 50.8)
    ["#D46AA8", "#05060a"], // 6: Orchid Rose   (L* 59.1)
    ["#7BE092", "#05060a"], // 7: Mint Lime     (L* 81.6)
    ["#F4F6FA", "#05060a"], // 8: Pearl Ivory   (L* 96.8)
  ];

  function accessibleSpecForVehicle(def, vehId, keyChar, isTarget) {
    const spec = def?.colors?.[vehId];
    if (spec && spec.length >= 3) {
      return [spec[0], spec[1], Number(spec[2]) || 0];
    }
    if (isTarget) return [ACCESSIBLE_PALETTE[0][0], ACCESSIBLE_PALETTE[0][1], 0];
    const idx = SELECTOR_ALPHABET.indexOf(String(keyChar).toUpperCase());
    const safeIdx = idx <= 0 ? 1 : 1 + ((idx - 1) % (ACCESSIBLE_PALETTE.length - 1));
    const patIdx = idx <= 0 ? 1 : 1 + ((idx - 1) % 7);
    return [ACCESSIBLE_PALETTE[safeIdx][0], ACCESSIBLE_PALETTE[safeIdx][1], patIdx];
  }

  function buildOccupancy(vehicles) {
    const grid = Array.from({ length: 6 }, () => Array(6).fill(-1));
    vehicles.forEach((v, idx) => {
      for (let k = 0; k < v.len; k++) {
        const r = v.axis === "V" ? v.row + k : v.row;
        const c = v.axis === "H" ? v.col + k : v.col;
        if (r >= 0 && r < 6 && c >= 0 && c < 6) grid[r][c] = idx;
      }
    });
    return grid;
  }

  function getSlideBounds(vehicles, vehId) {
    const idx = vehicles.findIndex((v) => v.id === vehId);
    if (idx < 0) return { min: 0, max: 0 };
    const v = vehicles[idx];
    const grid = buildOccupancy(vehicles);
    let min = 0;
    let max = 0;
    if (v.axis === "H") {
      for (let c = v.col - 1; c >= 0 && grid[v.row][c] === -1; c--) min--;
      for (let c = v.col + v.len; c < 6 && grid[v.row][c] === -1; c++) max++;
    } else {
      for (let r = v.row - 1; r >= 0 && grid[r][v.col] === -1; r--) min--;
      for (let r = v.row + v.len; r < 6 && grid[r][v.col] === -1; r++) max++;
    }
    return { min, max };
  }

  function solveNextMoveBfs(vehicles, targetId, maxStates = 12000) {
    const startKey = vehicles.map((v) => (v.axis === "H" ? v.col : v.row)).join(",");
    const targetIdx = vehicles.findIndex((v) => v.id === targetId);
    if (targetIdx < 0) return null;
    if (vehicles[targetIdx].col === 4) return null;

    const visited = new Set([startKey]);
    const queue = [{ offsets: vehicles.map((v) => (v.axis === "H" ? v.col : v.row)), firstMove: null }];
    let head = 0;

    while (head < queue.length && visited.size < maxStates) {
      const cur = queue[head++];
      const grid = Array.from({ length: 6 }, () => Array(6).fill(-1));
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const off = cur.offsets[i];
        for (let k = 0; k < v.len; k++) {
          const r = v.axis === "V" ? off + k : v.row;
          const c = v.axis === "H" ? off + k : v.col;
          grid[r][c] = i;
        }
      }

      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const off = cur.offsets[i];
        const deltas = [];
        if (v.axis === "H") {
          for (let c = off - 1; c >= 0 && grid[v.row][c] === -1; c--) deltas.push(c - off);
          for (let c = off + v.len; c < 6 && grid[v.row][c] === -1; c++) deltas.push(c - (off + v.len - 1));
        } else {
          for (let r = off - 1; r >= 0 && grid[r][v.col] === -1; r--) deltas.push(r - off);
          for (let r = off + v.len; r < 6 && grid[r][v.col] === -1; r++) deltas.push(r - (off + v.len - 1));
        }

        for (const d of deltas) {
          const nextOffsets = cur.offsets.slice();
          nextOffsets[i] = off + d;
          const move = cur.firstMove || { id: v.id, delta: d };
          if (i === targetIdx && nextOffsets[i] === 4) return move;
          const key = nextOffsets.join(",");
          if (!visited.has(key)) {
            visited.add(key);
            queue.push({ offsets: nextOffsets, firstMove: move });
          }
        }
      }
    }
    return null;
  }

  function loadPlayableBoard(index, keepFreeHintState) {
    if (!PLAYABLE_BOARDS.length) return;
    cancelSolutionPlayback();
    activeBoardIdx = (index + PLAYABLE_BOARDS.length) % PLAYABLE_BOARDS.length;
    const def = PLAYABLE_BOARDS[activeBoardIdx];
    computeSelectorMaps(def);
    liveVehicles = def.vehicles.map(([id, axis, len, row, col]) => ({ id, axis, len, row, col }));
    moveHistory = [];
    redoHistory = [];
    selectedVehId = def.target;
    isBoardSolved = false;
    isAssistedAttempt = false;
    activeHintMove = null;
    if (!keepFreeHintState) {
      freeHintUsed = false;
    }
    renderPlayableBoard();
  }

  function applyPlayableMove(vehId, delta, preserveRedo) {
    if (isBoardSolved || !delta) return;
    const v = liveVehicles.find((x) => x.id === vehId);
    if (!v) return;
    const bounds = getSlideBounds(liveVehicles, vehId);
    if (delta < bounds.min || delta > bounds.max) return;

    activeHintMove = null;
    moveHistory.push({ id: vehId, delta });
    if (!preserveRedo) redoHistory = [];
    if (v.axis === "H") v.col += delta;
    else v.row += delta;

    const def = PLAYABLE_BOARDS[activeBoardIdx];
    const target = liveVehicles.find((x) => x.id === def.target);
    if (target && target.col === 4) {
      isBoardSolved = true;
      cancelSolutionPlayback();
    }
    selectedVehId = vehId;
    renderPlayableBoard();
  }

  function renderPlayableBoard() {
    const gridEl = document.getElementById("street-grid");
    if (!gridEl || !PLAYABLE_BOARDS.length) return;
    const def = PLAYABLE_BOARDS[activeBoardIdx];

    document.querySelectorAll(".board-tab").forEach((btn, idx) => {
      btn.setAttribute("aria-pressed", String(idx === activeBoardIdx));
    });

    const wrap = document.getElementById("playable-board-wrap");
    wrap?.classList.toggle("playable-solved", isBoardSolved);

    const badgeId = document.getElementById("playable-badge-id");
    const badgeTier = document.getElementById("playable-badge-tier");
    const badgeHash = document.getElementById("playable-badge-hash");
    const titleEl = document.getElementById("playable-stage-title");
    const movesEl = document.getElementById("playable-moves-val");
    const parEl = document.getElementById("playable-par-val");
    const vehEl = document.getElementById("playable-veh-val");
    const statusEl = document.getElementById("playable-status-val");
    const quoteBox = document.getElementById("playable-quote-box");
    const undoBtn = document.getElementById("btn-playable-undo");
    const redoBtn = document.getElementById("btn-playable-redo");
    const hintBtn = document.getElementById("btn-free-hint");
    const stepBtn = document.getElementById("btn-step-witness");
    const stripEl = document.getElementById("selector-strip");
    const selBadge = badgeByVehId.get(selectedVehId) || "0";

    const occ = buildOccupancy(liveVehicles);
    const targetVeh = liveVehicles.find((v) => v.id === def.target);
    let isRow3Open = Boolean(targetVeh);
    if (targetVeh) {
      for (let c = targetVeh.col + targetVeh.len; c < 6; c++) {
        if (occ[2][c] !== -1) {
          isRow3Open = false;
          break;
        }
      }
    }
    const exitGateEl = document.getElementById("curb-exit-gate");
    exitGateEl?.classList.toggle("is-lane-open", isRow3Open || isBoardSolved);

    const movesCount = moveHistory.length;
    const stars = movesCount <= def.par ? "★★★" : movesCount <= def.par + 3 ? "★★☆" : "★☆☆";

    if (badgeId) badgeId.textContent = `${def.id}${def.twin ? ` · Twin of ${def.twin}` : ""}`;
    if (badgeTier) badgeTier.textContent = def.difficulty;
    if (badgeHash) badgeHash.textContent = `SHA-256 ${def.hash}…`;
    if (titleEl) {
      const sceneMap = {
        "juniper-bakery": "scene_0",
        "midnight-press": "scene_1",
        "lantern-apothecary": "scene_2",
        "starlight-florist": "scene_3",
      };
      titleEl.textContent = `${def.id} → ${t(sceneMap[def.scene] || "scene_0")}`;
    }
    if (movesEl) movesEl.textContent = isAssistedAttempt ? `${movesCount} · ast` : String(movesCount);
    if (parEl) parEl.textContent = `${def.par} ${stars}`;
    if (vehEl) vehEl.textContent = String(liveVehicles.length);
    if (statusEl) {
      statusEl.textContent = isBoardSolved
        ? `${stars} Cleared in ${movesCount} (Par ${def.par})`
        : `Car [${selBadge}] (${selectedVehId})`;
    }
    if (undoBtn) undoBtn.disabled = moveHistory.length === 0 || isBoardSolved;
    if (redoBtn) redoBtn.disabled = redoHistory.length === 0 || isBoardSolved;
    if (hintBtn) {
      hintBtn.disabled = isBoardSolved || freeHintUsed;
      const hintSpan = hintBtn.querySelector("span");
      if (hintSpan) hintSpan.textContent = t(freeHintUsed ? "btn_free_hint_used" : "btn_free_hint");
    }
    if (stepBtn) {
      stepBtn.disabled = isBoardSolved && solutionPlaybackTimer === null;
      const stepSpan = stepBtn.querySelector("span");
      if (stepSpan) stepSpan.textContent = t(solutionPlaybackTimer !== null ? "btn_stop_solution" : "btn_step_witness");
    }

    if (quoteBox) {
      if (isBoardSolved) {
        const qIdx = activeBoardIdx % QUOTE_COUNT;
        const replyTxt = t(`reply_${qIdx}`, "");
        const citeTxt = t("baker_cite", "— Bakery Lady, Juniper Street");
        quoteBox.innerHTML = `<strong>Delivery complete · Juniper Street Bakery lit</strong><span>${t(`quote_${qIdx}`)}</span>${
          replyTxt ? `<span class="baker-reply-line">“${replyTxt}” <cite>${citeTxt}</cite></span>` : ""
        }`;
      } else if (solutionPlaybackTimer !== null && moveHistory.length > 0) {
        const last = moveHistory[moveHistory.length - 1];
        const lBadge = badgeByVehId.get(last.id) || "?";
        const lDelta = last.delta > 0 ? `+${last.delta}` : String(last.delta);
        quoteBox.innerHTML = `<strong>Watching solution · Move ${moveHistory.length} / ${def.witness.length}</strong><span>Slid [${lBadge}] (${last.id}) ${lDelta}. Next move in 3 seconds…</span>`;
      } else if (activeHintMove) {
        const hBadge = badgeByVehId.get(activeHintMove.id) || "?";
        const dirDelta = activeHintMove.delta > 0 ? `+${activeHintMove.delta}` : String(activeHintMove.delta);
        quoteBox.innerHTML = `<strong>1 Free Hint · Next move: [${hBadge}] (${activeHintMove.id}) ${dirDelta}</strong><span>Click the glowing amber lane cell or press Arrow / Shift+Arrow to slide [${hBadge}].</span>`;
      } else {
        const bounds = getSlideBounds(liveVehicles, selectedVehId);
        const spanMoves = bounds.max - bounds.min;
        quoteBox.innerHTML = `<strong>0–9 &amp; A–Z Easy Car Selector &amp; Drag</strong><span>${
          spanMoves > 0
            ? `Drag [${selBadge}] (${selectedVehId}) along its lane, click an open stop, press H for 1 free hint, or R to reset.`
            : `[${selBadge}] (${selectedVehId}) is boxed in—drag or select a blocking car via 0–9 / A–Z, or press H for 1 free hint.`
        }</span>`;
      }
    }

    if (stripEl) {
      stripEl.replaceChildren();
      const lbl = document.createElement("span");
      lbl.className = "selector-strip-label";
      lbl.textContent = t("select_car_label");
      stripEl.appendChild(lbl);
      selectorMap.forEach((vid, ch) => {
        const isHero = vid === def.target;
        const [pBg, pFg] = accessibleSpecForVehicle(def, vid, ch, isHero);
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "selector-pill";
        if (isHero) pill.classList.add("is-hero");
        pill.style.setProperty("--pill-bg", pBg);
        pill.style.setProperty("--pill-fg", pFg);
        pill.textContent = isHero ? "\u26050" : ch;
        pill.disabled = isBoardSolved;
        pill.setAttribute("aria-pressed", String(vid === selectedVehId));
        pill.setAttribute("aria-label", `Select car ${ch} (${vid})`);
        pill.addEventListener("click", () => {
          selectedVehId = vid;
          renderPlayableBoard();
        });
        stripEl.appendChild(pill);
      });
    }

    const hadFocusInPlayable = document.getElementById("playable")?.contains(document.activeElement);
    gridEl.replaceChildren();
    const selVeh = liveVehicles.find((v) => v.id === selectedVehId);
    const selBounds = !isBoardSolved && selVeh ? getSlideBounds(liveVehicles, selectedVehId) : { min: 0, max: 0 };

    const stopDeltas = new Map();
    if (selVeh && !isBoardSolved) {
      for (let d = selBounds.min; d <= selBounds.max; d++) {
        if (d === 0) continue;
        if (selVeh.axis === "H") {
          const stopCol = d < 0 ? selVeh.col + d : selVeh.col + selVeh.len - 1 + d;
          stopDeltas.set(`${selVeh.row},${stopCol}`, d);
        } else {
          const stopRow = d < 0 ? selVeh.row + d : selVeh.row + selVeh.len - 1 + d;
          stopDeltas.set(`${stopRow},${selVeh.col}`, d);
        }
      }
    }

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const key = `${r},${c}`;
        const stopDelta = stopDeltas.get(key);
        const cell = document.createElement(stopDelta ? "button" : "div");
        if (stopDelta) {
          cell.type = "button";
          cell.className = "street-cell is-stop";
          if (activeHintMove && activeHintMove.id === selectedVehId && activeHintMove.delta === stopDelta) {
            cell.classList.add("is-hint-target");
          }
          cell.setAttribute("aria-label", `Slide ${selectedVehId} by ${stopDelta > 0 ? `+${stopDelta}` : stopDelta} to row ${r + 1}, column ${c + 1}`);
          cell.addEventListener("click", () => {
            cancelSolutionPlayback();
            applyPlayableMove(selectedVehId, stopDelta);
          });
        } else {
          cell.className = r === 2 && c >= 4 ? "street-cell is-exit-lane" : "street-cell";
        }
        cell.style.gridRow = String(r + 1);
        cell.style.gridColumn = String(c + 1);
        gridEl.appendChild(cell);
      }
    }

    liveVehicles.forEach((v) => {
      const isTarget = v.id === def.target;
      const badge = badgeByVehId.get(v.id) || "?";
      const [bg, fg, patIdx] = accessibleSpecForVehicle(def, v.id, badge, isTarget);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `street-vehicle ${v.axis === "H" ? "axis-h" : "axis-v"}`;
      btn.dataset.pattern = String(patIdx);
      if (isTarget) btn.classList.add("is-target");
      if (v.id === selectedVehId) btn.classList.add("is-selected");
      if (activeHintMove && activeHintMove.id === v.id) btn.classList.add("is-hinted");
      btn.style.setProperty("--veh-bg", bg);
      btn.style.setProperty("--veh-fg", fg);
      btn.style.gridRow = v.axis === "V" ? `${v.row + 1} / span ${v.len}` : String(v.row + 1);
      btn.style.gridColumn = v.axis === "H" ? `${v.col + 1} / span ${v.len}` : String(v.col + 1);
      const cStart = document.createElement("span");
      cStart.className = "veh-chevron veh-chevron-start";
      cStart.setAttribute("aria-hidden", "true");
      cStart.textContent = v.axis === "H" ? "\u2039" : "\u25B4";
      const cEnd = document.createElement("span");
      cEnd.className = "veh-chevron veh-chevron-end";
      cEnd.setAttribute("aria-hidden", "true");
      cEnd.textContent = v.axis === "H" ? "\u203A" : "\u25BE";
      const badgeEl = document.createElement("span");
      badgeEl.className = "veh-badge";
      badgeEl.textContent = isTarget ? `\u2605${badge}` : badge;
      btn.append(cStart, badgeEl, cEnd);
      btn.setAttribute("aria-label", `Car ${badge}: ${v.id} (${v.axis === "H" ? "horizontal" : "vertical"}, length ${v.len})`);
      btn.setAttribute("aria-pressed", String(v.id === selectedVehId));

      let dragStart = null;
      let suppressClick = false;
      btn.addEventListener("pointerdown", (ev) => {
        if (isBoardSolved || (ev.pointerType === "mouse" && ev.button !== 0)) return;
        cancelSolutionPlayback();
        const rect = gridEl.getBoundingClientRect();
        const stepPx = Math.max(32, (rect.width - 20) / 6);
        const bounds = getSlideBounds(liveVehicles, v.id);
        dragStart = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, stepPx, bounds, moved: false, deltaPx: 0 };
        try { btn.setPointerCapture(ev.pointerId); } catch (_) {}
      });
      btn.addEventListener("pointermove", (ev) => {
        if (!dragStart || ev.pointerId !== dragStart.id) return;
        const raw = v.axis === "H" ? ev.clientX - dragStart.x : ev.clientY - dragStart.y;
        if (!dragStart.moved && Math.abs(raw) < 6) return;
        dragStart.moved = true;
        btn.classList.add("is-dragging");
        const minPx = dragStart.bounds.min * dragStart.stepPx;
        const maxPx = dragStart.bounds.max * dragStart.stepPx;
        dragStart.deltaPx = Math.max(minPx, Math.min(maxPx, raw));
        btn.style.transform = v.axis === "H"
          ? `translate3d(${dragStart.deltaPx}px, 0, 0)`
          : `translate3d(0, ${dragStart.deltaPx}px, 0)`;
      });
      const finishDrag = (ev, cancelled) => {
        if (!dragStart || ev.pointerId !== dragStart.id) return;
        const state = dragStart;
        dragStart = null;
        btn.classList.remove("is-dragging");
        btn.style.transform = "";
        if (!cancelled && state.moved) {
          suppressClick = true;
          const snapped = Math.round(state.deltaPx / state.stepPx);
          if (snapped !== 0) {
            applyPlayableMove(v.id, snapped);
          } else if (selectedVehId !== v.id) {
            selectedVehId = v.id;
            renderPlayableBoard();
          }
        }
      };
      btn.addEventListener("pointerup", (ev) => finishDrag(ev, false));
      btn.addEventListener("pointercancel", (ev) => finishDrag(ev, true));
      btn.addEventListener("click", () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        cancelSolutionPlayback();
        selectedVehId = v.id;
        renderPlayableBoard();
      });
      gridEl.appendChild(btn);
    });

    if (hadFocusInPlayable && !isBoardSolved) {
      gridEl.querySelector(".street-vehicle.is-selected")?.focus({ preventScroll: true });
    }
  }

  function initPlayableSandbox() {
    const rail = document.getElementById("boards-rail");
    if (!rail || !PLAYABLE_BOARDS.length) return;

    rail.replaceChildren();
    PLAYABLE_BOARDS.forEach((b, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "board-tab";
      btn.innerHTML = `<strong>${b.id}</strong><span class="board-tab-par">${b.difficulty} · Par ${b.par}</span>`;
      btn.addEventListener("click", () => loadPlayableBoard(idx));
      rail.appendChild(btn);
    });

    function triggerUndo() {
      cancelSolutionPlayback();
      if (!moveHistory.length || isBoardSolved) return;
      isAssistedAttempt = true;
      activeHintMove = null;
      const last = moveHistory.pop();
      redoHistory.push(last);
      const v = liveVehicles.find((x) => x.id === last.id);
      if (v) {
        if (v.axis === "H") v.col -= last.delta;
        else v.row -= last.delta;
      }
      selectedVehId = last.id;
      renderPlayableBoard();
    }

    function computeOptimalSingleMove() {
      const def = PLAYABLE_BOARDS[activeBoardIdx];
      let matchesPrefix = moveHistory.length < def.witness.length;
      for (let i = 0; matchesPrefix && i < moveHistory.length; i++) {
        if (moveHistory[i].id !== def.witness[i][0] || moveHistory[i].delta !== def.witness[i][1]) {
          matchesPrefix = false;
        }
      }
      if (matchesPrefix) {
        const [vid, d] = def.witness[moveHistory.length];
        return { id: vid, delta: d };
      }
      return solveNextMoveBfs(liveVehicles, def.target);
    }

    function triggerFreeHint() {
      if (isBoardSolved || freeHintUsed) return;
      cancelSolutionPlayback();
      const nextMove = computeOptimalSingleMove();
      if (!nextMove) return;
      freeHintUsed = true;
      isAssistedAttempt = true;
      activeHintMove = nextMove;
      selectedVehId = nextMove.id;
      renderPlayableBoard();
    }

    document.getElementById("btn-playable-undo")?.addEventListener("click", triggerUndo);

    document.getElementById("btn-playable-redo")?.addEventListener("click", () => {
      cancelSolutionPlayback();
      if (!redoHistory.length || isBoardSolved) return;
      const next = redoHistory.pop();
      applyPlayableMove(next.id, next.delta, true);
    });

    document.getElementById("btn-free-hint")?.addEventListener("click", triggerFreeHint);

    document.getElementById("playable")?.addEventListener("keydown", (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const ch = !ev.shiftKey && ev.key.length === 1 ? ev.key.toUpperCase() : "";
      if (ch === "R") {
        ev.preventDefault();
        loadPlayableBoard(activeBoardIdx, true);
        return;
      }
      if (ch === "G" && !selectorMap.has("G")) {
        ev.preventDefault();
        setGrayscaleProof(!document.body.classList.contains("grayscale-proof"));
        return;
      }
      if (isBoardSolved) return;
      if (ch && selectorMap.has(ch)) {
        ev.preventDefault();
        cancelSolutionPlayback();
        selectedVehId = selectorMap.get(ch);
        renderPlayableBoard();
        return;
      }
      if (ch === "H") {
        ev.preventDefault();
        triggerFreeHint();
        return;
      }
      if (ch === "Z") {
        ev.preventDefault();
        triggerUndo();
        return;
      }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) {
        cancelSolutionPlayback();
        const cur = liveVehicles.find((v) => v.id === selectedVehId);
        if (!cur) return;
        const bounds = getSlideBounds(liveVehicles, cur.id);
        if (cur.axis === "H" && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
          ev.preventDefault();
          const step = ev.key === "ArrowLeft" ? (ev.shiftKey ? bounds.min : -1) : (ev.shiftKey ? bounds.max : 1);
          applyPlayableMove(cur.id, step);
          return;
        }
        if (cur.axis === "V" && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) {
          ev.preventDefault();
          const step = ev.key === "ArrowUp" ? (ev.shiftKey ? bounds.min : -1) : (ev.shiftKey ? bounds.max : 1);
          applyPlayableMove(cur.id, step);
          return;
        }
      }
    });

    document.getElementById("btn-playable-reset")?.addEventListener("click", () => {
      loadPlayableBoard(activeBoardIdx, true);
    });

    document.getElementById("btn-step-witness")?.addEventListener("click", () => {
      if (solutionPlaybackTimer !== null) {
        cancelSolutionPlayback();
        renderPlayableBoard();
        return;
      }
      const def = PLAYABLE_BOARDS[activeBoardIdx];
      if (!def?.witness?.length) return;
      loadPlayableBoard(activeBoardIdx, true);
      isAssistedAttempt = true;
      let stepIdx = 0;
      const STEP_INTERVAL_MS = 3000;
      const advanceStep = () => {
        if (isBoardSolved || stepIdx >= def.witness.length) {
          cancelSolutionPlayback();
          renderPlayableBoard();
          return;
        }
        const [vid, d] = def.witness[stepIdx++];
        applyPlayableMove(vid, d);
      };
      solutionPlaybackTimer = setInterval(advanceStep, STEP_INTERVAL_MS);
      advanceStep();
    });

    loadPlayableBoard(activeBoardIdx);
  }

  // =========================================================================
  // Fleet Filters & Juniper Street Bakery Unlit -> Lit Diorama
  // =========================================================================
  function initFleetFilters() {
    const btns = document.querySelectorAll("[data-fleet-filter]");
    const cards = document.querySelectorAll(".enemy-card");
    if (!btns.length || !cards.length) return;
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.dataset.fleetFilter;
        btns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        cards.forEach((c) => {
          c.hidden = f !== "all" && c.dataset.fleetGroup !== f;
        });
      });
    });
  }

  const celebrationSection = document.getElementById("celebration");
  const curbToggleBtn = document.getElementById("btn-curb-toggle");
  const curbStatusPill = document.getElementById("curb-status-pill");
  let isBakeryLit = true;

  function syncCurbDioramaState() {
    if (!celebrationSection) return;
    celebrationSection.classList.toggle("bakery-lit", isBakeryLit);
    curbToggleBtn?.setAttribute("aria-pressed", isBakeryLit ? "true" : "false");
    if (curbStatusPill) curbStatusPill.textContent = t(isBakeryLit ? "state_cleared" : "state_solving");

    const sBoard = document.getElementById("state-board-focus");
    const sBakery = document.getElementById("state-bakery-sign");
    const sSunTzu = document.getElementById("state-suntzu");
    const sGuard = document.getElementById("state-next-guard");
    if (sBoard) sBoard.textContent = isBakeryLit ? "Cleared · Red car exits east" : "Active 6×6 board only";
    if (sBakery) sBakery.textContent = isBakeryLit ? "Windows lit · Open" : "Hidden while solving";
    if (sSunTzu) sSunTzu.textContent = isBakeryLit ? "Two-balloon exchange" : "Waiting on the sidewalk";
    if (sGuard) sGuard.textContent = isBakeryLit ? "Held Enter will not skip" : "1 free hint · Solution Bulb";
  }

  curbToggleBtn?.addEventListener("click", () => {
    isBakeryLit = !isBakeryLit;
    syncCurbDioramaState();
  });

  // =========================================================================
  // How to Play Interactive Tabs
  // =========================================================================
  const HELP_CHAPTERS = [
    {
      page: "01 / 05",
      part: "START SCREEN",
      title: "Four open 99-round tracks",
      plate: "assets/help/help-startup.png?v=16",
      items: [
        ["Start on any difficulty", "Easy (par 3–8), Medium (par 9–16), Hard (par 17–27), and Extreme (par 28–36) are all open from the first launch, with a Continue button and live save summary."],
        ["Quick toggles and gamepad play", "Adjust Audio, Contrast, and Text 1.25× right on the Start screen, or navigate with D-Pad / Stick, A (Play), B (Close), X (Help), and Y (Settings)."],
        ["Top bar shortcuts", "Help, Settings, Copyrights, and the English / Türkçe switch sit in the top bar, with tooltips on every button."],
      ],
    },
    {
      page: "02 / 05",
      part: "CAR CONTROLS",
      title: "Selecting and sliding vehicles",
      plate: "assets/help/help-intersection.png?v=16",
      items: [
        ["Direct 0–9 and A–Z selection", "Press 0 for the red sports car (★0) or 1–9 and A–Z for blocking vehicles, matching the roof badges and bottom Select car bar."],
        ["Mouse drag or keyboard arrows", "Drag any vehicle along its lane, click an open stop, press Arrows to move 1 cell, or hold Shift + Arrows to slide to the farthest open stop."],
        ["Hints, Solution Bulb, and Ctrl+R", "Press H for one free single-move hint per round and Ctrl+R to reset immediately. The top-bar Solution Bulb unlocks at 29, 99, 199, or 299 moves."],
      ],
    },
    {
      page: "03 / 05",
      part: "2D & 2.5D VIEW",
      title: "2D default camera and 2-column Help guide",
      plate: "assets/help/help-tutorial.png?v=16",
      items: [
        ["2D default, 2.5D on demand (V / LB / RB)", "Boards open in overhead 2D Top-Down by default for clear sightlines; press V or gamepad LB/RB anytime to switch to angled 2.5D without moving any car."],
        ["Two-column Help guide and practice board", "The Help overlay pairs an isolated 4-step practice board with a side-by-side reference for mouse, touch, keyboard, gamepad, hints, and bakery dialogue."],
        ["Clear sightlines", "Three-cell buses stay low enough in 2.5D that empty tiles and smaller cars behind them remain visible and clickable."],
      ],
    },
    {
      page: "04 / 05",
      part: "BAKERY SCENE",
      title: "Juniper Street Bakery and EN/TR dialogue",
      plate: "assets/help/help-celebration.png?v=16",
      items: [
        ["Clearing the east exit", "Moving the red sports car out of Row 3 transitions straight to Juniper Street Bakery as the car pulls up to the curb."],
        ["398 EN/TR Sun Tzu and Bakery Lady exchanges", "Sun Tzu speaks a quote from The Art of War and the Bakery Lady answers 3 seconds later (click or press A to reveal early), translated in both English and Türkçe with murmur voices."],
        ["Held-Enter protection", "Holding Enter at the end of a round will not accidentally skip the celebration or your move summary."],
      ],
    },
    {
      page: "05 / 05",
      part: "SETTINGS",
      title: "Visual styles, language, and live save summary",
      plate: "assets/help/help-settings.png?v=16",
      items: [
        ["Three visual styles and Language", "Choose Hybrid (default), Sculpted 3D, or Illustrated 2.5D and switch English / Türkçe directly in Settings without resetting your board."],
        ["Per-track progress and audio sliders", "See cleared counts on every track button, adjust Music and SFX separately, and toggle High Contrast, Reduced Motion, or Larger Text (1.25×)."],
        ["Full screen, Esc, and F11", "The game opens in Full screen. Press Esc with no modal open to switch to a maximized window, and F11 to return to Full screen."],
      ],
    },
  ];
  let activeHelpIdx = 0;

  function renderActiveHelpPage() {
    const rail = document.getElementById("help-tabs-rail");
    const plateImg = document.getElementById("help-plate-img");
    const plateBtn = document.getElementById("help-plate-btn");
    const badgePage = document.getElementById("help-badge-page");
    const badgePart = document.getElementById("help-badge-part");
    const stageTitle = document.getElementById("help-stage-title");
    const calloutsWrap = document.getElementById("help-callouts");
    if (!rail || !plateImg || !calloutsWrap) return;

    const ch = HELP_CHAPTERS[activeHelpIdx] || HELP_CHAPTERS[0];
    rail.querySelectorAll(".help-tab-btn").forEach((b, idx) => {
      b.setAttribute("aria-pressed", String(idx === activeHelpIdx));
    });

    if (badgePage) badgePage.textContent = `Guide ${ch.page}`;
    if (badgePart) badgePart.textContent = ch.part;
    if (stageTitle) stageTitle.textContent = ch.title;
    plateImg.src = ch.plate;
    plateImg.alt = `${ch.title} — MoonCurb How to Play Plate`;
    if (plateBtn) {
      plateBtn.href = ch.plate;
      plateBtn.dataset.lightboxTitle = `How to Play (${ch.page}) — ${ch.title}`;
    }

    calloutsWrap.replaceChildren();
    ch.items.forEach(([heading, body]) => {
      const box = document.createElement("div");
      box.className = "help-callout-item";
      const h4 = document.createElement("h4");
      h4.textContent = heading;
      const p = document.createElement("p");
      p.textContent = body;
      if (currentLang !== "en") box.lang = "en";
      box.append(h4, p);
      calloutsWrap.appendChild(box);
    });
  }

  function initHelpExplorer() {
    const rail = document.getElementById("help-tabs-rail");
    if (!rail) return;
    rail.replaceChildren();
    HELP_CHAPTERS.forEach((ch, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "help-tab-btn";
      btn.innerHTML = `<span class="help-tab-page">${ch.page}</span><span>${ch.title}</span>`;
      btn.addEventListener("click", () => {
        activeHelpIdx = idx;
        renderActiveHelpPage();
      });
      rail.appendChild(btn);
    });
    renderActiveHelpPage();
  }

  // =========================================================================
  // Gallery Filters & Accessible <dialog> Lightbox Viewer
  // =========================================================================
  const galleryFilters = document.querySelectorAll("[data-filter]");
  galleryFilters.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.filter === "all"));
    btn.addEventListener("click", () => {
      const cat = btn.dataset.filter;
      galleryFilters.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      document.querySelectorAll(".gallery-item").forEach((card) => {
        const match = cat === "all" || card.dataset.category === cat;
        card.hidden = !match;
      });
    });
  });

  function initLightbox() {
    const dialog = document.getElementById("lightbox");
    if (!dialog || typeof dialog.showModal !== "function") return;
    const image = document.getElementById("lightbox-img");
    const player = document.getElementById("lightbox-video");
    const caption = document.getElementById("lightbox-caption");
    const index = document.getElementById("lightbox-index");
    const pagination = index.parentElement;
    const error = document.getElementById("lightbox-error");
    let opener;
    let items = [];
    let current = 0;

    function clearVideo() {
      if (!player.hasAttribute("src")) return;
      player.pause();
      player.removeAttribute("src");
      player.load();
    }

    function show(indexInGroup) {
      current = (indexInGroup + items.length) % items.length;
      const link = items[current];
      const { lightboxTitle } = link.dataset;
      const lightboxVideo = link.hasAttribute("data-lightbox-video");
      const thumb = link.querySelector("img");
      const title = lightboxTitle || "MoonCurb";
      clearVideo();
      image.hidden = Boolean(lightboxVideo);
      player.hidden = !lightboxVideo;
      error.hidden = true;
      if (lightboxVideo) {
        image.removeAttribute("src");
        player.poster = thumb?.currentSrc || thumb?.src || "";
        player.setAttribute("aria-label", title);
        player.src = link.href;
      } else {
        image.alt = thumb?.alt || title;
        image.src = link.href;
      }
      caption.textContent = title;
      index.textContent = `${current + 1} / ${items.length}`;
      pagination.hidden = items.length < 2;
    }

    document.querySelectorAll("a[data-lightbox-title]").forEach((item) => {
      item.setAttribute("aria-haspopup", "dialog");
      item.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const group = item.closest("[data-viewer-group]");
        items = group ? [...group.querySelectorAll("a[data-lightbox-title]")].filter((el) => !el.closest("[hidden]")) : [item];
        opener = item;
        show(items.indexOf(item));
        dialog.showModal();
      });
    });

    document.getElementById("lightbox-prev")?.addEventListener("click", () => show(current - 1));
    document.getElementById("lightbox-next")?.addEventListener("click", () => show(current + 1));
    image.addEventListener("error", () => { if (!image.hidden) error.hidden = false; });
    player.addEventListener("error", () => { if (!player.hidden) error.hidden = false; });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dialog.close();
        return;
      }
      if (items.length < 2 || event.target === player || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const step = (event.key === "ArrowRight") === (document.documentElement.dir !== "rtl") ? 1 : -1;
      show(current + step);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      clearVideo();
      opener?.focus({ preventScroll: true });
    });
  }

  function initVisualStyleShowcase() {
    const STYLE_MODES = {
      illustrated: {
        badge: "Style 03 · Illustrated 2.5D",
        title: "Illustrated 2.5D: painted pieces and tiles",
        desc: "Replaces the 3D car bodies with painted fastback, sedan, van, and bus artwork over painted asphalt tiles while keeping the same controls and markings.",
        thumb: "assets/thumbnails/14-Style-Illustrated-25D.webp?v=16",
        full: "assets/screenshots/14-Style-Illustrated-25D.png?v=16",
        alt: "Illustrated 2.5D visual style showing painted vehicles over painted asphalt tiles",
      },
      hybrid: {
        badge: "Style 01 · Hybrid (Default)",
        title: "Hybrid: sculpted board and illustrated scenes",
        desc: "The default style. Combines the sculpted 3D street board during play with illustrated Start and Juniper Street Bakery scenes.",
        thumb: "assets/thumbnails/03-Gameplay-Medium-Crossings.webp?v=16",
        full: "assets/screenshots/03-Gameplay-Medium-Crossings.png?v=16",
        alt: "Hybrid visual style showing numbered 3D vehicles on the matte gray intersection",
      },
      sculpted: {
        badge: "Style 02 · Sculpted 3D",
        title: "Sculpted 3D: procedural scenes throughout",
        desc: "Uses the sculpted 3D street board along with procedural 3D framing for the Start and Bakery screens.",
        thumb: "assets/thumbnails/13-Style-Sculpted-3D.webp?v=16",
        full: "assets/screenshots/13-Style-Sculpted-3D.png?v=16",
        alt: "Sculpted 3D visual style on Medium Round 15",
      },
      topdown: {
        badge: "Camera · 2D Top-Down (Default)",
        title: "2D overhead view (default)",
        desc: "MoonCurb opens boards in 2D Top-Down by default for instant lane reading. Press V or gamepad LB/RB anytime to switch to angled 2.5D without moving a piece.",
        thumb: "assets/thumbnails/04-Gameplay-TopDown-2D.webp?v=16",
        full: "assets/screenshots/04-Gameplay-TopDown-2D.png?v=16",
        alt: "Default overhead 2D board view on Hard Round 25",
      },
    };

    const btns = document.querySelectorAll("[data-style-mode]");
    const img = document.getElementById("style-showcase-img");
    const link = document.getElementById("style-showcase-link");
    const badge = document.getElementById("style-showcase-badge");
    const title = document.getElementById("style-showcase-title");
    const desc = document.getElementById("style-showcase-desc");
    if (!btns.length || !img || !link) return;

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = STYLE_MODES[btn.dataset.styleMode];
        if (!mode) return;
        btns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        img.src = mode.thumb;
        img.alt = mode.alt;
        link.href = mode.full;
        link.dataset.lightboxTitle = mode.title;
        if (badge) badge.textContent = mode.badge;
        if (title) title.textContent = mode.title;
        if (desc) desc.textContent = mode.desc;
      });
    });
  }

  function initScrollSpyAndBackToTop() {
    const navLinks = [...document.querySelectorAll("[data-nav-section]")];
    const backBtn = document.getElementById("back-to-top");

    if (backBtn) {
      const syncBackBtn = () => {
        backBtn.hidden = window.scrollY < 600;
      };
      window.addEventListener("scroll", syncBackBtn, { passive: true });
      syncBackBtn();
    }

    if (!navLinks.length || !("IntersectionObserver" in window)) return;
    const sectionIds = [...new Set(navLinks.map((a) => a.dataset.navSection))];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return;

    let activeId = "";
    const setActive = (id) => {
      if (activeId === id) return;
      activeId = id;
      navLinks.forEach((link) => {
        const match = link.dataset.navSection === id;
        if (match) {
          link.setAttribute("aria-current", "location");
          if (link.classList.contains("quick-nav-link") && link.offsetParent !== null) {
            link.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" });
          }
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0.1, 0.4] }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  initNavigation();
  initScrollSpyAndBackToTop();
  initStoreHighlight();
  initSoundtrack();
  initTalkingBakeryStage();
  initAtlasExplorer();
  initPlayableSandbox();
  initVisualStyleShowcase();
  initFleetFilters();
  syncCurbDioramaState();
  initHelpExplorer();
  initLightbox();
  if (preferredLang === "en") applyLanguage("en");
  else chooseLanguage(preferredLang, false);
})();
