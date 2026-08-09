(function () {
  "use strict";

  const config = window.BIRTHDAY_CONFIG;

  if (!config) {
    document.body.textContent = "Không tìm thấy BIRTHDAY_CONFIG trong config.js.";
    return;
  }

  const sceneOrder = ["opening", "heart", "tree", "memories", "note", "cake", "finale"];
  const scenes = new Map(
    Array.from(document.querySelectorAll("[data-scene]")).map((scene) => [scene.dataset.scene, scene])
  );
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const activeTimers = new Set();

  const elements = {
    experience: document.getElementById("experience"),
    progressFill: document.getElementById("progressFill"),
    progressCount: document.getElementById("progressCount"),
    audioToggle: document.getElementById("audioToggle"),
    lyricsToggle: document.getElementById("lyricsToggle"),
    skipButton: document.getElementById("skipButton"),
    startButton: document.getElementById("startButton"),
    heartButton: document.getElementById("heartButton"),
    openNoteButton: document.getElementById("openNoteButton"),
    makeWishButton: document.getElementById("makeWishButton"),
    blowButton: document.getElementById("blowButton"),
    albumButton: document.getElementById("albumButton"),
    letterButton: document.getElementById("letterButton"),
    replayButton: document.getElementById("replayButton"),
    memoryStack: document.getElementById("memoryStack"),
    memoryTemplate: document.getElementById("memoryCardTemplate"),
    typedMessage: document.getElementById("typedMessage"),
    noteSignature: document.getElementById("noteSignature"),
    statusMessage: document.getElementById("statusMessage"),
    treeLeaves: document.querySelector(".tree-leaves"),
    treeSparks: document.querySelector(".tree-sparks"),
    albumDialog: document.getElementById("albumDialog"),
    letterDialog: document.getElementById("letterDialog"),
    albumPrevious: document.getElementById("albumPrevious"),
    albumNext: document.getElementById("albumNext"),
    albumImage: document.getElementById("albumImage"),
    albumNumber: document.getElementById("albumNumber"),
    albumCaption: document.getElementById("albumCaption"),
    albumDetail: document.getElementById("albumDetail"),
    albumDots: document.getElementById("albumDots"),
    albumStatus: document.getElementById("albumStatus"),
    albumSlide: document.getElementById("albumSlide"),
    letterTitle: document.getElementById("letterTitle"),
    letterBody: document.getElementById("letterBody"),
    letterSignature: document.getElementById("letterSignature"),
    confettiCanvas: document.getElementById("confettiCanvas"),
    gardenButton: document.getElementById("gardenButton"),
    butterflyGarden: document.getElementById("butterflyGarden"),
    butterflyField: document.getElementById("butterflyField"),
    cubeGallery: document.getElementById("cubeGallery"),
    gardenEnding: document.getElementById("gardenEnding"),
    gardenReplayButton: document.getElementById("gardenReplayButton"),
    finaleLyricsButton: document.getElementById("finaleLyricsButton"),
    lyricsDialog: document.getElementById("lyricsDialog"),
    songMedia: document.getElementById("songMedia"),
    lyricsLogoMask: document.getElementById("lyricsLogoMask"),
    lyricsPlayButton: document.getElementById("lyricsPlayButton"),
    songProgress: document.getElementById("songProgress"),
    songElapsed: document.getElementById("songElapsed"),
    songDuration: document.getElementById("songDuration"),
    lyricsScroll: document.getElementById("lyricsScroll"),
    lyricsTitle: document.getElementById("lyricsTitle"),
    lyricsArtist: document.getElementById("lyricsArtist"),
    lyricsTrackTitle: document.getElementById("lyricsTrackTitle"),
    lyricsTrackArtist: document.getElementById("lyricsTrackArtist")
  };

  let currentScene = "opening";
  let isTransitioning = false;
  let albumIndex = 0;
  let holdTimer = 0;
  let statusTimer = 0;
  let swipeStartX = null;
  let hasStarted = false;
  let holdPointerId = null;
  let activeLyricIndex = -1;

  function schedule(callback, delay) {
    const timer = window.setTimeout(() => {
      activeTimers.delete(timer);
      callback();
    }, Math.max(0, delay));
    activeTimers.add(timer);
    return timer;
  }

  function wait(delay) {
    return new Promise((resolve) => window.setTimeout(resolve, Math.max(0, delay)));
  }

  function clearScheduledWork() {
    activeTimers.forEach((timer) => window.clearTimeout(timer));
    activeTimers.clear();
  }

  function setText(id, value) {
    const target = document.getElementById(id);
    if (target && typeof value === "string") {
      target.textContent = value;
    }
  }

  function setTheme() {
    const theme = config.theme || {};
    const variableMap = {
      night: "--night",
      nightSoft: "--night-soft",
      rose: "--rose",
      roseDeep: "--rose-deep",
      violet: "--violet",
      candle: "--candle",
      paper: "--paper",
      ink: "--ink"
    };

    Object.entries(variableMap).forEach(([key, variable]) => {
      if (theme[key]) {
        document.documentElement.style.setProperty(variable, theme[key]);
      }
    });

    if (config.timing?.sceneTransition) {
      document.documentElement.style.setProperty("--scene-duration", `${config.timing.sceneTransition}ms`);
    }
    if (config.timing?.wishHold) {
      document.documentElement.style.setProperty("--hold-duration", `${config.timing.wishHold}ms`);
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && theme.night) {
      themeMeta.setAttribute("content", theme.night);
    }
  }

  function applyContent() {
    const recipientName = config.recipient?.name || "người đặc biệt";
    document.title = config.meta?.title || `Mầm tim dành cho ${recipientName}`;

    const descriptionMeta = document.querySelector('meta[name="description"]');
    if (descriptionMeta && config.meta?.description) {
      descriptionMeta.setAttribute("content", config.meta.description);
    }

    document.querySelectorAll("[data-recipient]").forEach((target) => {
      target.textContent = recipientName;
    });
    document.querySelectorAll("[data-age]").forEach((target) => {
      target.textContent = String(config.recipient?.age || 15);
    });

    setText("openingEyebrow", config.content?.openingEyebrow);
    setText("openingCopy", config.content?.openingCopy);
    setText("heartTitle", config.content?.heartTitle);
    setText("heartHint", config.content?.heartHint);
    setText("treeTitle", config.content?.treeTitle);
    setText("treeCopy", config.content?.treeCopy);
    setText("memoriesTitle", config.content?.memoryTitle);
    setText("memoryLead", config.content?.memoryLead);
    setText("finaleWish", config.content?.finalWish);
    setText("finaleSignature", config.sender?.name ? `Từ ${config.sender.name}.` : "");
    setText("noteSignature", config.sender?.shortName ? `${config.sender.shortName} vẫn còn ở đây.` : "");

    elements.skipButton.hidden = true;
    elements.albumButton.hidden = config.features?.showAlbum === false || !config.memories?.length;
    elements.letterButton.hidden = config.features?.showLetter === false;
    const hasSong = config.audio?.enabled === true && Boolean(config.audio?.src);
    const hasLyrics = hasSong && Array.isArray(config.lyrics?.lines) && config.lyrics.lines.length > 0;
    elements.lyricsToggle.hidden = true;
    elements.finaleLyricsButton.hidden = !hasLyrics;
    if (hasSong) {
      elements.songMedia.src = config.audio.src;
      elements.songMedia.volume = Math.min(1, Math.max(0, Number(config.audio.volume) || 0.18));
      elements.songMedia.loop = config.audio.loop === true;
    }
    const songTitle = config.audio?.title || "Sinh Nhật Ma Ma";
    const songArtist = config.audio?.artist || "";
    elements.lyricsTitle.textContent = songTitle;
    elements.lyricsTrackTitle.textContent = songTitle;
    elements.lyricsArtist.textContent = songArtist;
    elements.lyricsTrackArtist.textContent = songArtist;
  }

  function placeholderImage(label) {
    const safeLabel = String(label || "Kỷ niệm").replace(/[<>&"']/g, "");
    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#27264f"/><stop offset="1" stop-color="#c84f82"/></linearGradient></defs>',
      '<rect width="800" height="1000" fill="url(#g)"/>',
      '<path d="M400 660C315 584 170 486 170 345C170 255 237 200 314 200C357 200 392 228 400 263C408 228 443 200 486 200C563 200 630 255 630 345C630 486 485 584 400 660Z" fill="#ffb4ca" opacity=".72"/>',
      `<text x="400" y="790" text-anchor="middle" fill="#fff8fc" font-family="sans-serif" font-size="34">${safeLabel}</text>`,
      '</svg>'
    ].join("");
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function attachImageFallback(image, label) {
    image.addEventListener("error", () => {
      if (image.dataset.fallbackApplied === "true") {
        return;
      }
      image.dataset.fallbackApplied = "true";
      image.src = placeholderImage(label);
      showStatus("Không tải được một ảnh. Trang đã dùng ảnh thay thế để trải nghiệm không bị gián đoạn.");
    });
  }

  function renderMemories() {
    const memories = Array.isArray(config.memories) ? config.memories : [];
    elements.memoryStack.replaceChildren();
    elements.albumDots.replaceChildren();

    memories.slice(0, 3).forEach((memory, index) => {
      const fragment = elements.memoryTemplate.content.cloneNode(true);
      const card = fragment.querySelector(".memory-card");
      const image = fragment.querySelector("img");
      const caption = fragment.querySelector(".memory-card__caption");
      const number = fragment.querySelector(".memory-card__index");

      card.style.setProperty("--delay", `${index * (config.timing?.memoryRevealGap || 620)}ms`);
      card.setAttribute("aria-label", `Mở kỷ niệm ${index + 1}: ${memory.caption}`);
      image.src = memory.src;
      image.alt = memory.alt || memory.caption || `Kỷ niệm ${index + 1}`;
      image.loading = index === 0 ? "eager" : "lazy";
      caption.textContent = memory.caption || `Kỷ niệm ${index + 1}`;
      number.textContent = String(index + 1).padStart(2, "0");
      attachImageFallback(image, memory.caption);
      card.addEventListener("click", () => openAlbum(index));
      elements.memoryStack.appendChild(fragment);
    });

    memories.forEach((memory, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", `Xem ảnh ${index + 1}: ${memory.caption || "Kỷ niệm"}`);
      dot.addEventListener("click", () => updateAlbum(index));
      elements.albumDots.appendChild(dot);
    });
  }

  function renderLetter() {
    const letter = config.content?.letter || {};
    elements.letterTitle.textContent = letter.title || "Một bức thư dành cho em";
    elements.letterBody.replaceChildren();

    (letter.paragraphs || []).forEach((paragraph) => {
      const node = document.createElement("p");
      node.textContent = paragraph;
      elements.letterBody.appendChild(node);
    });

    elements.letterSignature.textContent = letter.signature || config.sender?.name || "";
  }

  function formatTime(seconds) {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const minutes = Math.floor(safeSeconds / 60);
    return `${minutes}:${String(Math.floor(safeSeconds % 60)).padStart(2, "0")}`;
  }

  function renderLyrics() {
    const lines = Array.isArray(config.lyrics?.lines) ? config.lyrics.lines : [];
    elements.lyricsScroll.replaceChildren();

    lines.forEach((line, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lyric-line";
      button.dataset.lyricIndex = String(index);
      button.dataset.time = String(line.time);
      button.setAttribute("aria-label", `Tua tới ${formatTime(line.time)}: ${line.text}`);

      if (line.section) {
        const section = document.createElement("span");
        section.className = "lyric-line__section";
        section.textContent = line.section;
        button.appendChild(section);
      }

      const text = document.createElement("span");
      text.className = "lyric-line__text";
      text.textContent = line.text;
      button.appendChild(text);
      button.addEventListener("click", async () => {
        elements.songMedia.currentTime = Math.max(0, Number(line.time) - (Number(config.lyrics?.offset) || 0));
        await audio.unmute();
        updateLyricsFromTime(true);
      });
      elements.lyricsScroll.appendChild(button);
    });
  }

  function updateLyricsFromTime(forceScroll = false) {
    const lines = Array.isArray(config.lyrics?.lines) ? config.lyrics.lines : [];
    if (!lines.length) return;
    const lyricTime = elements.songMedia.currentTime + (Number(config.lyrics?.offset) || 0);
    let nextIndex = -1;

    for (let index = 0; index < lines.length; index += 1) {
      if (lyricTime >= Number(lines[index].time)) nextIndex = index;
      else break;
    }

    if (nextIndex !== activeLyricIndex || forceScroll) {
      activeLyricIndex = nextIndex;
      document.querySelectorAll(".lyric-line").forEach((line, index) => {
        line.classList.toggle("is-active", index === nextIndex);
        line.classList.toggle("is-past", index < nextIndex);
        line.setAttribute("aria-current", index === nextIndex ? "true" : "false");
      });
      const activeLine = elements.lyricsScroll.querySelector(`[data-lyric-index="${nextIndex}"]`);
      activeLine?.scrollIntoView({
        behavior: reducedMotionQuery.matches ? "auto" : "smooth",
        block: "center"
      });
    }

    const duration = Number.isFinite(elements.songMedia.duration) ? elements.songMedia.duration : 151;
    elements.songProgress.max = String(duration);
    elements.songProgress.value = String(elements.songMedia.currentTime);
    elements.songElapsed.textContent = formatTime(elements.songMedia.currentTime);
    elements.songDuration.textContent = formatTime(duration);
    const endCardLeadTime = Math.max(0, Number(config.audio?.endCardLeadTime) || 6.5);
    elements.lyricsLogoMask.classList.toggle("is-visible", duration - elements.songMedia.currentTime <= endCardLeadTime);
  }

  function openLyrics() {
    if (!audio.available) return;
    openDialog(elements.lyricsDialog);
    updateLyricsFromTime(true);
  }

  function renderButterflies() {
    elements.butterflyField.replaceChildren();
    if (config.features?.butterflies === false) return;

    const random = seededRandom(1402);
    const count = Math.min(30, Math.max(6, Number(config.features?.butterflyCount) || 18));
    const colors = ["#ff8fb7", "#ffd166", "#a99ce5", "#83b6ff", "#fff1f6"];

    for (let index = 0; index < count; index += 1) {
      const butterfly = document.createElement("span");
      const leftWing = document.createElement("span");
      const body = document.createElement("span");
      const rightWing = document.createElement("span");
      butterfly.className = "butterfly";
      leftWing.className = "butterfly__wing butterfly__wing--left";
      body.className = "butterfly__body";
      rightWing.className = "butterfly__wing butterfly__wing--right";
      butterfly.append(leftWing, body, rightWing);
      butterfly.style.setProperty("--start-x", `${Math.round(random() * 92)}%`);
      butterfly.style.setProperty("--start-y", `${Math.round(8 + random() * 78)}%`);
      butterfly.style.setProperty("--flight-x-one", `${Math.round(-28 + random() * 56)}vw`);
      butterfly.style.setProperty("--flight-y-one", `${Math.round(-13 + random() * 26)}vh`);
      butterfly.style.setProperty("--flight-x-two", `${Math.round(-30 + random() * 60)}vw`);
      butterfly.style.setProperty("--flight-y-two", `${Math.round(-18 + random() * 36)}vh`);
      butterfly.style.setProperty("--flight-duration", `${9 + random() * 10}s`);
      butterfly.style.setProperty("--flight-delay", `${-random() * 14}s`);
      butterfly.style.setProperty("--butterfly-size", `${0.72 + random() * 0.75}rem`);
      butterfly.style.setProperty("--butterfly-color", colors[index % colors.length]);
      butterfly.style.setProperty("--butterfly-opacity", String(0.48 + random() * 0.5));
      elements.butterflyField.appendChild(butterfly);
    }
  }

  function renderCubeGallery() {
    elements.cubeGallery.replaceChildren();
    const cubes = Array.isArray(config.cubeGallery) ? config.cubeGallery : [];
    const fallbackImages = (config.memories || []).map((memory) => memory.src);
    const faceClasses = ["front", "back", "right", "left", "top", "bottom"];

    cubes.slice(0, 6).forEach((cubeData, cubeIndex) => {
      const card = document.createElement("button");
      const stage = document.createElement("span");
      const cube = document.createElement("span");
      const caption = document.createElement("span");
      const hint = document.createElement("span");
      const images = Array.isArray(cubeData.images) && cubeData.images.length ? cubeData.images : fallbackImages;

      card.type = "button";
      card.className = "photo-cube-card";
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-label", `Dừng xoay khối ảnh: ${cubeData.title || `Kỷ niệm ${cubeIndex + 1}`}`);
      stage.className = "photo-cube-stage";
      cube.className = "photo-cube";
      cube.style.setProperty("--cube-delay", `${-cubeIndex * 4.2}s`);
      cube.style.setProperty("--cube-duration", `${18 + cubeIndex * 3}s`);

      faceClasses.forEach((faceName, faceIndex) => {
        const face = document.createElement("span");
        const image = document.createElement("img");
        const source = images[faceIndex % Math.max(1, images.length)];
        face.className = `photo-cube__face photo-cube__face--${faceName}`;
        image.src = source || placeholderImage(cubeData.title);
        image.alt = "";
        image.loading = "lazy";
        attachImageFallback(image, cubeData.title || "Kỷ niệm");
        face.appendChild(image);
        cube.appendChild(face);
      });

      caption.className = "photo-cube-card__caption";
      caption.textContent = cubeData.title || `Khối kỷ niệm ${cubeIndex + 1}`;
      hint.className = "photo-cube-card__hint";
      hint.textContent = "Chạm để dừng";
      stage.appendChild(cube);
      card.append(stage, caption, hint);
      card.addEventListener("click", () => {
        const paused = card.classList.toggle("is-paused");
        card.setAttribute("aria-pressed", String(paused));
        card.setAttribute("aria-label", `${paused ? "Tiếp tục" : "Dừng"} xoay khối ảnh: ${caption.textContent}`);
        hint.textContent = paused ? "Chạm để xoay tiếp" : "Chạm để dừng";
      });
      elements.cubeGallery.appendChild(card);
    });
  }

  function seededRandom(seed) {
    let value = seed % 2147483647;
    if (value <= 0) value += 2147483646;
    return function next() {
      value = (value * 16807) % 2147483647;
      return (value - 1) / 2147483646;
    };
  }

  function heartPoint(time) {
    const x = 220 + 10.2 * 16 * Math.pow(Math.sin(time), 3);
    const y = 172 - 8.1 * (13 * Math.cos(time) - 5 * Math.cos(2 * time) - 2 * Math.cos(3 * time) - Math.cos(4 * time));
    return { x, y };
  }

  function heartPath(x, y, size) {
    const top = y - size * 0.26;
    const bottom = y + size * 0.55;
    const left = x - size * 0.52;
    const right = x + size * 0.52;
    return [
      `M ${x} ${bottom}`,
      `C ${x - size * 0.2} ${y + size * 0.34}, ${left} ${y + size * 0.1}, ${left} ${top + size * 0.18}`,
      `C ${left} ${top - size * 0.17}, ${x - size * 0.12} ${top - size * 0.22}, ${x} ${top + size * 0.02}`,
      `C ${x + size * 0.12} ${top - size * 0.22}, ${right} ${top - size * 0.17}, ${right} ${top + size * 0.18}`,
      `C ${right} ${y + size * 0.1}, ${x + size * 0.2} ${y + size * 0.34}, ${x} ${bottom} Z`
    ].join(" ");
  }

  function renderTreeCanopy() {
    const random = seededRandom(2407);
    const points = [];

    for (let index = 0; index < 34; index += 1) {
      const time = (Math.PI * 2 * index) / 34;
      points.push(heartPoint(time));
    }

    for (let index = 0; index < 24; index += 1) {
      const edge = heartPoint(random() * Math.PI * 2);
      const factor = 0.28 + random() * 0.62;
      points.push({
        x: 220 + (edge.x - 220) * factor,
        y: 188 + (edge.y - 188) * factor
      });
    }

    elements.treeLeaves.replaceChildren();
    points.forEach((point, index) => {
      const leaf = document.createElementNS(svgNamespace, "path");
      const size = 10 + random() * 10;
      leaf.setAttribute("class", "tree-leaf");
      leaf.setAttribute("d", heartPath(point.x, point.y, size));
      leaf.style.setProperty("--rotation", `${-18 + random() * 36}deg`);
      leaf.style.setProperty("--delay", `${4100 + index * 36}ms`);
      leaf.style.opacity = String(0.72 + random() * 0.28);
      elements.treeLeaves.appendChild(leaf);
    });

    elements.treeSparks.replaceChildren();
    for (let index = 0; index < 15; index += 1) {
      const point = points[Math.floor(random() * points.length)];
      const spark = document.createElementNS(svgNamespace, "circle");
      spark.setAttribute("class", "tree-spark");
      spark.setAttribute("cx", String(point.x + (random() - 0.5) * 34));
      spark.setAttribute("cy", String(point.y + (random() - 0.5) * 28));
      spark.setAttribute("r", String(1.5 + random() * 3));
      spark.setAttribute("fill", index % 3 === 0 ? "#ffd166" : "#fff7fb");
      spark.style.setProperty("--delay", `${4300 + index * 150}ms`);
      elements.treeSparks.appendChild(spark);
    }
  }

  function updateProgress(sceneName) {
    const index = Math.max(0, sceneOrder.indexOf(sceneName));
    const number = index + 1;
    const sceneLabels = {
      opening: "Mở đầu",
      heart: "Nhịp tim",
      tree: "Cây kỷ niệm",
      memories: "Kỷ niệm",
      note: "Lời nhắn",
      cake: "Điều ước",
      finale: "Chúc mừng sinh nhật"
    };
    elements.progressFill.style.width = `${(number / sceneOrder.length) * 100}%`;
    elements.progressCount.textContent = `${String(number).padStart(2, "0")} / ${String(sceneOrder.length).padStart(2, "0")}`;
    const progress = elements.progressFill.closest("[role='progressbar']");
    progress?.setAttribute("aria-valuenow", String(number));
    progress?.setAttribute("aria-valuetext", `Bước ${number} trên ${sceneOrder.length}: ${sceneLabels[sceneName] || sceneName}`);
  }

  function showStatus(message, duration = 3600) {
    window.clearTimeout(statusTimer);
    elements.statusMessage.textContent = message;
    elements.statusMessage.classList.add("is-visible");
    statusTimer = window.setTimeout(() => {
      elements.statusMessage.classList.remove("is-visible");
    }, duration);
  }

  function focusScene(scene) {
    const heading = scene.querySelector("h1[tabindex], h2[tabindex]");
    if (heading && currentScene !== "opening") {
      heading.focus({ preventScroll: true });
    }
  }

  function enterScene(sceneName) {
    if (sceneName === "tree") {
      const treeScene = scenes.get("tree");
      treeScene.classList.remove("is-growing");
      void treeScene.offsetWidth;
      treeScene.classList.add("is-growing");
      if (!reducedMotionQuery.matches) {
        [760, 2050, 2770, 3430, 4050].forEach((delay, level) => {
          schedule(() => soundEffects.sprout(level), delay);
        });
      }
      const treeDelay = reducedMotionQuery.matches ? 900 : config.timing?.treeDuration || 5600;
      schedule(() => transitionTo("memories"), treeDelay);
    }

    if (sceneName === "memories") {
      document.querySelectorAll(".memory-card").forEach((card) => {
        card.classList.remove("is-visible");
        void card.offsetWidth;
        card.classList.add("is-visible");
      });
    }

    if (sceneName === "note") {
      typeShortLetter();
    }

    if (sceneName === "finale") {
      elements.skipButton.hidden = true;
      scenes.get("finale").scrollTop = 0;
      window.clearTimeout(statusTimer);
      elements.statusMessage.classList.remove("is-visible");
      elements.statusMessage.textContent = "";
      if (config.features?.confetti !== false && !reducedMotionQuery.matches) {
        confetti.start();
      }
    }
  }

  function transitionTo(sceneName, options = {}) {
    if (!scenes.has(sceneName) || (sceneName === currentScene && !options.force) || isTransitioning) {
      return;
    }

    clearScheduledWork();
    cancelWishHold();
    isTransitioning = true;
    const oldScene = scenes.get(currentScene);
    const nextScene = scenes.get(sceneName);
    const duration = reducedMotionQuery.matches ? 20 : config.timing?.sceneTransition || 720;

    oldScene.classList.add("is-leaving");
    nextScene.setAttribute("aria-hidden", "false");
    nextScene.classList.add("is-active");
    currentScene = sceneName;
    updateProgress(sceneName);

    schedule(() => {
      oldScene.classList.remove("is-active", "is-leaving");
      oldScene.setAttribute("aria-hidden", "true");
      isTransitioning = false;
      enterScene(sceneName);
      focusScene(nextScene);
    }, duration);
  }

  async function typeShortLetter() {
    const lines = Array.isArray(config.content?.shortLetter) ? config.content.shortLetter : [];
    const speed = reducedMotionQuery.matches ? 0 : config.timing?.typeSpeed || 42;
    const linePause = reducedMotionQuery.matches ? 0 : config.timing?.typeLinePause || 520;
    elements.makeWishButton.disabled = true;
    elements.typedMessage.setAttribute("aria-live", "off");
    elements.typedMessage.replaceChildren();
    elements.noteSignature.classList.remove("is-visible");

    const cursor = document.createElement("span");
    cursor.className = "typed-message__cursor";
    cursor.setAttribute("aria-hidden", "true");

    for (const line of lines) {
      if (currentScene !== "note") return;
      const paragraph = document.createElement("p");
      elements.typedMessage.appendChild(paragraph);
      paragraph.appendChild(cursor);

      for (const character of Array.from(line)) {
        if (currentScene !== "note") return;
        paragraph.insertBefore(document.createTextNode(character), cursor);
        if (speed > 0) {
          await wait(speed);
        }
      }

      cursor.remove();
      if (linePause > 0) {
        await wait(linePause);
      }
    }

    if (currentScene !== "note") return;
    elements.typedMessage.setAttribute("aria-live", "polite");
    elements.typedMessage.setAttribute("aria-label", lines.join(" "));
    elements.noteSignature.classList.add("is-visible");
    elements.makeWishButton.disabled = false;
    showStatus("Lời nhắn đã mở xong. Em có thể đi tới điều ước.");
  }

  function updateAlbum(index) {
    const memories = Array.isArray(config.memories) ? config.memories : [];
    if (!memories.length) return;
    albumIndex = (index + memories.length) % memories.length;
    const memory = memories[albumIndex];

    elements.albumImage.dataset.fallbackApplied = "false";
    elements.albumImage.src = memory.src;
    elements.albumImage.alt = memory.alt || memory.caption || `Kỷ niệm ${albumIndex + 1}`;
    elements.albumNumber.textContent = `${String(albumIndex + 1).padStart(2, "0")} / ${String(memories.length).padStart(2, "0")}`;
    elements.albumCaption.textContent = memory.caption || `Kỷ niệm ${albumIndex + 1}`;
    elements.albumDetail.textContent = memory.detail || "";
    elements.albumSlide.setAttribute("aria-label", `Ảnh ${albumIndex + 1} trên ${memories.length}: ${memory.caption || "Kỷ niệm"}`);
    elements.albumStatus.textContent = `Ảnh ${albumIndex + 1} trên ${memories.length}: ${memory.caption || "Kỷ niệm"}. ${memory.detail || ""}`;
    Array.from(elements.albumDots.children).forEach((dot, dotIndex) => {
      dot.setAttribute("aria-current", String(dotIndex === albumIndex));
    });
  }

  function openDialog(dialog) {
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      showStatus("Trình duyệt này chưa hỗ trợ cửa sổ album và bức thư. Hãy cập nhật trình duyệt để mở phần này.");
    }
  }

  function closeDialog(dialog) {
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    }
  }

  function openAlbum(index = 0) {
    if (!config.memories?.length || config.features?.showAlbum === false) return;
    updateAlbum(index);
    openDialog(elements.albumDialog);
  }

  function openLetter() {
    if (config.features?.showLetter === false) return;
    openDialog(elements.letterDialog);
  }

  class AudioController {
    constructor(options, media) {
      this.options = options || {};
      this.file = media;
      this.playing = false;
      this.pending = false;
      this.requestGeneration = 0;
      this.mutedByChoice = this.readMutedPreference();
    }

    get available() {
      return this.options.enabled === true && typeof this.options.src === "string" && this.options.src.trim().length > 0;
    }

    readMutedPreference() {
      try {
        return window.localStorage.getItem("birthday-heartseed-muted") === "true";
      } catch (_error) {
        return false;
      }
    }

    saveMutedPreference(value) {
      try {
        window.localStorage.setItem("birthday-heartseed-muted", String(value));
      } catch (_error) {
        // Storage can be unavailable in private modes. Audio still works for the current visit.
      }
    }

    async play() {
      const requestId = ++this.requestGeneration;
      if (!this.available || this.mutedByChoice) {
        this.playing = false;
        this.pending = false;
        updateAudioButton();
        return false;
      }

      this.pending = true;
      updateAudioButton();
      try {
        await this.file.play();
        if (requestId !== this.requestGeneration) {
          return false;
        }
        this.pending = false;
        this.playing = true;
        updateAudioButton();
        return true;
      } catch (_error) {
        if (requestId !== this.requestGeneration) return false;
        this.pending = false;
        this.playing = false;
        updateAudioButton();
        showStatus("Trình duyệt chưa cho phép phát nhạc. Em có thể bật lại bằng nút loa.");
        return false;
      }
    }

    pause({ remember = true } = {}) {
      this.requestGeneration += 1;
      if (this.file) this.file.pause();
      this.playing = false;
      this.pending = false;
      if (remember) {
        this.mutedByChoice = true;
        this.saveMutedPreference(true);
      }
      updateAudioButton();
    }

    async unmute() {
      this.mutedByChoice = false;
      this.saveMutedPreference(false);
      return this.play();
    }

    stopForReplay() {
      this.requestGeneration += 1;
      if (this.file) {
        this.file.pause();
        this.file.currentTime = 0;
      }
      this.playing = false;
      this.pending = false;
      updateAudioButton();
    }
  }

  const audio = new AudioController(config.audio, elements.songMedia);

  class SoundEffects {
    constructor(isMuted) {
      this.context = null;
      this.isMuted = isMuted;
    }

    async unlock() {
      if (this.isMuted()) return false;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      if (!this.context) this.context = new AudioContextClass();
      if (this.context.state === "suspended") await this.context.resume();
      return true;
    }

    tone({ frequency = 440, endFrequency = frequency, duration = 0.25, volume = 0.05, type = "sine", delay = 0 }) {
      if (!this.context || this.context.state !== "running" || this.isMuted()) return;
      const start = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), start + Math.min(0.035, duration * 0.22));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    }

    heartbeat() {
      this.tone({ frequency: 86, endFrequency: 48, duration: 0.17, volume: 0.095, type: "sine" });
      this.tone({ frequency: 72, endFrequency: 42, duration: 0.2, volume: 0.075, type: "sine", delay: 0.25 });
    }

    sprout(level = 0) {
      const scale = [392, 493.88, 587.33, 659.25, 783.99];
      const base = scale[level % scale.length];
      this.tone({ frequency: base, endFrequency: base * 1.33, duration: 0.34, volume: 0.032, type: "sine" });
      this.tone({ frequency: base * 2, endFrequency: base * 1.6, duration: 0.24, volume: 0.014, type: "triangle", delay: 0.03 });
    }

    candle() {
      if (!this.context || this.context.state !== "running" || this.isMuted()) return;
      const duration = 0.52;
      const sampleCount = Math.floor(this.context.sampleRate * duration);
      const buffer = this.context.createBuffer(1, sampleCount, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < sampleCount; index += 1) {
        const envelope = Math.pow(1 - index / sampleCount, 2.4);
        data[index] = (Math.random() * 2 - 1) * envelope;
      }
      const source = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();
      filter.type = "lowpass";
      filter.frequency.value = 1250;
      gain.gain.value = 0.065;
      source.buffer = buffer;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.context.destination);
      source.start();
    }
  }

  const soundEffects = new SoundEffects(() => audio.mutedByChoice);

  function updateAudioButton() {
    const isPlaying = audio.playing;
    elements.audioToggle.setAttribute("aria-pressed", String(isPlaying));
    elements.audioToggle.setAttribute("aria-busy", String(audio.pending));
    elements.audioToggle.setAttribute("aria-label", audio.pending ? "Hủy bật nhạc" : isPlaying ? "Tắt nhạc" : "Bật nhạc");
    elements.lyricsPlayButton?.classList.toggle("is-playing", isPlaying);
    elements.lyricsPlayButton?.setAttribute("aria-label", isPlaying ? "Tạm dừng bài hát" : "Phát bài hát");
  }

  const confetti = {
    context: null,
    particles: [],
    frame: 0,
    endTime: 0,
    width: 0,
    height: 0,

    resize() {
      const canvas = elements.confettiCanvas;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      this.width = rect.width;
      this.height = rect.height;
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
      this.context = canvas.getContext("2d");
      if (this.context) this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    },

    start() {
      this.stop();
      this.resize();
      if (!this.context) return;
      const colors = ["#ff6f9f", "#ffd166", "#aaa0e3", "#fff8fc", "#72a8ff"];
      const count = this.width < 500 ? 95 : 155;
      this.particles = Array.from({ length: count }, (_, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        return {
          x: side < 0 ? this.width * 0.16 : this.width * 0.84,
          y: this.height * (0.72 + Math.random() * 0.08),
          vx: side * (2.5 + Math.random() * 6) + (Math.random() - 0.5) * 2,
          vy: -(7 + Math.random() * 8),
          gravity: 0.16 + Math.random() * 0.08,
          rotation: Math.random() * Math.PI,
          rotationSpeed: (Math.random() - 0.5) * 0.3,
          width: 5 + Math.random() * 7,
          height: 3 + Math.random() * 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          opacity: 0.92
        };
      });
      this.endTime = performance.now() + 4300;
      this.draw();
    },

    draw() {
      if (!this.context) return;
      const now = performance.now();
      this.context.clearRect(0, 0, this.width, this.height);

      this.particles.forEach((particle) => {
        particle.vy += particle.gravity;
        particle.vx *= 0.994;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.rotation += particle.rotationSpeed;
        if (now > this.endTime - 900) particle.opacity *= 0.96;

        this.context.save();
        this.context.globalAlpha = particle.opacity;
        this.context.translate(particle.x, particle.y);
        this.context.rotate(particle.rotation);
        this.context.fillStyle = particle.color;
        this.context.fillRect(-particle.width / 2, -particle.height / 2, particle.width, particle.height);
        this.context.restore();
      });

      this.particles = this.particles.filter((particle) => particle.y < this.height + 40 && particle.opacity > 0.03);
      if (now < this.endTime && this.particles.length && !document.hidden) {
        this.frame = window.requestAnimationFrame(() => this.draw());
      } else {
        this.stop();
      }
    },

    stop() {
      window.cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.particles = [];
      if (this.context) this.context.clearRect(0, 0, this.width, this.height);
    }
  };

  function blowOutCandle() {
    const cakeScene = scenes.get("cake");
    if (currentScene !== "cake" || cakeScene.classList.contains("is-blown")) return;
    cancelWishHold();
    elements.blowButton.classList.remove("is-holding");
    elements.blowButton.disabled = true;
    elements.blowButton.querySelector(".wish-button__text").textContent = "Điều ước đã được gửi đi";
    cakeScene.classList.add("is-blown");
    soundEffects.candle();
    showStatus("Ngọn nến đã tắt. Điều ước đang tìm đường đến em.");
    schedule(() => transitionTo("finale"), reducedMotionQuery.matches ? 500 : 2100);
  }

  function startWishHold(event) {
    if (elements.blowButton.disabled || event.pointerType === "mouse" && event.button !== 0) return;
    elements.blowButton.setPointerCapture?.(event.pointerId);
    holdPointerId = event.pointerId;
    elements.blowButton.classList.add("is-holding");
    cancelWishHold(false);
    elements.blowButton.classList.add("is-holding");
    holdPointerId = event.pointerId;
    holdTimer = schedule(blowOutCandle, config.timing?.wishHold || 950);
  }

  function cancelWishHold(releasePointer = true) {
    if (holdTimer) {
      window.clearTimeout(holdTimer);
      activeTimers.delete(holdTimer);
      holdTimer = 0;
    }
    if (releasePointer && holdPointerId !== null && elements.blowButton.hasPointerCapture?.(holdPointerId)) {
      elements.blowButton.releasePointerCapture(holdPointerId);
    }
    holdPointerId = null;
    if (!scenes.get("cake").classList.contains("is-blown")) {
      elements.blowButton.classList.remove("is-holding");
    }
  }

  function resetExperience() {
    clearScheduledWork();
    cancelWishHold();
    confetti.stop();
    audio.stopForReplay();
    [elements.albumDialog, elements.letterDialog, elements.lyricsDialog].forEach(closeDialog);
    isTransitioning = false;
    hasStarted = false;
    currentScene = "opening";
    document.querySelectorAll(".scene").forEach((scene) => {
      const isOpening = scene.dataset.scene === "opening";
      scene.classList.toggle("is-active", isOpening);
      scene.classList.remove("is-leaving", "is-growing", "is-blown");
      scene.setAttribute("aria-hidden", isOpening ? "false" : "true");
    });
    document.querySelectorAll(".memory-card").forEach((card) => card.classList.remove("is-visible"));
    elements.experience.classList.remove("is-opening-eyes");
    elements.heartButton.classList.remove("is-planted");
    elements.makeWishButton.disabled = true;
    elements.blowButton.disabled = false;
    elements.blowButton.classList.remove("is-holding");
    elements.blowButton.querySelector(".wish-button__text").textContent = "Giữ để thổi nến";
    elements.typedMessage.replaceChildren();
    document.querySelectorAll(".photo-cube-card.is-paused").forEach((card) => {
      card.classList.remove("is-paused");
      card.setAttribute("aria-pressed", "false");
      card.querySelector(".photo-cube-card__hint").textContent = "Chạm để dừng";
    });
    elements.noteSignature.classList.remove("is-visible");
    elements.audioToggle.hidden = true;
    elements.lyricsToggle.hidden = true;
    elements.skipButton.hidden = true;
    window.clearTimeout(statusTimer);
    elements.statusMessage.classList.remove("is-visible");
    elements.statusMessage.textContent = "";
    updateProgress("opening");
    schedule(() => document.getElementById("openingTitle")?.focus({ preventScroll: true }), 40);
  }

  function bindEvents() {
    elements.startButton.addEventListener("click", () => {
      if (hasStarted) return;
      hasStarted = true;
      elements.experience.classList.add("is-opening-eyes");
      elements.audioToggle.hidden = !audio.available;
      elements.lyricsToggle.hidden = !audio.available || !config.lyrics?.lines?.length;
      elements.skipButton.hidden = !config.features?.showSkip;
      schedule(() => transitionTo("heart"), reducedMotionQuery.matches ? 120 : 1050);
      void soundEffects.unlock();
      void audio.play();
    });

    elements.heartButton.addEventListener("click", () => {
      if (elements.heartButton.classList.contains("is-planted")) return;
      elements.heartButton.classList.add("is-planted");
      soundEffects.heartbeat();
      schedule(() => transitionTo("tree"), reducedMotionQuery.matches ? 120 : 660);
    });

    elements.openNoteButton.addEventListener("click", () => transitionTo("note"));
    elements.makeWishButton.addEventListener("click", () => transitionTo("cake"));
    elements.skipButton.addEventListener("click", () => transitionTo("finale"));
    elements.albumButton.addEventListener("click", () => openAlbum(0));
    elements.letterButton.addEventListener("click", openLetter);
    elements.lyricsToggle.addEventListener("click", openLyrics);
    elements.finaleLyricsButton.addEventListener("click", openLyrics);
    elements.replayButton.addEventListener("click", resetExperience);
    elements.gardenReplayButton.addEventListener("click", resetExperience);
    elements.gardenButton.addEventListener("click", () => {
      elements.butterflyGarden.scrollIntoView({
        behavior: reducedMotionQuery.matches ? "auto" : "smooth",
        block: "start"
      });
      schedule(() => document.getElementById("gardenTitle")?.focus({ preventScroll: true }), reducedMotionQuery.matches ? 30 : 650);
    });

    elements.audioToggle.addEventListener("click", async () => {
      if (audio.playing || audio.pending) {
        audio.pause();
      } else {
        await soundEffects.unlock();
        await audio.unmute();
      }
    });

    elements.lyricsPlayButton.addEventListener("click", async () => {
      if (audio.playing || audio.pending) audio.pause({ remember: false });
      else {
        await soundEffects.unlock();
        await audio.unmute();
      }
    });

    elements.songProgress.addEventListener("input", () => {
      elements.songMedia.currentTime = Number(elements.songProgress.value);
      updateLyricsFromTime(true);
    });

    elements.songMedia.addEventListener("loadedmetadata", () => updateLyricsFromTime(true));
    elements.songMedia.addEventListener("timeupdate", () => updateLyricsFromTime(false));
    elements.songMedia.addEventListener("play", () => {
      audio.playing = true;
      audio.pending = false;
      updateAudioButton();
    });
    elements.songMedia.addEventListener("pause", () => {
      audio.playing = false;
      audio.pending = false;
      updateAudioButton();
    });
    elements.songMedia.addEventListener("ended", () => {
      audio.playing = false;
      updateAudioButton();
      updateLyricsFromTime(true);
    });
    elements.songMedia.addEventListener("error", () => {
      audio.pending = false;
      audio.playing = false;
      updateAudioButton();
      showStatus("Không mở được file bài hát. Món quà vẫn tiếp tục mà không có âm thanh.");
    });

    elements.blowButton.addEventListener("pointerdown", startWishHold);
    elements.blowButton.addEventListener("pointerup", cancelWishHold);
    elements.blowButton.addEventListener("pointercancel", cancelWishHold);
    elements.blowButton.addEventListener("lostpointercapture", cancelWishHold);
    elements.blowButton.addEventListener("keydown", (event) => {
      if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
        event.preventDefault();
        blowOutCandle();
      }
    });

    elements.albumPrevious.addEventListener("click", () => updateAlbum(albumIndex - 1));
    elements.albumNext.addEventListener("click", () => updateAlbum(albumIndex + 1));
    attachImageFallback(elements.albumImage, "Kỷ niệm");

    elements.albumSlide.addEventListener("pointerdown", (event) => {
      swipeStartX = event.clientX;
    });
    elements.albumSlide.addEventListener("pointerup", (event) => {
      if (swipeStartX === null) return;
      const distance = event.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(distance) < 45) return;
      updateAlbum(albumIndex + (distance < 0 ? 1 : -1));
    });
    elements.albumSlide.addEventListener("pointercancel", () => {
      swipeStartX = null;
    });

    document.querySelectorAll("[data-close-dialog]").forEach((button) => {
      button.addEventListener("click", () => closeDialog(button.closest("dialog")));
    });

    [elements.albumDialog, elements.letterDialog, elements.lyricsDialog].forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) closeDialog(dialog);
      });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) confetti.stop();
    });
    window.addEventListener("resize", () => {
      if (currentScene === "finale" && confetti.frame) confetti.resize();
    });
  }

  setTheme();
  applyContent();
  renderTreeCanopy();
  renderMemories();
  renderLetter();
  renderButterflies();
  renderCubeGallery();
  renderLyrics();
  bindEvents();
  updateProgress("opening");
  updateAudioButton();
})();
