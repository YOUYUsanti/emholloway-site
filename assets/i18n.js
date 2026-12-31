// Shared EN / ZH dictionary and language switcher — E. M. Holloway (1816)
(function () {
  const STORAGE_KEY = "emh_lang";

  const I18N = {
    en: {
      docTitleHome: "E. M. Holloway — The Sin-Eater of the Sunless Year",
      docTitleOst: "Companion Score — E. M. Holloway",
      navOst: "Score",
      navHome: "Author",
      eyebrow: "1816 · The Year Without a Summer",
      heroTitle: "The Sin-Eater of the Sunless Year",
      heroSubtitle:
        "A forthcoming gothic novel set in a frost-locked London of tallow lamps, salt ledgers, and ash falling in June. Listen to the original twenty-movement companion score below.",
      heroCta: "Listen to the Companion Score",
      featuredHeading: "Selected Movements",
      featuredMore: "All 20 tracks →",
      ostTitle: "Original Companion Score",
      ostMeta: "20 Movements · Instrumental",
      actAll: "All",
      modeOrder: "Order",
      modeRepeat: "Repeat One",
      modeShuffle: "Shuffle",
      copyLink: "Copy link",
      linkCopied: "Track link copied",
      statusReady: "",
      statusLoading: "Loading movement…",
      statusError: "Audio could not be loaded. Check connection and tap play to retry.",
      emptyFilter: "No movements in this act.",
      footerLine: "© 2026 E. M. Holloway · emholloway.com",
      footerNote: "Original Companion Edition",
      notFoundText: "This page is lost in the June fog.",
      notFoundHome: "Return home",
      notFoundOst: "Open the score",
      albumTitle: "The Sin-Eater of the Sunless Year — Original Companion Score",
      prevLabel: "Previous track",
      nextLabel: "Next track",
      playLabel: "Play",
      pauseLabel: "Pause",
      seekLabel: "Seek position",
      volLabel: "Volume",
    },
    zh: {
      docTitleHome: "E. M. Holloway —《无夏之年的食罪人》",
      docTitleOst: "原声配乐集 — E. M. Holloway",
      navOst: "原声",
      navHome: "主页",
      eyebrow: "1816 · 无夏之年",
      heroTitle: "无夏之年的食罪人",
      heroSubtitle:
        "一部即将问世的 1816 哥特长篇：牛油残灯、粗盐账簿与六月黑雪。先在这里聆听为本书谱写的二十乐章原声配乐。",
      heroCta: "聆听原声配乐集",
      featuredHeading: "精选乐章",
      featuredMore: "全部 20 首 →",
      ostTitle: "原声配乐集",
      ostMeta: "20 首乐章 · 纯器乐",
      actAll: "全部",
      modeOrder: "顺序",
      modeRepeat: "单曲循环",
      modeShuffle: "随机",
      copyLink: "复制链接",
      linkCopied: "已复制本曲链接",
      statusReady: "",
      statusLoading: "正在载入乐章…",
      statusError: "音频载入失败，请检查网络后点击播放重试。",
      emptyFilter: "该幕暂无乐章。",
      footerLine: "© 2026 E. M. Holloway · emholloway.com",
      footerNote: "原创配乐典藏页",
      notFoundText: "这一页走丢在六月的黑雪雾里了。",
      notFoundHome: "返回主页",
      notFoundOst: "前往原声页",
      albumTitle: "《无夏之年的食罪人》原创配乐集",
      prevLabel: "上一首",
      nextLabel: "下一首",
      playLabel: "播放",
      pauseLabel: "暂停",
      seekLabel: "播放进度",
      volLabel: "音量",
    },
  };

  function getLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "zh") return saved;
    } catch (_) {}
    return "en";
  }

  function applyLang(lang) {
    const safeLang = lang === "zh" ? "zh" : "en";
    const dict = I18N[safeLang];
    document.documentElement.lang = safeLang === "zh" ? "zh-CN" : "en";

    const page = document.body.dataset.page;
    if (page === "home") {
      document.title = dict.docTitleHome;
    } else if (page === "ost") {
      document.title = dict.docTitleOst;
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const isMatch = btn.getAttribute("data-lang") === safeLang;
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });

    try {
      localStorage.setItem(STORAGE_KEY, safeLang);
    } catch (_) {}

    window.dispatchEvent(new CustomEvent("emh:langchange", { detail: { lang: safeLang, dict } }));
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  }

  function initLangToggle() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLang(btn.getAttribute("data-lang"));
      });
    });
    applyLang(getLang());
  }

  window.EMH_I18N = {
    dict: (lang) => I18N[lang === "zh" ? "zh" : "en"],
    getLang,
    applyLang,
    formatDuration,
    init: initLangToggle,
  };
})();
