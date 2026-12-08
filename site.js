(() => {
  const translations = {
    en: {
      pauseAnimation: "Pause animation",
      playAnimation: "Play animation",
      copySuccess: "Copied:",
      copyFailure: "Email:",
    },
    ru: {
      title: "Григорий Данилин — Junior ML / AI Engineer",
      description: "Григорий Данилин, Junior ML / AI Engineer в Париже. Локальные ML-системы, мультимодальные пайплайны и инференс на устройстве.",
      ogLocale: "ru_RU",
      ogDescription: "Избранные проекты: 3D-реконструкция по фотографиям, обработка речи на устройстве и ML-инфраструктура.",
      language: "Язык",
      status: "Открыт к позициям Junior",
      name: "Григорий Данилин",
      role: "Junior ML / AI Engineer · Париж, Франция",
      bio: "Я создаю ML-системы с локальной обработкой: от преобразования фотографий в редактируемые 3D-модели до распознавания речи и запуска языковых моделей на устройстве.",
      pageNavigation: "Навигация по странице",
      viewProjects: "Смотреть проекты",
      contact: "Контакты",
      memeLab: "Мем-лаборатория",
      pauseAnimation: "Пауза",
      playAnimation: "Продолжить",
      featuredProjects: "Избранные проекты",
      photoTo3d: "Преобразует фотографии мебели и архитектурных объектов в редактируемые сцены Blender и модели GLB. Мультимодальная модель извлекает типизированные параметры, детерминированный компилятор строит сцену, а IoU силуэтов оценивает совпадение рендеров с фотографиями по ракурсам.",
      meetSummary: "Приложение для macOS записывает звук микрофона и системы на отдельные дорожки. Локальная транскрипция, разделение спикеров и суммаризация превращают встречи в заметки Markdown с решениями и задачами.",
      hereticTitle: "Heretic — бэкенд для Apple Silicon",
      heretic: "Доработал форк Heretic для локального запуска языковых моделей на Apple Silicon с PyTorch MPS. Вклад включает ограничения памяти Metal, деквантизацию FP8-чекпойнтов на CPU и smoke-тест выполнения на MPS.",
      otherProjects: "Другие проекты",
      dailyDigest: "Пайплайн на Rust собирает новости об ИИ и технологиях и группирует похожие статьи с помощью TF-IDF. TextRank составляет краткие выжимки из исходного текста без облачных языковых моделей.",
      skills: "Навыки",
      mlNlp: "Машинное обучение и NLP",
      mlNlpTools: "Python, PyTorch, Hugging Face Transformers, мультимодальные модели, TF-IDF",
      onDevice: "Инференс на устройстве",
      onDeviceTools: "PyTorch MPS, llama.cpp, распознавание речи и разделение спикеров",
      systems: "Системная разработка и инструменты",
      email: "Почта",
      copyEmail: "Скопировать адрес",
      copySuccess: "Скопировано:",
      copyFailure: "Почта:",
    },
    fr: {
      title: "Grigorii Danilin — Ingénieur ML / IA junior",
      description: "Grigorii Danilin, ingénieur ML / IA junior à Paris. Systèmes de ML locaux, pipelines multimodaux et inférence sur l’appareil.",
      ogLocale: "fr_FR",
      ogDescription: "Une sélection de projets : reconstruction 3D à partir de photos, traitement de la parole sur l’appareil et infrastructure ML.",
      language: "Langue",
      status: "Ouvert aux postes juniors",
      name: "Grigorii Danilin",
      role: "Ingénieur ML / IA junior · Paris, France",
      bio: "Je conçois des systèmes de ML qui s’exécutent en local : de la reconstruction 3D à partir de photos à la reconnaissance vocale et à l’inférence de modèles de langage sur l’appareil.",
      pageNavigation: "Navigation sur la page",
      viewProjects: "Voir les projets",
      contact: "Contact",
      memeLab: "Labo meme",
      pauseAnimation: "Pause",
      playAnimation: "Reprendre",
      featuredProjects: "Sélection de projets",
      photoTo3d: "Le logiciel transforme des photos de mobilier et d’éléments architecturaux en scènes Blender modifiables et en modèles GLB. Un modèle vision-langage extrait des paramètres typés, un compilateur déterministe construit la scène et l’IoU des silhouettes mesure la correspondance avec les photos pour chaque vue.",
      meetSummary: "Cette application macOS enregistre le microphone et le son du système sur des pistes distinctes. La transcription, l’identification des locuteurs et la synthèse s’exécutent en local pour produire des notes Markdown avec les décisions et les actions à mener.",
      hereticTitle: "Heretic — backend pour Apple Silicon",
      heretic: "J’ai étendu un fork de Heretic pour exécuter des modèles de langage en local sur Apple Silicon avec PyTorch MPS. Mon travail comprend la gestion des limites de mémoire Metal, la déquantification des checkpoints FP8 sur CPU et un test rapide de l’exécution sur MPS.",
      otherProjects: "Autres projets",
      dailyDigest: "Ce pipeline Rust collecte l’actualité de l’IA et de la tech et regroupe les articles similaires avec TF-IDF. TextRank en extrait les passages clés sans recourir à des modèles de langage dans le cloud.",
      skills: "Compétences",
      mlNlp: "Apprentissage automatique et TAL",
      mlNlpTools: "Python, PyTorch, Hugging Face Transformers, modèles vision-langage, TF-IDF",
      onDevice: "Inférence sur l’appareil",
      onDeviceTools: "PyTorch MPS, llama.cpp, reconnaissance vocale et identification des locuteurs",
      systems: "Développement système et outils",
      email: "E-mail",
      copyEmail: "Copier l’adresse e-mail",
      copySuccess: "Copié :",
      copyFailure: "E-mail :",
    },
  };

  const localizedNodes = Array.from(document.querySelectorAll("[data-i18n]"), (node) => {
    const { i18n: key, i18nAttr: attr } = node.dataset;
    return { node, key, attr, english: attr ? node.getAttribute(attr) : node.textContent };
  });
  const languageSelect = document.querySelector("#language-select");
  const languagePicker = document.querySelector("[data-language-picker]");
  const storageKey = "ml-resume-language";
  const email = document.querySelector("#email-link").getAttribute("href").slice("mailto:".length);
  const copyButton = document.querySelector("[data-copy]");
  const toast = document.querySelector(".toast");
  const catToggle = document.querySelector("[data-cat-toggle]");
  const catImage = document.querySelector("[data-cat-animation]");
  const catScene = document.querySelector(".cat-lab");
  const catAnimated = "assets/spincat.webp";
  const catStill = "assets/spincat-still.webp";
  let locale = "en";
  let copySucceeded = false;
  let toastTimer;
  let catPaused = false;
  let catVisible = true;

  for (const source of [catAnimated, catStill]) {
    const image = new Image();
    image.src = source;
  }

  const refreshCatLabel = () => {
    catToggle.textContent = translations[locale][catPaused ? "playAnimation" : "pauseAnimation"];
  };

  const updateCopyToast = () => {
    const strings = translations[locale];
    toast.textContent = `${copySucceeded ? strings.copySuccess : strings.copyFailure} ${email}`;
  };

  const applyLocale = (requested) => {
    const next = Object.hasOwn(translations, requested) ? requested : "en";
    languageSelect.value = next;
    if (next === locale) return;

    locale = next;
    document.documentElement.lang = locale;
    const strings = translations[locale];
    for (const { node, key, attr, english } of localizedNodes) {
      const value = strings[key] ?? english;
      if (attr) node.setAttribute(attr, value);
      else node.textContent = value;
    }
    refreshCatLabel();
    if (toast.classList.contains("show")) updateCopyToast();
  };

  try {
    applyLocale(localStorage.getItem(storageKey));
  } catch {
    // Storage can be blocked; English is already rendered in the HTML.
  }
  languageSelect.addEventListener("change", () => {
    applyLocale(languageSelect.value);
    try {
      localStorage.setItem(storageKey, locale);
    } catch {
      // The selection still applies to the current page.
    }
  });
  languagePicker.hidden = false;

  copyButton.addEventListener("click", async () => {
    let copied = false;

    try {
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      const area = document.createElement("textarea");
      area.value = email;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:0;left:-9999px";
      document.body.append(area);
      area.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      area.remove();
      copyButton.focus();
    }

    copySucceeded = copied;
    updateCopyToast();
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  });
  copyButton.hidden = false;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const showCat = (animate) => {
    const source = animate ? catAnimated : catStill;
    if (catImage.getAttribute("src") !== source) catImage.src = source;
  };

  const syncCat = () => {
    showCat(!reduceMotion.matches && !catPaused && catVisible && !document.hidden);
  };

  const syncMotionPreference = () => {
    catToggle.hidden = reduceMotion.matches;
    refreshCatLabel();
    syncCat();
  };

  catToggle.addEventListener("click", () => {
    catPaused = !catPaused;
    refreshCatLabel();
    syncCat();
  });

  new IntersectionObserver(([entry]) => {
    catVisible = entry.isIntersecting;
    syncCat();
  }).observe(catScene);

  document.addEventListener("visibilitychange", syncCat);

  reduceMotion.addEventListener("change", syncMotionPreference);
  syncMotionPreference();
})();
