(function () {
  const I18N = window.MOONCURB_I18N || { languages: [], strings: {}, atlas: {}, playable: [] };
  const translationsUrl = new URL("i18n-translations.js?v=10", document.currentScript.src);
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

  // Sun Tzu Night Dispatch Quote Ticker (12 curated quotes from the 398-quote deck)
  const QUOTE_COUNT = 12;
  let quoteIndex = 0;
  const quoteTextEl = document.getElementById("quote-ticker-line");
  const quotePageEl = document.getElementById("quote-index");

  function renderQuoteLine(index) {
    if (!quoteTextEl) return;
    quoteIndex = (index + QUOTE_COUNT) % QUOTE_COUNT;
    quoteTextEl.textContent = t(`quote_${quoteIndex}`);
    if (quotePageEl) quotePageEl.textContent = `${String(quoteIndex + 1).padStart(2, "0")} / ${QUOTE_COUNT}`;
  }

  if (quotePageEl) {
    quotePageEl.parentElement.hidden = false;
    document.getElementById("quote-prev")?.addEventListener("click", () => renderQuoteLine(quoteIndex - 1));
    document.getElementById("quote-next")?.addEventListener("click", () => renderQuoteLine(quoteIndex + 1));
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
      { src: "assets/media/mooncurb.mp3?v=10", meta: "01 / Gameplay Score · DEAF KEV — Invincible 8bit (432 Hz, [NCS 8BIT])" },
      { src: "assets/media/mooncurb-arcade-432hz.mp3?v=10", meta: "02 / Opening Menu Theme · MoonCurb Retro Arcade (432 Hz, Original)" },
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

  // Exact 16-color Okabe-Ito & Paul Tol colorblind-safe palette from PixelArt16BitBaker.AccessibleVehiclePalette
  const ACCESSIBLE_PALETTE = [
    ["#D91E36", "#ffffff"], // 0: Target Hero Vivid Crimson (twin white stripes + ★0)
    ["#0072B2", "#ffffff"], // 1: Okabe-Ito Deep Blue (diagonal stripes)
    ["#E69F00", "#05060a"], // 2: Okabe-Ito Orange-Gold (polka dots)
    ["#56B4E9", "#05060a"], // 3: Okabe-Ito Sky Blue (crosshatch)
    ["#009E73", "#ffffff"], // 4: Okabe-Ito Bluish-Green (transverse ribs)
    ["#F0E442", "#05060a"], // 5: Okabe-Ito Bright Yellow (checkerboard)
    ["#CC79A7", "#05060a"], // 6: Okabe-Ito Reddish-Purple (chevron herringbone)
    ["#F2F4F8", "#05060a"], // 7: High-Luminance Ivory (diamond trellis)
    ["#D55E00", "#ffffff"], // 8: Okabe-Ito Vermilion Orange (diagonal stripes)
    ["#332288", "#ffffff"], // 9: Paul Tol Deep Indigo (polka dots)
    ["#88CCEE", "#05060a"], // A: Paul Tol Pale Cyan (crosshatch)
    ["#44AA99", "#05060a"], // B: Paul Tol Teal (transverse ribs)
    ["#DDCC77", "#05060a"], // C: Paul Tol Sand Gold (checkerboard)
    ["#AA4499", "#ffffff"], // D: Paul Tol Magenta-Plum (chevron herringbone)
    ["#117733", "#ffffff"], // E: Paul Tol Forest Green (diamond trellis)
    ["#999933", "#05060a"], // F: Paul Tol Olive Gold (diagonal stripes)
  ];

  function accessibleColorForKey(keyChar, isTarget) {
    if (isTarget) return ACCESSIBLE_PALETTE[0];
    const idx = SELECTOR_ALPHABET.indexOf(String(keyChar).toUpperCase());
    const safeIdx = idx <= 0 ? 1 : 1 + ((idx - 1) % (ACCESSIBLE_PALETTE.length - 1));
    return ACCESSIBLE_PALETTE[safeIdx];
  }

  function accessiblePatternForKey(keyChar, isTarget) {
    if (isTarget) return 0;
    const idx = SELECTOR_ALPHABET.indexOf(String(keyChar).toUpperCase());
    return idx <= 0 ? 1 : 1 + ((idx - 1) % 7);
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
    if (stepBtn) stepBtn.disabled = isBoardSolved && solutionPlaybackTimer === null;

    if (quoteBox) {
      if (isBoardSolved) {
        quoteBox.innerHTML = `<strong>Delivery complete · Juniper Street Bakery lit</strong><span>${t(`quote_${activeBoardIdx % 6}`)}</span>`;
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
        const [pBg, pFg] = accessibleColorForKey(ch, isHero);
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
      const [bg, fg] = accessibleColorForKey(badge, isTarget);
      const patIdx = accessiblePatternForKey(badge, isTarget);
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
      renderPlayableBoard();
      let stepIdx = 0;
      const cadence = reducedMotion.matches ? 150 : 360;
      solutionPlaybackTimer = setInterval(() => {
        if (isBoardSolved || stepIdx >= def.witness.length) {
          cancelSolutionPlayback();
          return;
        }
        const [vid, d] = def.witness[stepIdx++];
        applyPlayableMove(vid, d);
      }, cadence);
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
    if (sBoard) sBoard.textContent = isBakeryLit ? "Cleared · East exit roll-off" : "Active 6×6 intersection only";
    if (sBakery) sBakery.textContent = isBakeryLit ? "Warm tungsten spill · Open" : "Hidden until round clears";
    if (sSunTzu) sSunTzu.textContent = isBakeryLit ? "Speech balloon & lip-sync" : "Waiting on night sidewalk";
    if (sGuard) sGuard.textContent = isBakeryLit ? "Held-Enter guard active" : "1 Free Hint · 29/99/199/299 Bulb";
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
      part: "INK GLASS STARTUP",
      title: "Balanced 4-Track Stage & Universal Tooltips",
      plate: "assets/help/help-startup.png?v=10",
      items: [
        ["Centered Ink-glass track cards & amber divider", "Four balanced 99-round track cards (Easy, Medium, Hard, Extreme) float over the twilight skyline with independent saved progress across 16:9, 16:10, and ultrawide displays."],
        ["Isometric miniature previews & Copyrights modal", "Each card previews your active or next 6×6 intersection (Play, Resume, Replay), while Help, Settings, Copyrights, and English / Türkçe sit cleanly in the top utility bar."],
        ["Localized tooltips on every button", "Every interactive button across Startup, Gameplay, Selector pills, Celebration, Help, Settings, and Copyrights includes localized English and Türkçe tooltips."],
      ],
    },
    {
      page: "02 / 05",
      part: "OKABE-ITO & ★0",
      title: "Okabe-Ito Patterns, Double Borders & Axis Chevrons",
      plate: "assets/help/help-intersection.png?v=10",
      items: [
        ["★0 hero beacon & 8 surface patterns", "Key 0 always selects the ★0 crimson hero car; cars 1–9 and A–Z combine Okabe-Ito & Paul Tol colors with 8 geometric roof patterns, double borders, and < > axis chevrons."],
        ["Instant Arrow, Shift+Arrow & lane drag", "Drag along X/Z lanes or press Arrows (1 cell) and Shift + Arrows (full lane) against low-glare matte asphalt and a hazard-striped EXIT gate."],
        ["1 Free Hint (H), Solution Bulb & Ctrl+R", "Get 1 free single-move BFS hint per round, instant Ctrl+R level reset, and a top-bar Golden Solution Bulb after 29 / 99 / 199 / 299 moves."],
      ],
    },
    {
      page: "03 / 05",
      part: "2.5D <-> 2D & HELP",
      title: "On-Demand 2D View, 4-Step Pips & PBR Normals",
      plate: "assets/help/help-tutorial.png?v=10",
      items: [
        ["Smooth 2.5D <-> 2D switch (V) & PBR normals", "Press V or click 2.5D / 2D to tween smoothly between 57° isometric diorama and overhead 2D schematic with procedural tangent-space PBR asphalt and brick normal maps."],
        ["4-step tutorial pips & anti-occlusion", "The Help overlay guides select → slide → undo → exit with 4 progress pips and a recessed compact diorama where 0.56u buses never hide neighboring cars."],
        ["Articulated pedestrians & expressive drivers", "Drivers turn their heads when steering and shake on blocked honks; hatted sidewalk pedestrians walk with articulated legs and wave both arms on clear."],
      ],
    },
    {
      page: "04 / 05",
      part: "398 SUN TZU QUOTES",
      title: "Bakery Arrival & Auto-Fit 398-Quote Balloon",
      plate: "assets/help/help-celebration.png?v=10",
      items: [
        ["EXIT sparkle burst & left-to-right arrival", "Clearing (2, 4) triggers a golden-emerald EXIT arch sparkle burst as ★0 departs, then cuts to ★0 braking with a double headlight blink outside Juniper Street Bakery."],
        ["398 non-repeating quotes & auto-fit balloon", "Master Sun Tzu draws from 398 curated Art of War quotes in a non-repeating full-deck random shuffle inside a dynamic font-scaling speech balloon with 8 formant voice syllables."],
        ["432 Hz audio context & held-Enter guard", "Pairs the upbeat 432 Hz opening arcade theme on Startup with the 432 Hz gameplay score; held Enter never skips the celebration."],
      ],
    },
    {
      page: "05 / 05",
      part: "INK SETTINGS CARDS",
      title: "Nested Settings Cards, Amber Sliders & Window Modes",
      plate: "assets/help/help-settings.png?v=10",
      items: [
        ["Live Difficulty & Board View cards", "Switch between Easy, Medium, Hard, and Extreme or toggle 2.5D Isometric / 2D Top-down inside structured Ink section cards while preserving mid-board saves."],
        ["Bespoke curb-amber audio sliders", "Independent Music and Sound effects sliders with circular ringed knobs control the 432 Hz score and procedural SFX."],
        ["Full screen, Esc & F11", "Launches in Full screen; pressing Esc with no modal open drops cleanly to a Windows Maximized window, and F11 returns to Full screen."],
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
        badge: "Visual Style 03 · Illustrated 2.5D",
        title: "Illustrated 2.5D: Lantern-Lit Bistro Corners",
        desc: "Pairs Okabe-Ito patterned clearcoat 3D vehicles, ★0 hero beacon, and tangent-space normal-mapped asphalt with a hand-crafted golden-hour downtown street illustration.",
        thumb: "assets/thumbnails/14-Style-Illustrated-25D.webp?v=10",
        full: "assets/screenshots/14-Style-Illustrated-25D.png?v=10",
        alt: "Illustrated 2.5D visual style showing Okabe-Ito patterned sculpted 3D cars framed by lantern-lit downtown bistro cafes",
      },
      hybrid: {
        badge: "Visual Style 01 · Hybrid (Default)",
        title: "Hybrid: Clean Tabletop Plinth + Studio Backdrops",
        desc: "The default shipping balance: studio-illustrated Startup and Juniper Street Bakery scenes paired with a normal-mapped architectural street plinth and hazard-striped EXIT gate.",
        thumb: "assets/thumbnails/03-Gameplay-Medium-Crossings.webp?v=10",
        full: "assets/screenshots/03-Gameplay-Medium-Crossings.png?v=10",
        alt: "Hybrid visual style showing Okabe-Ito patterned sculpted 3D vehicles, normal-mapped brick corners, and color-coded selector pills",
      },
      sculpted: {
        badge: "Visual Style 02 · Sculpted 3D (PBR)",
        title: "Sculpted 3D: Beveled ArrayMesh & PBR Normal Maps",
        desc: "Pure procedural 3D presentation with beveled ArrayMesh cars, 8 geometric surface patterns, tangent-space PBR normal maps for weathered asphalt and brick masonry, and Fresnel clearcoat.",
        thumb: "assets/thumbnails/13-Style-Sculpted-3D.webp?v=10",
        full: "assets/screenshots/13-Style-Sculpted-3D.png?v=10",
        alt: "Sculpted 3D PBR visual style showing tangent-space normal-mapped brick and weathered asphalt with Okabe-Ito 3D vehicles",
      },
      topdown: {
        badge: "Camera Mode · 2D Top-Down (Press V)",
        title: "On-Demand 2D Overhead Schematic",
        desc: "Press V or click 2.5D / 2D to tween smoothly from 57° isometric to 89.85° straight overhead—making the 8 geometric roof patterns, ★0 badge, and < > axis chevrons crystal-clear.",
        thumb: "assets/thumbnails/04-Gameplay-TopDown-2D.webp?v=10",
        full: "assets/screenshots/04-Gameplay-TopDown-2D.png?v=10",
        alt: "On-demand 2D top-down camera mode showing Okabe-Ito geometric patterns and 0-9 / A-C roof badges",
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

  initNavigation();
  initStoreHighlight();
  initSoundtrack();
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
