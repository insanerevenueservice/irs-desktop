


const $ = id => document.getElementById(id);
const desktop = $("desktop");
const startButton = $("startButton");
const startMenu = $("startMenu");


const SHOW_SHOP_ICON = false;
const SHOW_MOBILE_SHOP_ICON = false;
const isMobileLayout = window.matchMedia("(max-width: 650px)").matches;
$("openShop").hidden = !(isMobileLayout ? SHOW_MOBILE_SHOP_ICON : SHOW_SHOP_ICON);


if (window.matchMedia("(max-width: 650px)").matches) startMenu.hidden = true;



document.querySelector(".virus-shortcut")?.remove();
$("virusOverlay")?.remove();

startButton.addEventListener("click", e => {
  e.stopPropagation();
  startMenu.hidden = !startMenu.hidden;
});
document.addEventListener("click", e => {
  if (!startMenu.hidden && !startMenu.contains(e.target) && e.target !== startButton) {
    startMenu.hidden = true;
  }
});

function bringToFront(el) {
  const windows = [...document.querySelectorAll(".window")];
  const max = Math.max(30, ...windows.map(w => Number(getComputedStyle(w).zIndex) || 30));
  el.style.zIndex = max + 1;
}
function showWindow(id) {
  const win = $(id);
  if (!win) return;
  win.hidden = false;
  startMenu.hidden = true;
  bringToFront(win);
  resetSaverTimer();
}

$("openIE").addEventListener("click", () => showWindow("videoWindow"));
$("openShop").addEventListener("click", () => showWindow("shopWindow"));
$("openCollectibles").addEventListener("click", () => {
  renderCollectiblesInventory();
  $("collectibleViewer").hidden = true;
  showWindow("collectiblesWindow");
});
$("closeCollectibleViewer").addEventListener("click", () => {
  $("collectibleViewer").hidden = true;
});
$("quickIE").addEventListener("click", () => showWindow("videoWindow"));
$("openPlayer").addEventListener("click", () => showWindow("playerWindow"));
$("quickPlayer").addEventListener("click", () => showWindow("playerWindow"));
$("privacyLink").addEventListener("click", () => showWindow("privacyWindow"));
startMenu.addEventListener("click", e => {
  if (e.target.closest("#privacyMenuLink")) showWindow("privacyWindow");
});
$("quickMail").addEventListener("click", () => {
  location.href = "mailto:Bookings@momo-records.com?subject=Booking%20enquiry";
});
function openSnakeWindow() {
  showWindow("snakeWindow");
  startSnake(true);
}

$("openSnake").addEventListener("click", openSnakeWindow);
$("openSnakeDesktop").addEventListener("click", openSnakeWindow);
function openMinesweeper() {
  const frame = $("minesweeperFrame");
  if (!frame.getAttribute("src")) frame.src = frame.dataset.src;
  showWindow("minesweeperWindow");
}
$("openMinesweeper").addEventListener("click", openMinesweeper);
$("openMinesweeperDesktop").addEventListener("click", openMinesweeper);
function openEmbeddedGame(windowId, frameId) {
  const frame = $(frameId);
  if (!frame.getAttribute("src")) frame.src = frame.dataset.src;
  showWindow(windowId);
}
$("openBackroomsDesktop").addEventListener("click", () => openEmbeddedGame("backroomsWindow", "backroomsFrame"));
$("openPongDesktop").addEventListener("click", () => openEmbeddedGame("pongWindow", "pongFrame"));
$("openPaintDesktop").addEventListener("click", () => openEmbeddedGame("paintWindow", "paintFrame"));
$("openInvadersDesktop").addEventListener("click", () => openEmbeddedGame("invadersWindow", "invadersFrame"));
$("openPong").addEventListener("click", () => openEmbeddedGame("pongWindow", "pongFrame"));
$("openPaint").addEventListener("click", () => openEmbeddedGame("paintWindow", "paintFrame"));
$("openInvaders").addEventListener("click", () => openEmbeddedGame("invadersWindow", "invadersFrame"));
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    const target = $(button.dataset.close);
    if (target) {
      if (target.id === "minesweeperWindow") {
        target.classList.remove("is-expanded");
        $("minesweeperFrame").contentWindow?.postMessage("MINESWEEPER_RESTORE", location.origin);
      }
      if (target.id === "backroomsWindow") {
        $("backroomsFrame").removeAttribute("src");
      }
      if (target.id === "snakeWindow") {
        stopSnake();
        target.classList.remove("is-expanded");
        snakeMode = "normal";
        $("snakeMore").hidden = false;
        $("snakeNormal").hidden = true;
        $("snakeLeaderboardWrap").hidden = false;
        $("snakeMoreLeaderboard").hidden = true;
        resizeSnakeBoard();
        drawSnake();
      }
      target.hidden = true;
      resetSaverTimer();
    }
  });
});

window.addEventListener("message", event => {
  const frame = $("minesweeperFrame");
  if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
  if (event.data === "MINESWEEPER_EXPAND") {
    $("minesweeperWindow").classList.add("is-expanded");
    bringToFront($("minesweeperWindow"));
  } else if (event.data === "MINESWEEPER_RESTORE") {
    $("minesweeperWindow").classList.remove("is-expanded");
  }
});


document.querySelectorAll(".window").forEach(win => {
  const bar = win.querySelector(".window-title");
  if (!bar) return;
  let drag = null;
  bar.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    const r = win.getBoundingClientRect();
    const d = desktop.getBoundingClientRect();
    const scaledSnake = win.id === "snakeWindow" &&
      window.matchMedia("(max-width: 650px)").matches;
    win.style.transform = scaledSnake ? "scale(0.85)" : "none";
    win.style.transformOrigin = scaledSnake ? "top left" : "";
    if (win.id === "guestlistWindow" &&
        window.matchMedia("(max-width: 650px)").matches) {
      win.style.bottom = "auto";
      win.style.height = r.height + "px";
    }
    win.style.left = (r.left - d.left) + "px";
    win.style.top = (r.top - d.top) + "px";
    drag = { x:e.clientX, y:e.clientY, left:parseFloat(win.style.left), top:parseFloat(win.style.top) };
    bar.setPointerCapture(e.pointerId);
    bringToFront(win);
  });
  bar.addEventListener("pointermove", e => {
    if (!drag) return;
    const d = desktop.getBoundingClientRect();
    const maxX = Math.max(0, d.width - win.offsetWidth);
    const maxY = Math.max(0, d.height - $("taskbar").offsetHeight - 35);
    win.style.left = Math.max(0, Math.min(maxX, drag.left + e.clientX - drag.x)) + "px";
    win.style.top = Math.max(0, Math.min(maxY, drag.top + e.clientY - drag.y)) + "px";
  });
  bar.addEventListener("pointerup", () => drag = null);
  bar.addEventListener("pointercancel", () => drag = null);
});


const DESKTOP_POSITIONS_KEY = "irs-desktop-positions-v2";

function saveDesktopPositions() {
  const positions = {};
  const bounds = desktop.getBoundingClientRect();

  document.querySelectorAll(".desktop-item").forEach(icon => {
    const rect = icon.getBoundingClientRect();
    const key = [...icon.classList].find(c => c !== "desktop-item");
    if (!key) return;

    positions[key] = {
      x: (rect.left - bounds.left) / bounds.width,
      y: (rect.top - bounds.top) / bounds.height
    };
  });

  localStorage.setItem(DESKTOP_POSITIONS_KEY, JSON.stringify(positions));
}

function restoreDesktopPositions() {
  const saved = JSON.parse(
    localStorage.getItem(DESKTOP_POSITIONS_KEY) || "{}"
  );
  const bounds = desktop.getBoundingClientRect();
  const restored = [];

  document.querySelectorAll(".desktop-item").forEach(icon => {
    const key = [...icon.classList].find(c => c !== "desktop-item");
    const pos = saved[key];
    if (!pos) return;

    const candidate = {
      x: pos.x * bounds.width,
      y: pos.y * bounds.height,
      w: icon.offsetWidth,
      h: icon.offsetHeight
    };
    const gap = 8;
    const overlapsRestored = restored.some(other =>
      candidate.x < other.x + other.w + gap &&
      candidate.x + candidate.w + gap > other.x &&
      candidate.y < other.y + other.h + gap &&
      candidate.y + candidate.h + gap > other.y
    );


    if (overlapsRestored) return;

    icon.style.left = `${candidate.x}px`;
    icon.style.top = `${candidate.y}px`;
    restored.push(candidate);
  });
}

if (!window.matchMedia("(max-width: 650px)").matches) {
  restoreDesktopPositions();
}

function arrangeInitialIconLayout(mobile) {
  const desktopRect = desktop.getBoundingClientRect();
  const icons = [...document.querySelectorAll(".desktop-item")].filter(icon =>
    !icon.hidden && getComputedStyle(icon).display !== "none"
  );

  if (mobile) {

    const iconWidth = 78;
    const columnStep = 82;
    const rowStep = 52;
    const columns = Math.max(1, Math.floor((desktopRect.width - 12) / columnStep));
    const gridWidth = (columns - 1) * columnStep + iconWidth;
    const startX = Math.max(6, (desktopRect.width - gridWidth) / 2);
    const heading = document.querySelector(".desktop-heading");
    const headingBottom = heading
      ? heading.getBoundingClientRect().bottom - desktopRect.top
      : 38;
    const startY = Math.max(48, headingBottom + 6);

    icons.forEach((icon, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      icon.style.left = `${startX + column * columnStep}px`;
      icon.style.top = `${startY + row * rowStep}px`;
    });
    return;
  }

  const taskbarHeight = $("taskbar").offsetHeight;
  const obstacles = [
    document.querySelector(".guestlist-widget"),
    document.querySelector(".desktop-heading")
  ].filter(el => el && getComputedStyle(el).display !== "none").map(el => {
    const r = el.getBoundingClientRect();
    return {
      x: r.left - desktopRect.left - 10,
      y: r.top - desktopRect.top - 10,
      w: r.width + 20,
      h: r.height + 20
    };
  });

  const gap = 8;
  const step = 8;
  const placed = [];

  function overlaps(a, b) {
    return (
      a.x < b.x + b.w + gap &&
      a.x + a.w + gap > b.x &&
      a.y < b.y + b.h + gap &&
      a.y + a.h + gap > b.y
    );
  }

  icons.forEach(icon => {
    const rect = icon.getBoundingClientRect();
    const desiredX = rect.left - desktopRect.left;
    const desiredY = rect.top - desktopRect.top;
    const w = icon.offsetWidth;
    const h = icon.offsetHeight;
    const maxX = desktopRect.width - w - 8;
    const maxY = desktopRect.height - taskbarHeight - h - 8;
    const current = { x: desiredX, y: desiredY, w, h };

    const currentIsValid =
      desiredX >= 8 && desiredY >= 8 &&
      desiredX <= maxX && desiredY <= maxY &&
      !obstacles.some(obstacle => overlaps(current, obstacle)) &&
      !placed.some(other => overlaps(current, other));

    let best = currentIsValid ? current : null;
    let bestDistance = best ? 0 : Infinity;

    if (!best) {
      for (let y = 8; y <= maxY; y += step) {
        for (let x = 8; x <= maxX; x += step) {
          const candidate = { x, y, w, h };
          if (obstacles.some(obstacle => overlaps(candidate, obstacle))) continue;
          if (placed.some(other => overlaps(candidate, other))) continue;

          const distance = (x - desiredX) ** 2 + (y - desiredY) ** 2;
          if (distance < bestDistance) {
            best = candidate;
            bestDistance = distance;
          }
        }
      }
    }

    if (best) {
      icon.style.left = `${best.x}px`;
      icon.style.top = `${best.y}px`;
      placed.push(best);
    }
  });
}

const isMobileDesktop = window.matchMedia("(max-width: 650px)").matches;

if (isMobileDesktop) {

  requestAnimationFrame(() => {
    arrangeInitialIconLayout(true);
    desktop.classList.add("icons-positioned");
  });
} else {
  window.addEventListener("load", () => {
    requestAnimationFrame(() => {
      arrangeInitialIconLayout(false);
      saveDesktopPositions();
      desktop.classList.add("icons-positioned");
    });
  }, { once: true });
}

document.querySelectorAll(".desktop-item").forEach(icon => {
  let dragging = false;
  let moved = false;
  let suppressNextClick = false;
  let startX, startY, startLeft, startTop;

  icon.addEventListener("dragstart", e => e.preventDefault());


  const dragThreshold = window.matchMedia("(max-width: 650px)").matches ? 3 : 10;

  icon.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;

    dragging = true;
    moved = false;
    suppressNextClick = false;

    const rect = icon.getBoundingClientRect();
    const bounds = desktop.getBoundingClientRect();

    startX = e.clientX;
    startY = e.clientY;
    startLeft = rect.left - bounds.left;
    startTop = rect.top - bounds.top;

    if (icon.classList.contains("collectibles-shortcut")) {
      icon.style.left = `${startLeft}px`;
      icon.style.top = `${startTop}px`;
      icon.style.transform = "none";
    }

    icon.setPointerCapture(e.pointerId);
  });

  icon.addEventListener("pointermove", e => {
    if (!dragging) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (Math.hypot(dx, dy) >= dragThreshold) moved = true;

    if (moved) {
      icon.style.left = `${startLeft + dx}px`;
      icon.style.top = `${startTop + dy}px`;
    }
  });

  icon.addEventListener("pointerup", e => {
    dragging = false;
    if (moved) {
      saveDesktopPositions();
      suppressNextClick = true;
    }
    if (icon.hasPointerCapture(e.pointerId)) {
      icon.releasePointerCapture(e.pointerId);
    }
  });


  icon.addEventListener("click", e => {
    if (!suppressNextClick) return;
    suppressNextClick = false;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }, true);

  icon.addEventListener("pointercancel", () => {
    dragging = false;
  });
});



$("playVideo").addEventListener("click", () => {
  $("videoFrame").innerHTML =
    '<iframe src="https://www.youtube.com/embed/3NJEFZtLr9I?autoplay=1" title="Insane Revenue Service video" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
});


const TRACKS = [
  { title:"Take It", artist:"Flowered Up", src:"assets/music/Track01.mp3" },
  { title:"There's No Other Way", artist:"Blur", src:"assets/music/Track02.mp3" },
  { title:"Right Here Right Now", artist:"Jesus Jones", src:"assets/music/Track03.mp3" },
  { title:"Fools Gold", artist:"The Stone Roses", src:"assets/music/Track04.mp3" },
  { title:"Movin' On Up", artist:"Primal Scream", src:"assets/music/Track05.mp3" },
  { title:"Bitter Sweet Symphony", artist:"The Verve", src:"assets/music/Track06.mp3" },
  { title:"IRS (Radio Edit)", artist:"Insane Revenue Service", src:"assets/music/IRS(radio-edit).mp3" },
  { title:"International Bright Young Thing", artist:"Jesus Jones", src:"assets/music/Track07.mp3" },
  { title:"Praise You", artist:"Fatboy Slim", src:"assets/music/Track08.mp3" },
  { title:"Loaded", artist:"Primal Scream", src:"assets/music/Track09.mp3" }
];
const audio = $("audio");
const playlist = $("playlist");
let current = -1;

function addRecoveredTrack(track) {
  const existing = TRACKS.findIndex(item => item.src === track.src);
  if (existing !== -1) return existing;
  TRACKS.push(track);
  return TRACKS.length - 1;
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";
  return String(Math.floor(seconds/60)).padStart(2,"0") + ":" +
    String(Math.floor(seconds%60)).padStart(2,"0");
}
function renderPlaylist() {
  playlist.innerHTML = "";
  TRACKS.forEach((track, i) => {
    const li = document.createElement("li");
    li.textContent = String(i+1).padStart(2,"0") + "  " + track.title + " — " + track.artist;
    li.className = i === current ? "active" : "";
    li.addEventListener("click", () => loadTrack(i, true));
    playlist.append(li);
  });
}
let audioContext = null;
let audioGain = null;
let audioSource = null;
let reverbNode = null;
let dryGain = null;
let wetGain = null;

function createReverbImpulse(context) {
  const seconds = 2.6;
  const decay = 2.5;
  const length = context.sampleRate * seconds;
  const impulse = context.createBuffer(2, length, context.sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);

    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) *
        Math.pow(1 - i / length, decay);
    }
  }

  return impulse;
}

function setupAudioVolume() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    audio.volume = Number($("volume").value);
    return false;
  }

  try {
    if (!audioContext) {
      audioContext = new AudioContextClass();

      audioSource = audioContext.createMediaElementSource(audio);
      audioGain = audioContext.createGain();
      dryGain = audioContext.createGain();
      wetGain = audioContext.createGain();
      reverbNode = audioContext.createConvolver();

      reverbNode.buffer = createReverbImpulse(audioContext);

      audioSource.connect(dryGain);
      dryGain.connect(audioGain);

      audioSource.connect(reverbNode);
      reverbNode.connect(wetGain);
      wetGain.connect(audioGain);

      audioGain.connect(audioContext.destination);

      audio.volume = 1;
      audioGain.gain.value = Number($("volume").value);
      dryGain.gain.value = 1;
      wetGain.gain.value = 0;
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    return true;
  } catch (error) {
    console.error("AUDIO EFFECTS ERROR:", error);
    audio.volume = Number($("volume").value);
    return false;
  }
}

function loadTrack(index, playNow=false) {
  current = (index + TRACKS.length) % TRACKS.length;
  audio.src = TRACKS[current].src;
  $("trackName").textContent = TRACKS[current].title.toUpperCase();
  renderPlaylist();
  if (playNow) {
    setupAudioVolume();
    audio.play().catch(() => {});
  }
}
$("play").addEventListener("click", () => {
  if (current < 0) loadTrack(0);
  setupAudioVolume();
  audio.play().catch(() => {});
});
$("pause").addEventListener("click", () => audio.pause());
$("stop").addEventListener("click", () => { audio.pause(); audio.currentTime = 0; });
$("prev").addEventListener("click", () => loadTrack(current-1, true));
$("next").addEventListener("click", () => loadTrack(current+1, true));
$("volume").addEventListener("input", e => {
  const volume = Number(e.target.value);
  if (setupAudioVolume() && audioGain) {
    audioGain.gain.setTargetAtTime(volume, audioContext.currentTime, 0.015);
  } else {
    audio.volume = volume;
  }
});
let playbackSpeed = Number($("slowSlider").value);

function applyPlaybackSpeed() {
  if (Math.abs(audio.playbackRate - playbackSpeed) > 0.001) {
    audio.playbackRate = playbackSpeed;
  }

  const preservePitch = window.matchMedia("(max-width: 650px)").matches;
  if ("preservesPitch" in audio) {
    audio.preservesPitch = preservePitch;
  }

  if ("webkitPreservesPitch" in audio) {
    audio.webkitPreservesPitch = preservePitch;
  }
}

$("slowSlider").addEventListener("input", e => {
  playbackSpeed = Number(e.target.value);
  applyPlaybackSpeed();
});

$("slowSlider").addEventListener("change", applyPlaybackSpeed);
audio.addEventListener("loadedmetadata", applyPlaybackSpeed);
audio.addEventListener("play", applyPlaybackSpeed);
audio.addEventListener("playing", applyPlaybackSpeed);

$("reverbSlider").addEventListener("input", e => {
  if (!setupAudioVolume() || !dryGain || !wetGain) return;

  const amount = Number(e.target.value);
  const now = audioContext.currentTime;

  dryGain.gain.setTargetAtTime(
    1 - amount * 0.35,
    now,
    0.04
  );

  wetGain.gain.setTargetAtTime(
    amount * 0.65,
    now,
    0.04
  );
});
$("seek").addEventListener("input", e => {
  if (audio.duration) audio.currentTime = audio.duration * Number(e.target.value) / 100;
});
audio.addEventListener("timeupdate", () => {
  $("elapsed").textContent = formatTime(audio.currentTime);
  $("duration").textContent = formatTime(audio.duration);
  if (audio.duration) $("seek").value = audio.currentTime / audio.duration * 100;
});
audio.addEventListener("ended", () => loadTrack(current+1, true));
renderPlaylist();

audio.volume = 0.7;



const canvas = $("snakeCanvas");
const ctx = canvas.getContext("2d");
const cell = 20;
let cols = canvas.width / cell;
let rows = canvas.height / cell;
let snake, foods, direction, nextDirection, score, snakeTimer;
let running = false, paused = false;
let snakeMode = "normal";

const SUPABASE_URL = "https://wyygbaxkwqjuloywnxns.supabase.co";
const SUPABASE_KEY = "sb_publishable_8iKzf4qBwlOCemlWt3H7uA_ucIFxN0Y";
const CLICK_ANALYTICS_URL = `${SUPABASE_URL}/functions/v1/track-click`;
const VISIT_ANALYTICS_URL = "https://irs-visit-analytics.liam-593.workers.dev/";

const DOWNLOAD_SALES_STATS_URL = `${SUPABASE_URL}/functions/v1/download-sales-stats`;
const LEADERBOARD_URL = `${SUPABASE_URL}/rest/v1/snake_leaderboard`;
const MORE_LEADERBOARD_URL = `${SUPABASE_URL}/rest/v1/snake_more_leaderboard`;

function startIrsTickerFlicker() {
  const tickerContents = [...document.querySelectorAll(".irs-ticker-content")];
  if (!tickerContents.length) return;

  const flicker = () => {
    tickerContents.forEach(content => content.classList.add("is-flickering"));
    window.setTimeout(() => {
      tickerContents.forEach(content => content.classList.remove("is-flickering"));
      window.setTimeout(flicker, 700 + Math.random() * 4300);
    }, 55);
  };

  const flickerStyle = document.createElement("style");
  flickerStyle.textContent = ".irs-ticker-content.is-flickering-90:not(.is-flickering) { filter: brightness(0.9); }";
  document.head.appendChild(flickerStyle);

  const flicker90 = () => {
    tickerContents.forEach(content => content.classList.add("is-flickering-90"));
    window.setTimeout(() => {
      tickerContents.forEach(content => content.classList.remove("is-flickering-90"));
      window.setTimeout(flicker90, 150 + Math.random() * 350);
    }, 55);
  };

  window.setTimeout(flicker, 700 + Math.random() * 4300);
  window.setTimeout(flicker90, 150 + Math.random() * 350);
}

function getInitialUnsubscribeCount(seconds) {
  let seed = 20270101;
  let total = 0;
  for (let second = 0; second < seconds; second += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    total += 2 + (seed % 4);
  }
  return total;
}

function setIrsTickerValues(selector, value) {
  document.querySelectorAll(selector).forEach(display => {
    display.textContent = value;
  });
}

function getInitialUnsubscribeCount(seconds) {
  let seed = 20270101;
  let total = 0;
  for (let second = 0; second < seconds; second += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    total += 2 + (seed % 4);
  }
  return total;
}

function startIrsTickerCounters() {
  if (!document.querySelector(".ticker-unsubscribes")) return;

  const startTime = Date.UTC(2027, 0, 1);
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
  let unsubscribeCount = getInitialUnsubscribeCount(elapsedSeconds);
  const numberFormat = new Intl.NumberFormat("en-US");

  const updateCounters = () => {
    const elapsed = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
    unsubscribeCount += Math.floor(Math.random() * 4) + 2;
    setIrsTickerValues(".ticker-unsubscribes", numberFormat.format(unsubscribeCount));
    setIrsTickerValues(".ticker-ai-uploads", numberFormat.format(elapsed));
    setIrsTickerValues(".ticker-false-claims", numberFormat.format(Math.floor(elapsed / 60) * 2));
  };

  setIrsTickerValues(".ticker-unsubscribes", numberFormat.format(unsubscribeCount));
  setIrsTickerValues(".ticker-ai-uploads", numberFormat.format(elapsedSeconds));
  setIrsTickerValues(".ticker-false-claims", numberFormat.format(Math.floor(elapsedSeconds / 60) * 2));
  window.setInterval(updateCounters, 1000);
}

async function updateIrsDownloadSalesTicker() {
  if (!document.querySelector(".ticker-earnings")) return;

  try {
    const response = await fetch(DOWNLOAD_SALES_STATS_URL, {
      method: "GET",
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Download sales unavailable");
    const data = await response.json();
    const earnings = Number(data.download_earnings_eur);
    const streams = Number(data.spotify_stream_equivalent);
    if (!Number.isFinite(earnings) || earnings < 0 || !Number.isFinite(streams) || streams < 0) {
      throw new Error("Invalid download sales data");
    }
    setIrsTickerValues(".ticker-earnings", new Intl.NumberFormat("en-IE", {
      style: "currency",
      currency: "EUR"
    }).format(earnings));
    setIrsTickerValues(".ticker-streams", new Intl.NumberFormat("en-US").format(streams));
  } catch {
    document.querySelectorAll(".ticker-earnings").forEach(display => {
      if (display.textContent === "LOADING") display.textContent = "UNAVAILABLE";
    });
    document.querySelectorAll(".ticker-streams").forEach(display => {
      if (display.textContent === "LOADING") display.textContent = "UNAVAILABLE";
    });
  }
}

startIrsTickerFlicker();
startIrsTickerCounters();
updateIrsDownloadSalesTicker();
window.setInterval(updateIrsDownloadSalesTicker, 30000);
document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target : null;
  const element = target?.closest(
    'button, a, [role="button"], input[type="button"], input[type="submit"], input[type="range"], summary, .desktop-item'
  );
  if (!element || element.closest("[data-analytics-ignore]")) return;

  const name = element.dataset.analyticsName ||
    element.id ||
    [element.tagName.toLowerCase(), ...Array.from(element.classList).slice(0, 2)].join(".");
  if (!name || name.length > 120) return;

  fetch(CLICK_ANALYTICS_URL, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ element: name }),
    keepalive: true
  }).catch(() => {});
}, true);


(() => {
  if (!window.crypto?.randomUUID) return;

  const sessionId = window.crypto.randomUUID();
  let ended = false;

  function sendVisitEvent(action, keepalive = false) {
    fetch(VISIT_ANALYTICS_URL, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ session_id: sessionId, action }),
      keepalive
    }).catch(() => {});
  }

  sendVisitEvent("start");
  const heartbeat = window.setInterval(() => {
    if (!document.hidden && !ended) sendVisitEvent("heartbeat");
  }, 60000);

  window.addEventListener("pagehide", () => {
    if (ended) return;
    ended = true;
    window.clearInterval(heartbeat);
    sendVisitEvent("end", true);
  }, { once: true });
})();

async function loadSnakeScores(more = false) {
  const list = $(more ? "snakeMoreLeaderboardList" : "snakeLeaderboardList");
  const url = more ? MORE_LEADERBOARD_URL : LEADERBOARD_URL;
  list.textContent = "LOADING...";

  try {
    const response = await fetch(
      `${url}?select=player_name,score&order=score.desc,created_at.asc&limit=10`,
      { headers: { apikey: SUPABASE_KEY } }
    );
    if (!response.ok) throw new Error("Could not load scores");

    const scores = await response.json();
    list.replaceChildren();

    if (!scores.length) {
      list.textContent = "NO SCORES YET — BE THE FIRST!";
      return;
    }

    scores.forEach((entry, index) => {
      const item = document.createElement("li");
      item.textContent = `${index + 1}. ${entry.player_name} — ${entry.score}`;
      list.append(item);
    });
  } catch (error) {
    list.textContent = "LEADERBOARD UNAVAILABLE";
    console.error(error);
  }
}

async function submitSnakeScore(more = false) {
  const nameInput = $(more ? "snakeMorePlayerName" : "snakePlayerName");
  const status = $(more ? "snakeMoreSubmitStatus" : "snakeSubmitStatus");
  const button = $(more ? "snakeMoreSubmitScore" : "snakeSubmitScore");
  const panel = $(more ? "snakeMoreSubmit" : "snakeSubmit");
  const modeKey = more ? "more" : "normal";
  const scoreToSubmit = pendingSnakeScores[modeKey];
  const name = nameInput.value.trim();

  if (!scoreToSubmit) {
    status.textContent = "NO SCORE TO SUBMIT";
    return;
  }

  if (!name || name.length > 16) {
    status.textContent = "ENTER A NAME (1–16 CHARACTERS)";
    return;
  }

  button.disabled = true;
  status.textContent = "SUBMITTING...";

  try {
    const response = await fetch(
      more ? MORE_LEADERBOARD_URL : LEADERBOARD_URL,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({ player_name: name, score: scoreToSubmit })
      }
    );

    if (!response.ok) throw new Error(await response.text());

    status.textContent = "SCORE SAVED!";
    if (pendingSnakeScores[modeKey] === scoreToSubmit) {
      pendingSnakeScores[modeKey] = 0;
      panel.hidden = true;
    }
    await loadSnakeScores(more);
  } catch (error) {
    status.textContent = "SUBMISSION FAILED — TRY AGAIN";
    console.error(error);
  } finally {
    button.disabled = false;
  }
}

$("snakeSubmitScore").addEventListener("click", () => submitSnakeScore(false));
$("snakeMoreSubmitScore").addEventListener("click", () => submitSnakeScore(true));

$("snakePlayerName").addEventListener("keydown", e => {
  if (e.key === "Enter") submitSnakeScore(false);
});
$("snakeMorePlayerName").addEventListener("keydown", e => {
  if (e.key === "Enter") submitSnakeScore(true);
});

const snakeLeaderboardWrap = $("snakeLeaderboardWrap");
const snakeLeaderboardToggle = $("snakeLeaderboardToggle");

snakeLeaderboardToggle.addEventListener("click", () => {
  const expanded = snakeLeaderboardWrap.classList.toggle("is-open");
  snakeLeaderboardToggle.setAttribute("aria-expanded", String(expanded));
  snakeLeaderboardToggle.textContent = expanded
    ? "WORLD HIGH SCORES ▴"
    : "WORLD HIGH SCORES ▾";
});

loadSnakeScores(false);
loadSnakeScores(true);


const pendingSnakeScores = { normal: 0, more: 0 };

function updateSnakeSubmitPanels() {
  $("snakeSubmit").hidden = snakeMode !== "normal" || pendingSnakeScores.normal === 0;
  $("snakeMoreSubmit").hidden = snakeMode !== "more" || pendingSnakeScores.more === 0;
  $("snakePendingScore").textContent = pendingSnakeScores.normal
    ? `SCORE TO SUBMIT: ${pendingSnakeScores.normal}`
    : "";
  $("snakeMorePendingScore").textContent = pendingSnakeScores.more
    ? `SCORE TO SUBMIT: ${pendingSnakeScores.more}`
    : "";
}

function resizeSnakeBoard() {
  if (snakeMode === "more") {
    const shell = canvas.closest(".snake-shell");
    const shellStyle = getComputedStyle(shell);
    const paddingX = parseFloat(shellStyle.paddingLeft) + parseFloat(shellStyle.paddingRight);
    const paddingY = parseFloat(shellStyle.paddingTop) + parseFloat(shellStyle.paddingBottom);
    const visibleItems = Array.from(shell.children).filter(el =>
      el !== canvas && !el.hidden && getComputedStyle(el).display !== "none"
    );
    const otherHeight = visibleItems.reduce((total, el) => {
      const style = getComputedStyle(el);
      return total + el.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
    }, 0);
    const gap = parseFloat(shellStyle.rowGap) || 0;
    const gaps = visibleItems.length * gap;
    const submitReserve = $("snakeMoreSubmit").hidden ? 64 : 0;
    const availableWidth = shell.clientWidth - paddingX;
    const availableHeight = shell.clientHeight - paddingY - otherHeight - gaps - submitReserve;

    canvas.width = Math.max(cell * 10, Math.floor(availableWidth / cell) * cell);
    canvas.height = Math.max(cell * 8, Math.floor(availableHeight / cell) * cell);
  } else {
    canvas.width = 400;
    canvas.height = 300;
  }
  cols = canvas.width / cell;
  rows = canvas.height / cell;
}

function randomFood() {
  let p;
  do {
    p = {
      x: Math.floor(Math.random() * cols),
      y: Math.floor(Math.random() * rows)
    };
  } while (
    snake.some(s => s.x === p.x && s.y === p.y) ||
    foods.some(f => f.x === p.x && f.y === p.y)
  );
  return p;
}

function drawSnake() {
  ctx.fillStyle = "#101a0d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#25351d";
  ctx.lineWidth = .5;

  for (let x = 0; x <= canvas.width; x += cell) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += cell) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  foods.forEach(food => {
    ctx.fillStyle = "#d8df48";
    ctx.fillRect(food.x * cell + 3, food.y * cell + 3, cell - 6, cell - 6);
  });

  (snake || []).forEach((p, i) => {
    ctx.fillStyle = i === 0 ? "#d7e58a" : "#83a94a";
    ctx.fillRect(p.x * cell + 1, p.y * cell + 1, cell - 2, cell - 2);
  });

  if (!running) {
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 17px MS Sans Serif";
    ctx.fillText(score === undefined ? "SNAKE 97" : "GAME OVER",
      canvas.width / 2, canvas.height / 2);
    ctx.font = "12px MS Sans Serif";
    ctx.fillText("PRESS START / RESTART",
      canvas.width / 2, canvas.height / 2 + 23);
  } else if (paused) {
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 20px MS Sans Serif";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
  }
}

function stopSnake() {
  clearInterval(snakeTimer);
  running = false;
  paused = false;
  drawSnake();
}

function startSnake(startPaused = false) {
  clearInterval(snakeTimer);

  snake = [
    { x: 8, y: 7 },
    { x: 7, y: 7 },
    { x: 6, y: 7 }
  ];

  direction = { x: 0, y: 0 };
  nextDirection = { x: 0, y: 0 };
  score = 0;
  foods = [];

  const foodCount = snakeMode === "more" ? 5 : 1;
  for (let i = 0; i < foodCount; i++) foods.push(randomFood());

  running = true;
  paused = startPaused;

  updateSnakeSubmitPanels();
  $("snakeScore").textContent = score;
  $("snakeStatus").textContent = paused ? "PAUSED" : "PLAYING";

  snakeTimer = setInterval(tickSnake, 115);
  drawSnake();
}

function tickSnake() {
  if (!running || paused) return;

  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  if (
    head.x < 0 || head.x >= cols ||
    head.y < 0 || head.y >= rows ||
    snake.some(p => p.x === head.x && p.y === head.y)
  ) {
    stopSnake();
    $("snakeStatus").textContent = "GAME OVER";

    const modeKey = snakeMode === "more" ? "more" : "normal";
    if (score > pendingSnakeScores[modeKey]) {
      pendingSnakeScores[modeKey] = score;
      const status = $(snakeMode === "more" ? "snakeMoreSubmitStatus" : "snakeSubmitStatus");
      status.textContent = "";
    }
    updateSnakeSubmitPanels();
    return;
  }

  snake.unshift(head);

  const eatenIndex = foods.findIndex(
    food => food.x === head.x && food.y === head.y
  );

  if (eatenIndex !== -1) {
    score += 10;
    $("snakeScore").textContent = score;
    checkRecycleUnlock();

    foods.splice(eatenIndex, 1);
    foods.push(randomFood());
  } else {
    snake.pop();
  }

  drawSnake();
}

function setSnakeDirection(name) {
  const dirs = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  const d = dirs[name];
  if (!d || !running) return;

  if (direction.x === 0 && direction.y === 0) {
    direction = d;
    nextDirection = d;
    paused = false;
    $("snakeStatus").textContent = "PLAYING";
    drawSnake();
    return;
  }

  if (d.x !== -direction.x || d.y !== -direction.y) {
    nextDirection = d;
    if (paused) {
      paused = false;
      $("snakeStatus").textContent = "PLAYING";
      drawSnake();
    }
  }
}

document.addEventListener("keydown", e => {
  const dirs = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right"
  };

  if (dirs[e.key] && !$("snakeWindow").hidden) {
    e.preventDefault();
    if (!running) startSnake(true);
    setSnakeDirection(dirs[e.key]);
  }

  if (e.code === "Space" && !$("snakeWindow").hidden) {
    e.preventDefault();
    $("snakePause").click();
  }
});


$("snakePause").addEventListener("click", () => {
  if (!running) return;
  paused = !paused;
  $("snakeStatus").textContent = paused ? "PAUSED" : "PLAYING";
  drawSnake();
});

$("snakeMore").addEventListener("click", () => {
  clearInterval(snakeTimer);
  snakeMode = "more";
  $("snakeWindow").classList.add("is-expanded");
  $("snakeMore").hidden = true;
  $("snakeNormal").hidden = false;
  $("snakeLeaderboardWrap").hidden = true;
  $("snakeMoreLeaderboard").hidden = false;
  updateSnakeSubmitPanels();


  requestAnimationFrame(() => {
    resizeSnakeBoard();
    startSnake(true);
  });
});

$("snakeNormal").addEventListener("click", () => {
  clearInterval(snakeTimer);
  snakeMode = "normal";
  $("snakeWindow").classList.remove("is-expanded");
  $("snakeMore").hidden = false;
  $("snakeNormal").hidden = true;
  $("snakeLeaderboardWrap").hidden = false;
  $("snakeMoreLeaderboard").hidden = true;
  updateSnakeSubmitPanels();
  resizeSnakeBoard();
  startSnake(true);
});

const joystick = $("snakeJoystick");
const joystickKnob = $("snakeJoystickKnob");
let joystickPointer = null;
let snakeJoystickRestartTimer = null;
let snakeJoystickRestartDirection = null;

function resetSnakeJoystick() {
  joystickPointer = null;
  joystickKnob.style.setProperty("--joy-x", "0px");
  joystickKnob.style.setProperty("--joy-y", "0px");
}

function moveSnakeJoystick(event) {
  const rect = joystick.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);

  joystickKnob.style.setProperty("--joy-x", `${dx * .5}px`);
  joystickKnob.style.setProperty("--joy-y", `${dy * .5}px`);

  if (Math.hypot(dx, dy) < 10) return;

  const requestedDirection = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? "right" : "left")
    : (dy > 0 ? "down" : "up");

  if (!running && window.matchMedia("(max-width: 650px)").matches) {
    snakeJoystickRestartDirection = requestedDirection;
    clearTimeout(snakeJoystickRestartTimer);
    snakeJoystickRestartTimer = setTimeout(() => {
      if ($("snakeWindow").hidden || running) return;
      startSnake(false);
      setSnakeDirection(snakeJoystickRestartDirection);
      snakeJoystickRestartDirection = null;
    }, 3000);
    return;
  }

  setSnakeDirection(requestedDirection);
}

joystick.addEventListener("pointerdown", event => {
  event.preventDefault();
  joystickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  moveSnakeJoystick(event);
});

joystick.addEventListener("pointermove", event => {
  if (event.pointerId === joystickPointer) moveSnakeJoystick(event);
});

joystick.addEventListener("pointerup", resetSnakeJoystick);
joystick.addEventListener("pointercancel", resetSnakeJoystick);

snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
score = undefined;
foods = [{ x: 14, y: 7 }];
drawSnake();let johnCount = 0;
let johnTimers = [];

function spawnJohnDialog() {
  const overlay = $("johnOverlay");
  const box = document.createElement("div");

  box.className = "john-warning";
  box.style.left = Math.max(4, Math.random() * (desktop.clientWidth - 280)) + "px";
  box.style.top = Math.max(4, Math.random() * (desktop.clientHeight - 180)) + "px";

  box.innerHTML = `
    <strong>JOHN DE MOL ULTIMATUM</strong>
    <p>you will never work in the entertainment industry again.</p>
    <button type="button">OK</button>
  `;

  box.querySelector("button").addEventListener("click", () => {
    box.remove();
    johnCount--;
    if (johnCount === 0) overlay.hidden = true;
  });

  overlay.append(box);
  playPopupSound();
  johnCount++;
}

$("openJohn").addEventListener("click", () => {
  const overlay = $("johnOverlay");

  overlay.innerHTML = "";
  johnCount = 0;
  johnTimers.forEach(clearTimeout);
  johnTimers = [];

  overlay.hidden = false;

  const intro = document.createElement("div");
  intro.className = "john-warning john-intro";

  intro.innerHTML = `
    <strong>JOHN DE MOL APPLICATION</strong>
    <p>give me irrevocable rights to all you creative assets and your likeness.</p>
    <button type="button" class="john-ok">OK</button>
    <button type="button" class="john-reject">GET LOST JOHN</button>
  `;

  overlay.append(intro);
  playPopupSound();

  intro.querySelector(".john-ok").addEventListener("click", () => {
    overlay.hidden = true;
  });

  intro.querySelector(".john-reject").addEventListener("click", () => {
    intro.remove();

    for (let i = 0; i < 360; i++) {
      johnTimers.push(setTimeout(spawnJohnDialog, i * 55));
    }
  });
});


const ZINES = [
  {
    enabled: true,
    file: "assets/zines/IRS COC.jpg",
    label: "CODE OF CONDUCT briefing",
    linkId: "zineMenuLink",
    labelId: "zineMenuLabel"
  },
  {
    enabled: true,
    file: "assets/zines/IMS Jan 2027 issue 1_compressed (1).pdf",
    label: "IMS Jan 2027 issue 1",
    linkId: "zineIssueMenuLink",
    labelId: "zineIssueMenuLabel"
  }
];
ZINES.forEach(zine => {
  if (!zine.enabled) return;
  $(zine.linkId).href=zine.file;
  $(zine.linkId).download="";
  $(zine.labelId).textContent=zine.label;
  $(zine.linkId).hidden=false;
});


let trainAudio=null, trainAnimation=null;
$("startTrain").addEventListener("click", () => {
  const layer=$("trainLayer"), image=$("trainImage");
  if (trainAnimation) cancelAnimationFrame(trainAnimation);
  if (trainAudio) { trainAudio.pause(); trainAudio.currentTime=0; }
  trainAudio=new Audio("assets/jonkotrain.mp3");
  trainAudio.addEventListener("play", maybeRevealTape4);
  trainAudio.addEventListener("pause", maybeRevealTape4);
  trainAudio.addEventListener("ended", maybeRevealTape4);
  trainAudio.volume=0;
  layer.classList.add("active");
  const duration=9000, start=performance.now();
  trainAudio.play().catch(() => {});
  function frame(now) {
    const p=Math.min(1,(now-start)/duration);
    const scale=.12+Math.pow(p,1.8)*1.8;
    image.style.transform=`translate(-50%,-50%) scale(${scale})`;
    image.style.top=(57-p*15)+"%";
    image.style.opacity=String(Math.min(1,p*5,(1-p)*7+.15));
    if (trainAudio && !trainAudio.paused) {
      const fade=p>.82 ? Math.max(0,(1-p)/.18) : 1;
      trainAudio.volume=Math.min(1,.08+p*.92)*fade;
    }
    if (p<1) trainAnimation=requestAnimationFrame(frame);
    else {
      layer.classList.remove("active");
      trainAudio?.pause(); trainAudio=null; trainAnimation=null;
    }
  }
  trainAnimation=requestAnimationFrame(frame);
});


function playPopupSound() {
  const audio = new (window.AudioContext || window.webkitAudioContext)();

  const oscillator = audio.createOscillator();
  const gain = audio.createGain();

  oscillator.connect(gain);
  gain.connect(audio.destination);

  oscillator.type = "sawtooth";

  oscillator.frequency.setValueAtTime(130, audio.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    90,
    audio.currentTime + 0.35
  );
 
  gain.gain.setValueAtTime(0.25, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audio.currentTime + 0.4
  );

  oscillator.start();
  oscillator.stop(audio.currentTime + 0.4);
}
document.querySelectorAll(".desktop-item").forEach(icon => {
  icon.addEventListener("dragstart", e => e.preventDefault());
});


const GUESTLIST_URL =
  "https://wyygbaxkwqjuloywnxns.supabase.co/rest/v1/guestlist";

$("guestlistForm").addEventListener("submit", async event => {
  event.preventDefault();

  const input = $("guestlistName");
  const button = $("guestlistSubmit");
  const status = $("guestlistStatus");
  const name = input.value.trim();

  if (!name) return;

  button.disabled = true;
  status.textContent = "ADDING YOU...";

  try {
    const response = await fetch(GUESTLIST_URL, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify({ name })
    });

    if (!response.ok) throw new Error(await response.text());

    input.value = "";
    status.textContent = "YOU'RE ON THE LIST!";
  } catch (error) {
    console.error(error);
    status.textContent = "SOMETHING WENT WRONG. TRY AGAIN.";
  } finally {
    button.disabled = false;
  }
});


const irsTvVideo = $("irsTvVideo");
const irsTvWindow = $("irsTvWindow");
const irsTvScreen = $("irsTvScreen");
const irsTvVideoHost = $("irsTvVideoHost");

const IRS_TV_VIDEOS = [
  "https://dn710208.ca.archive.org/0/items/pkmn-vol-1-vhs/pkmn-vol1%20%281%29.mp4",
  "https://ia600909.us.archive.org/22/items/vts-01-1_20250717_0338/VTS_01_3.mp4",
  "https://ia600909.us.archive.org/22/items/vts-01-1_20250717_0338/VTS_01_1.mp4",
  "https://dn601203.us.archive.org/0/items/blank-vhs-nick/BLANK%20VHS%20Nick%20Part%201.mp4"
];

let irsTvIndex = Math.floor(Math.random() * IRS_TV_VIDEOS.length);
let irsTvInitialStart = true;
let irsTvStartPending = false;
let irsTvReadyToStart = false;
let irsTvRecovering = false;

function irsTvBufferedAhead() {
  for (let i = 0; i < irsTvVideo.buffered.length; i++) {
    if (
      irsTvVideo.currentTime >= irsTvVideo.buffered.start(i) &&
      irsTvVideo.currentTime <= irsTvVideo.buffered.end(i)
    ) {
      return irsTvVideo.buffered.end(i) - irsTvVideo.currentTime;
    }
  }

  return 0;
}

function irsTvPlay() {
  irsTvVideo.play().catch(() => {});
}

function irsTvTryPlay() {
  if (!irsTvReadyToStart || (!irsTvStartPending && !irsTvRecovering)) {
    return;
  }

  const target = irsTvRecovering ? 4 : 8;
  const remaining = Number.isFinite(irsTvVideo.duration)
    ? irsTvVideo.duration - irsTvVideo.currentTime
    : target;
  const requiredBuffer = Math.min(target, Math.max(1, remaining));

  if (irsTvBufferedAhead() >= requiredBuffer) {
    irsTvPlay();
  }
}

function irsTvLoad(index) {
  irsTvIndex = (index + IRS_TV_VIDEOS.length) % IRS_TV_VIDEOS.length;
  irsTvStartPending = true;
  irsTvReadyToStart = false;
  irsTvRecovering = false;
  irsTvVideo.src = IRS_TV_VIDEOS[irsTvIndex];
  irsTvVideo.load();
}

irsTvVideo.addEventListener("loadedmetadata", () => {
  if (irsTvInitialStart) {
    irsTvInitialStart = false;

    if (Number.isFinite(irsTvVideo.duration) && irsTvVideo.duration > 30) {
      irsTvVideo.addEventListener("seeked", () => {
        irsTvReadyToStart = true;
        irsTvTryPlay();
      }, { once: true });

      irsTvVideo.currentTime =
        Math.random() * (irsTvVideo.duration - 20);
      return;
    }
  }

  irsTvReadyToStart = true;
  irsTvTryPlay();
});

["progress", "canplay", "timeupdate"].forEach(eventName => {
  irsTvVideo.addEventListener(eventName, irsTvTryPlay);
});

irsTvVideo.addEventListener("waiting", () => {
  irsTvRecovering = true;
  irsTvReadyToStart = true;
  irsTvTryPlay();
});

irsTvVideo.addEventListener("playing", () => {
  irsTvStartPending = false;
  irsTvRecovering = false;
});

irsTvVideo.addEventListener("ended", () => {
  irsTvLoad(irsTvIndex + 1);
});

irsTvVideo.addEventListener("error", () => {
  irsTvLoad(irsTvIndex + 1);
});


irsTvVideo.muted = true;
irsTvLoad(irsTvIndex);


$("openIRSTV").addEventListener("click", () => {
  showWindow("irsTvWindow");

  irsTvScreen.appendChild(irsTvVideo);
  irsTvVideo.muted = false;
  irsTvVideo.volume = 0.8;

  irsTvTryPlay();
});


document
  .querySelector('[data-close="irsTvWindow"]')
  .addEventListener("click", () => {
    irsTvVideo.muted = true;
    irsTvVideoHost.appendChild(irsTvVideo);
  });

const TAPE4_UNLOCKED_KEY = "irs-collectable-tape-4-unlocked";
const TAPE4_COLLECTED_KEY = "irs-collectable-tape-4-collected";
const tape4 = $("collectableTape4");

function maybeRevealTape4() {
  const conditionsMet =
    !irsTvWindow.hidden &&
    !irsTvVideo.paused &&
    !irsTvVideo.muted &&
    trainAudio && !trainAudio.paused &&
    !audio.paused &&
    current >= 0 &&
    TRACKS[current].title === "Take It" &&
    TRACKS[current].artist === "Flowered Up";

  if (conditionsMet && localStorage.getItem(TAPE4_COLLECTED_KEY) !== "yes") {
    localStorage.setItem(TAPE4_UNLOCKED_KEY, "yes");
    tape4.hidden = false;
  }
}

["play", "pause", "ended"].forEach(eventName => {
  audio.addEventListener(eventName, maybeRevealTape4);
  irsTvVideo.addEventListener(eventName, maybeRevealTape4);
});

$("openIRSTV").addEventListener("click", maybeRevealTape4);
document.querySelector('[data-close="irsTvWindow"]')
  .addEventListener("click", maybeRevealTape4);

tape4.addEventListener("click", () => {
  tape4.hidden = true;
  localStorage.setItem(TAPE4_COLLECTED_KEY, "yes");

  const trackIndex = addRecoveredTrack({
    title: "Keep Your Eyes Off The Clock",
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: "assets/Keep Your Eyes Off The Clock.mp3"
  });

  showWindow("playerWindow");
  loadTrack(trackIndex, true);
});

if (localStorage.getItem(TAPE4_COLLECTED_KEY) === "yes") {
  tape4.hidden = true;
}



const SAVER_CASSETTE_UNLOCKED_KEY = "irs-screensaver-cassette-unlocked";
const SAVER_CASSETTE_KEY = "irs-screensaver-cassette-collected";
const TAPE3_UNLOCKED_KEY = "irs-collectable-tape-3-unlocked";
const TAPE3_COLLECTED_KEY = "irs-collectable-tape-3-collected";
const RECYCLE_UNLOCK_KEY = "irs-recycle-unlocked";
const RECYCLE_COLLECTED_KEY = "irs-recycle-collected";

let saverTimer;
let saverFrame;
let saverActive = false;
let saverCornerHit = false;
let saverX = 30;
let saverY = 30;
let saverVX = 3.2;
let saverVY = 2.7;
let lastSaverTime = 0;

const saver = $("screensaver");
const saverLogo = $("screensaverLogo");
const saverConfetti = $("screensaverConfetti");

function resetSaverTimer() {
  clearTimeout(saverTimer);

  const gameInPlay = [
    "snakeWindow",
    "minesweeperWindow",
    "invadersWindow",
    "pongWindow",
    "backroomsWindow"
  ].some(id => {
    const gameWindow = $(id);
    return gameWindow && !gameWindow.hidden;
  });

  if (gameInPlay) {
    if (saverActive) stopScreensaver();
    return;
  }

  if (!irsTvWindow.hidden) {
    if (saverActive) stopScreensaver();
    return;
  }

  if (!saverActive) saverTimer = setTimeout(startScreensaver, 60000);
}

function startScreensaver() {
  if (saverActive || !irsTvWindow.hidden) return;
  saverActive = true;
  saverCornerHit = false;
  saver.hidden = false;
  saverX = 30;
  saverY = 30;
  saverVX = 3.2;
  saverVY = 2.7;
  lastSaverTime = 0;
  saverFrame = requestAnimationFrame(moveSaverLogo);
}

function stopScreensaver() {
  if (!saverActive) return;
  saverActive = false;
  cancelAnimationFrame(saverFrame);
  saver.hidden = true;
  saverConfetti.innerHTML = "";

  if (saverCornerHit &&
      localStorage.getItem(SAVER_CASSETTE_KEY) !== "yes") {
    localStorage.setItem(SAVER_CASSETTE_UNLOCKED_KEY, "yes");
    $("screenCassette").hidden = false;
  }
  resetSaverTimer();
}

function makeConfetti() {
  for (let i = 0; i < 100; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti-piece";
    piece.style.left = "50%";
    piece.style.top = "50%";
    piece.style.background = `hsl(${Math.random() * 360},90%,60%)`;
    piece.style.setProperty("--dx", `${(Math.random() - .5) * innerWidth}px`);
    piece.style.setProperty("--dy", `${(Math.random() - .5) * innerHeight}px`);
    saverConfetti.append(piece);
  }
}

function moveSaverLogo(time) {
  if (!saverActive) return;

  const width = saver.clientWidth;
  const height = saver.clientHeight;
  const logoWidth = saverLogo.offsetWidth || 150;
  const logoHeight = saverLogo.offsetHeight || 110;
  const maxX = Math.max(0, width - logoWidth);
  const maxY = Math.max(0, height - logoHeight);

  const elapsed = lastSaverTime ? Math.min((time - lastSaverTime) / 16.67, 2) : 1;
  lastSaverTime = time;

  saverX += saverVX * elapsed;
  saverY += saverVY * elapsed;

  let hitX = false;
  let hitY = false;

  if (saverX <= 0 || saverX >= maxX) {
    saverX = Math.max(0, Math.min(maxX, saverX));
    saverVX *= -1;
    hitX = true;
  }
  if (saverY <= 0 || saverY >= maxY) {
    saverY = Math.max(0, Math.min(maxY, saverY));
    saverVY *= -1;
    hitY = true;
  }

  if (hitX && hitY && !saverCornerHit) {
    saverCornerHit = true;
    makeConfetti();
    saverVX *= 1.08;
    saverVY *= 1.08;
  }

  saverLogo.style.left = `${saverX}px`;
  saverLogo.style.top = `${saverY}px`;
  saverFrame = requestAnimationFrame(moveSaverLogo);
}

["pointerdown", "pointermove", "keydown", "touchstart"].forEach(eventName => {
  document.addEventListener(eventName, () => {
    if (saverActive) stopScreensaver();
    else resetSaverTimer();
  }, { passive: true });
});

$("screenCassette").addEventListener("click", () => {
  $("screenCassette").hidden = true;
  localStorage.setItem(SAVER_CASSETTE_KEY, "yes");
  showWindow("playerWindow");
  const trackIndex = addRecoveredTrack({
    title: "Spread Eagle",
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: "assets/SpreadEagle.mp3"
  });
  loadTrack(trackIndex, true);
});

$("yeahDawgTape").addEventListener("click", () => {
  $("yeahDawgTape").hidden = true;
  localStorage.setItem(TAPE3_COLLECTED_KEY, "yes");
  const trackIndex = addRecoveredTrack({
    title: "FISH ON",
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: "assets/FISH ON.mp3"
  });

  showWindow("playerWindow");
  loadTrack(trackIndex, true);
});

if (localStorage.getItem(SAVER_CASSETTE_KEY) === "yes") {
  $("screenCassette").hidden = true;
} else if (localStorage.getItem(SAVER_CASSETTE_UNLOCKED_KEY) === "yes") {
  $("screenCassette").hidden = false;
}

if (localStorage.getItem(TAPE3_COLLECTED_KEY) === "yes") {
  $("yeahDawgTape").hidden = true;
} else if (localStorage.getItem(TAPE3_UNLOCKED_KEY) === "yes") {
  $("yeahDawgTape").hidden = false;
}

if (localStorage.getItem(TAPE4_COLLECTED_KEY) === "yes") {
  tape4.hidden = true;
} else if (localStorage.getItem(TAPE4_UNLOCKED_KEY) === "yes") {
  tape4.hidden = false;
}
resetSaverTimer();


$("openIRSTV").addEventListener("click", resetSaverTimer);
document.querySelector('[data-close="irsTvWindow"]')
  .addEventListener("click", () => setTimeout(resetSaverTimer, 0));




function checkRecycleUnlock() {
  if (Number(score) > 200) {
    localStorage.setItem(RECYCLE_UNLOCK_KEY, "yes");
    $("openRecycle").hidden = false;
  }
}

if (localStorage.getItem(RECYCLE_UNLOCK_KEY) === "yes") {
  $("openRecycle").hidden = false;
}

$("openRecycle").addEventListener("click", () => {
  showWindow("recycleWindow");
  loadRecycleFiles();
  loadRecycleMessages();
});




const RECYCLE_FILES = [
  { name: "805a7a0a-84db-43a7-99b6-d4f4591037b7.JPG", type: "image" },
  { name: "9e9863933bdc425e982649741af946a9.mov", type: "video" },
  { name: "IMG_6441.mov", type: "video" },
  { name: "Sanctuary I.mp3", type: "audio" }
];

function getCollectedFiles() {
  try {
    return JSON.parse(localStorage.getItem(RECYCLE_COLLECTED_KEY) || "[]");
  } catch {
    return [];
  }
}

function loadRecycleFiles() {
  const container = $("recycleFiles");
  const collected = getCollectedFiles();
  container.innerHTML = "";

  RECYCLE_FILES.filter(file => !collected.includes(file.name)).forEach(file => {
    const button = document.createElement("button");
    button.className = "recycle-file";
    button.type = "button";

    const image = document.createElement("img");
    image.src = file.type === "audio" ? "assets/cassette.png" : "assets/Document.png";
    image.alt = "";

    const label = document.createElement("span");
    label.textContent = file.type === "audio" ? "collectable tape 2" : file.name;

    button.append(image, label);
    button.addEventListener("click", () => openRecycleFile(file));
    container.append(button);
  });

  if (!container.children.length) {
    container.textContent = "NO FILES REMAIN.";
  }
}

function openRecycleFile(file) {
  if (file.type === "audio") {
    collectRecycleAudio(file);
    return;
  }

  const viewer = $("recycleViewer");
  viewer.hidden = false;
  viewer.innerHTML = "";

  let media;
  if (file.type === "image") {
    media = document.createElement("img");
  } else {
    media = document.createElement("video");
    media.controls = true;
    media.playsInline = true;
  }

  media.src = `assets/recycle/${encodeURIComponent(file.name)}`;
  viewer.append(media);

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "CLOSE";
  close.addEventListener("click", () => {
    media.pause?.();
    viewer.hidden = true;
    viewer.innerHTML = "";
  });
  viewer.append(close);
}


if (localStorage.getItem(SAVER_CASSETTE_KEY) === "yes") {
  addRecoveredTrack({
    title: "Spread Eagle",
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: "assets/SpreadEagle.mp3"
  });
}
if (localStorage.getItem(TAPE3_COLLECTED_KEY) === "yes") {
  addRecoveredTrack({
    title: "FISH ON",
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: "assets/FISH ON.mp3"
  });
}
if (localStorage.getItem(TAPE4_COLLECTED_KEY) === "yes") {
  addRecoveredTrack({
    title: "Keep Your Eyes Off The Clock",
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: "assets/Keep Your Eyes Off The Clock.mp3"
  });
}
getCollectedFiles().forEach(fileName => {
  const file = RECYCLE_FILES.find(item => item.name === fileName && item.type === "audio");
  if (file) {
    addRecoveredTrack({
      title: file.name.replace(/\.mp3$/i, ""),
      artist: "Insane Revenue Service - RECOVERED FILE",
      src: `assets/recycle/${encodeURIComponent(file.name)}`
    });
  }
});


renderPlaylist();

function collectRecycleAudio(file) {
  const collected = getCollectedFiles();
  if (!collected.includes(file.name)) collected.push(file.name);
  localStorage.setItem(RECYCLE_COLLECTED_KEY, JSON.stringify(collected));

  const trackIndex = addRecoveredTrack({
    title: file.name.replace(/\.mp3$/i, ""),
    artist: "Insane Revenue Service - RECOVERED FILE",
    src: `assets/recycle/${encodeURIComponent(file.name)}`
  });

  loadRecycleFiles();
  showWindow("playerWindow");
  loadTrack(trackIndex, true);
}




const RECYCLE_MESSAGES_URL =
  `${SUPABASE_URL}/rest/v1/recycle_bin_messages`;

async function loadRecycleMessages() {
  const list = $("recycleMessages");
  list.textContent = "LOADING MESSAGES...";

  try {
    const response = await fetch(
      `${RECYCLE_MESSAGES_URL}?select=author,message,created_at&order=created_at.desc&limit=50`,
      { headers: { apikey: SUPABASE_KEY } }
    );
    if (!response.ok) throw new Error("Could not load messages");

    const messages = await response.json();
    list.innerHTML = "";

    if (!messages.length) {
      list.textContent = "NO MESSAGES YET.";
      return;
    }

    messages.forEach(entry => {
      const item = document.createElement("div");
      item.className = "recycle-message";

      const meta = document.createElement("small");
      meta.textContent =
        `${entry.author || "ANONYMOUS"} · ${new Date(entry.created_at).toLocaleString()}`;

      const message = document.createElement("div");
      message.textContent = entry.message;

      item.append(meta, message);
      list.append(item);
    });
  } catch (error) {
    list.textContent = "MESSAGES UNAVAILABLE.";
    console.error(error);
  }
}

$("sendRecycleMessage").addEventListener("click", async () => {
  const author = $("recycleAuthor").value.trim() || "ANONYMOUS";
  const message = $("recycleMessage").value.trim();
  const status = $("recycleMessageStatus");
  const button = $("sendRecycleMessage");

  if (!message || message.length > 500) {
    status.textContent = "ENTER A MESSAGE (1–500 CHARACTERS).";
    return;
  }

  button.disabled = true;
  status.textContent = "SAVING...";

  try {
    const response = await fetch(RECYCLE_MESSAGES_URL, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify({ author: author.slice(0, 30), message })
    });

    if (!response.ok) throw new Error(await response.text());

    $("recycleMessage").value = "";
    status.textContent = "MESSAGE SAVED.";
    await loadRecycleMessages();
  } catch (error) {
    status.textContent = "COULD NOT SAVE MESSAGE.";
    console.error(error);
  } finally {
    button.disabled = false;
  }
});



const yeahDawg = $("yeahDawg");
const yeahDawgImage = $("yeahDawgImage");
yeahDawg.hidden = true;

let yeahDawgTimer;
let yeahDawgActive = false;
const YEAH_DAWG_INTERVAL = 10 * 60 * 1000;

function showYeahDawg() {
  if (yeahDawgActive) return;

  yeahDawgActive = true;
  yeahDawg.hidden = false;
  yeahDawg.classList.remove("peeking");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (yeahDawgActive) {
        yeahDawg.classList.add("peeking");
        yeahDawgTimer = setTimeout(hideYeahDawg, 5000);
      }
    });
  });
}

function hideYeahDawg() {
  yeahDawg.classList.remove("peeking");
  yeahDawgActive = false;


  yeahDawgTimer = setTimeout(() => {
    showYeahDawg();
  }, YEAH_DAWG_INTERVAL);
}

function scheduleYeahDawg() {

  const maskPreload = new Image();
  const scheduleFirstPeek = () => {
    yeahDawgTimer = setTimeout(showYeahDawg, YEAH_DAWG_INTERVAL);
  };
  maskPreload.onload = scheduleFirstPeek;
  maskPreload.onerror = scheduleFirstPeek;
  maskPreload.src = "assets/bliss-wallpaper mask.png";
}

yeahDawg.addEventListener("click", async () => {
  if (!yeahDawgActive) return;

  yeahDawgActive = false;
  clearTimeout(yeahDawgTimer);

  const dogAudio = new Audio("assets/yeahdawg.mp3");
  dogAudio.play().catch(() => {});

  yeahDawgImage.src = "assets/yeahdawg2.png";
  await new Promise(resolve => setTimeout(resolve, 800));

  yeahDawgImage.src = "assets/yeahdawg1.png";
  await new Promise(resolve => setTimeout(resolve, 100));

  yeahDawgImage.src = "assets/yeahdawg2.png";
  yeahDawg.classList.remove("peeking");

  await new Promise(resolve => setTimeout(resolve, 800));

  yeahDawg.hidden = true;

  const tape = $("yeahDawgTape");
  if (localStorage.getItem(TAPE3_COLLECTED_KEY) !== "yes") {
    localStorage.setItem(TAPE3_UNLOCKED_KEY, "yes");
    tape.hidden = false;
  }
  yeahDawgTimer = setTimeout(showYeahDawg, YEAH_DAWG_INTERVAL);
});

scheduleYeahDawg();


const COLLECTIBLE_STORAGE_KEY = "irs-member-collection-v1";
const COLLECTIBLE_PENDING_KEY = "irs-member-pending-song-v1";
const COLLECTIBLE_MODELS = Object.freeze([
  { id: "jo", name: "Jo", glb: "assets/Jo.glb", usdz: "assets/Jo.usdz" },
  { id: "kiks", name: "Kiks", glb: "assets/Kiks.glb", usdz: "assets/Kiks.usdz" },
  { id: "lars", name: "Lars", glb: "assets/Lars.glb", usdz: "assets/Lars.usdz" },
  { id: "liman", name: "Liman", glb: "assets/Liman.glb", usdz: "assets/Liman.usdz" },
  { id: "maup", name: "Maup", glb: "assets/Maup.glb", usdz: "assets/Maup.usdz" },
  { id: "rizz", name: "Rizz", glb: "assets/Rizz.glb", usdz: "assets/Rizz.usdz" },
  { id: "vinnie-boo", name: "Vinnie Boo", glb: "assets/Vinnie Boo.glb", usdz: "assets/Vinnie Boo.usdz" }
]);

COLLECTIBLE_MODELS.forEach(({ glb }) => {
  fetch(glb, { cache: "force-cache" }).catch(() => {});
});

function getCollectibleCollection() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLLECTIBLE_STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    const validModels = new Set(COLLECTIBLE_MODELS.map(model => model.id));
    const songIds = new Set();
    const modelIds = new Set();
    return saved.filter(record => {
      if (
        !record ||
        typeof record.songId !== "string" ||
        !validModels.has(record.collectibleId) ||
        songIds.has(record.songId) ||
        modelIds.has(record.collectibleId)
      ) return false;
      songIds.add(record.songId);
      modelIds.add(record.collectibleId);
      return true;
    });
  } catch {
    return [];
  }
}

function awardCollectibleForSong(songId) {
  if (typeof songId !== "string" || !songId.trim()) {
    return { status: "invalid-song" };
  }

  const normalizedSongId = songId.trim();
  const collection = getCollectibleCollection();
  const existing = collection.find(record => record.songId === normalizedSongId);

  if (existing) {
    return {
      status: "already-collected",
      record: existing,
      collectible: COLLECTIBLE_MODELS.find(model => model.id === existing.collectibleId)
    };
  }

  const claimedIds = new Set(collection.map(record => record.collectibleId));
  const available = COLLECTIBLE_MODELS.filter(model => !claimedIds.has(model.id));

  if (!available.length) return { status: "collection-full" };

  const selected = available[Math.floor(Math.random() * available.length)];
  const record = {
    songId: normalizedSongId,
    collectibleId: selected.id,
    awardedAt: new Date().toISOString()
  };

  try {
localStorage.setItem(
  COLLECTIBLE_STORAGE_KEY,
  JSON.stringify([...collection, record])
);

updateCollectiblesShortcut();

return { status: "awarded", record, collectible: selected };
  } catch {
    return { status: "storage-unavailable" };
  }
}

function rememberPendingCollectibleSong(songId) {
  if (typeof songId !== "string" || !songId.trim()) return false;
  try {
    localStorage.setItem(
      COLLECTIBLE_PENDING_KEY,
      JSON.stringify({ songId: songId.trim(), createdAt: Date.now() })
    );
    return true;
  } catch {
    return false;
  }
}

function awardPendingCollectible() {
  let pending;
  try {
    pending = JSON.parse(localStorage.getItem(COLLECTIBLE_PENDING_KEY) || "null");
  } catch {
    return { status: "no-pending-purchase" };
  }

  if (!pending || typeof pending.songId !== "string") {
    return { status: "no-pending-purchase" };
  }

  const result = awardCollectibleForSong(pending.songId);
  if (["awarded", "already-collected", "collection-full"].includes(result.status)) {
    localStorage.removeItem(COLLECTIBLE_PENDING_KEY);
  }
  return result;
}
function renderCollectiblesInventory() {
  const inventory = $("collectiblesInventory");
  if (!inventory) return;

  inventory.replaceChildren();

  getCollectibleCollection().forEach(record => {
    const model = COLLECTIBLE_MODELS.find(item => item.id === record.collectibleId);
    if (!model) return;

    const item = document.createElement("button");
    item.type = "button";
    item.setAttribute("aria-label", "View " + model.name);

    const figure = document.createElement("model-viewer");
    figure.src = model.glb;
    figure.setAttribute("camera-controls", "");
    figure.setAttribute("interaction-prompt", "none");
    figure.setAttribute("shadow-intensity", "1");
    figure.setAttribute("exposure", "1");
    figure.setAttribute("scale", "2 2 2");
    figure.setAttribute("alt", model.name);

    item.appendChild(figure);
    item.addEventListener("click", () => openCollectibleModel(model));
    inventory.appendChild(item);
  });
}

let collectibleFlashTimer = null;
let collectibleRewardTimer = null;

function playCollectibleReward(model, onComplete = null) {
  const reward = $("collectibleReward");
  const viewer = $("collectibleRewardModel");
  const timer = $("collectibleRewardTimer");
  const message = $("collectibleRewardMessage");

  if (!reward || !viewer || !timer || !message) {
    if (typeof onComplete === "function") onComplete();
    return;
  }

  clearTimeout(collectibleFlashTimer);
  clearInterval(collectibleRewardTimer);

  reward.hidden = false;
  reward.classList.remove("shrinking");
  message.textContent = "SELECTING YOUR IRS MEMBER COLLECTIBLE...";
  timer.textContent = "";

  const selectedIndex = COLLECTIBLE_MODELS.findIndex(item => item.id === model.id);
  if (selectedIndex < 0) {
    if (typeof onComplete === "function") onComplete();
    reward.hidden = true;
    return;
  }

  let flashIndex = Math.floor(Math.random() * COLLECTIBLE_MODELS.length);
  let rollCount = 0;
  const totalRolls = COLLECTIBLE_MODELS.length * 3 + ((selectedIndex - flashIndex + COLLECTIBLE_MODELS.length) % COLLECTIBLE_MODELS.length);
  const minimumDelay = 45;
  const maximumDelay = 620;
  const initialDelay = 45;
  const easingPower = 2.8;

  const showNextCollectible = () => {
    const flashingModel = COLLECTIBLE_MODELS[flashIndex];
    viewer.src = flashingModel.glb;
    viewer.setAttribute("ios-src", flashingModel.usdz);

    flashIndex = (flashIndex + 1) % COLLECTIBLE_MODELS.length;
    rollCount += 1;

    if (rollCount >= totalRolls) {
      message.textContent = model.name + " — YOUR IRS MEMBER COLLECTIBLE! drag to spin!";

      const startRewardCountdown = () => {
        viewer.removeEventListener("load", startRewardCountdown);
        viewer.removeEventListener("error", startRewardCountdown);

        let seconds = 10;
        timer.textContent = seconds;

        collectibleRewardTimer = setInterval(() => {
          seconds -= 1;
          timer.textContent = seconds;

          if (seconds <= 0) {
            clearInterval(collectibleRewardTimer);
            reward.classList.add("shrinking");

            setTimeout(() => {
              reward.hidden = true;
              reward.classList.remove("shrinking");

              if (typeof onComplete === "function") {
                onComplete();
              }
            }, 850);
          }
        }, 1000);
      };

      viewer.addEventListener("load", startRewardCountdown, { once: true });
      viewer.addEventListener("error", startRewardCountdown, { once: true });
      viewer.src = model.glb;
      viewer.setAttribute("ios-src", model.usdz);
      return;
    }

    const progress = rollCount / totalRolls;
    const easedProgress = Math.pow(progress, easingPower);
    const delay = initialDelay + (maximumDelay - initialDelay) * easedProgress;

    collectibleFlashTimer = setTimeout(showNextCollectible, Math.max(minimumDelay, delay));
  };

  viewer.src = COLLECTIBLE_MODELS[flashIndex].glb;
  viewer.setAttribute("ios-src", COLLECTIBLE_MODELS[flashIndex].usdz);
  flashIndex = (flashIndex + 1) % COLLECTIBLE_MODELS.length;
  rollCount = 1;
  collectibleFlashTimer = setTimeout(showNextCollectible, initialDelay);
}
function updateCollectiblesShortcut() {
  const shortcut = $("openCollectibles");
  if (!shortcut) return;

  shortcut.hidden = getCollectibleCollection().length === 0;
}
function openCollectibleModel(model) {
  const viewer = $("collectibleModelViewer");
  const panel = $("collectibleViewer");
  const title = $("collectibleViewerTitle");
  const glbLink = $("downloadCollectibleGlb");
  const usdzLink = $("downloadCollectibleUsdz");

  if (!viewer || !panel || !title || !glbLink || !usdzLink) return;

  title.textContent = model.name;
  viewer.src = model.glb;
  viewer.setAttribute("ios-src", model.usdz);

  glbLink.href = model.glb;
  glbLink.download = model.name + ".glb";

  usdzLink.href = model.usdz;
  usdzLink.download = model.name + ".usdz";

  panel.hidden = false;
}


updateCollectiblesShortcut();

const SHOP_CREATE_URL = `${SUPABASE_URL}/functions/v1/shop-create-order`;
const SHOP_VERIFY_URL = `${SUPABASE_URL}/functions/v1/shop-verify-payment`;
const SHOP_DOWNLOAD_URL = `${SUPABASE_URL}/functions/v1/shop-download`;
const SHOP_TURNSTILE_SITE_KEY = "0x4AAAAAAGe8SinjWa8q2CEK";

let shopTurnstileWidget = null;
let shopTurnstileToken = "";
let shopDownloadToken = "";
let shopCollectibleReward = null;
const SHOP_COLLECTIBLE_SONG_ID = "irs-digital-audio";

const shopForm = $("shopOrderForm");
const shopAmount = $("shopAmount");
const shopStatus = $("shopStatus");
const shopBuyButton = $("shopBuyButton");
const shopDownloads = $("shopDownloads");
const shopCatalog = $("shopCatalog");
const shopProductView = $("shopProductView");
const desktopDigitalDownload = !window.matchMedia("(max-width: 650px)").matches;

{
  const host = $("desktopDigitalDownloadHost");
  if (host && shopProductView) {
    shopProductView.hidden = false;
    host.append(shopProductView);
  }

  if (desktopDigitalDownload) {
    shopCatalog?.remove();
    $("shopBackToCatalog")?.remove();
  } else {
    $("openDigitalDownload")?.remove();
    shopCatalog?.remove();
    $("shopBackToCatalog")?.remove();
  }

  shopInitializeTurnstile();
}

function shopHeaders() {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json"
  };
}

function shopSetStatus(message) {
  shopStatus.textContent = message;
}

function shopShowProduct() {
  if (shopCatalog) shopCatalog.hidden = true;
  shopProductView.hidden = false;
}

function shopShowCatalog() {
  if (!shopCatalog) return;
  shopProductView.hidden = true;
  shopCatalog.hidden = false;
}

$("openDigitalDownload")?.addEventListener("click", () => {
  shopShowProduct();
  shopInitializeTurnstile();
});

$("shopBackToCatalog")?.addEventListener("click", shopShowCatalog);

function shopShowDownloads(token) {
  shopDownloadToken = token;
  shopDownloads.hidden = false;
  shopBuyButton.disabled = false;
  shopSetStatus("ORDER READY — SELECT YOUR DOWNLOAD.");
}

function shopResetTurnstile() {
  shopTurnstileToken = "";

  if (window.turnstile && shopTurnstileWidget !== null) {
    window.turnstile.reset(shopTurnstileWidget);
  }
}

function shopLoadTurnstile() {
  if (window.turnstile) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector(
      'script[src*="challenges.cloudflare.com/turnstile"]'
    );

    if (existing) {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function shopInitializeTurnstile() {
  try {
    await shopLoadTurnstile();

    if (shopTurnstileWidget !== null) return;

    shopTurnstileWidget = window.turnstile.render("#shopTurnstile", {
      sitekey: SHOP_TURNSTILE_SITE_KEY,
      callback: token => {
        shopTurnstileToken = token;
      },
      "expired-callback": () => {
        shopTurnstileToken = "";
      },
      "error-callback": () => {
        shopTurnstileToken = "";
        shopSetStatus("SECURITY CHECK ERROR — PLEASE RETRY.");
      }
    });
  } catch (error) {
    console.error("SHOP TURNSTILE ERROR:", error);
    shopSetStatus("SECURITY CHECK UNAVAILABLE — PLEASE RELOAD.");
  }
}

async function shopCreateOrder(amount, token) {
  const response = await fetch(SHOP_CREATE_URL, {
    method: "POST",
    headers: shopHeaders(),
    body: JSON.stringify({
      amount,
      turnstileToken: token
    })
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Could not create order.");
  }

  return data;
}

async function shopVerifyPayment(orderReference) {
  const response = await fetch(SHOP_VERIFY_URL, {
    method: "POST",
    headers: shopHeaders(),
    body: JSON.stringify({
      order_reference: orderReference
    })
  });

  const data = await response.json();

  if (!response.ok || !data.success || !data.download_token) {
    throw new Error(
      data.message || data.error || "Payment has not been confirmed."
    );
  }

  return data;
}

async function shopDownload(format) {
  if (!shopDownloadToken) {
    shopSetStatus("NO DOWNLOAD AUTHORIZATION FOUND.");
    return;
  }

  const button = format === "mp3"
    ? $("shopDownloadMp3")
    : $("shopDownloadWav");

  button.disabled = true;
  shopSetStatus(`PREPARING ${format.toUpperCase()} DOWNLOAD...`);

  try {
    const response = await fetch(SHOP_DOWNLOAD_URL, {
      method: "POST",
      headers: shopHeaders(),
      body: JSON.stringify({
        download_token: shopDownloadToken,
        format
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.download_url) {
      throw new Error(data.error || "Download unavailable.");
    }

shopCollectibleReward = awardCollectibleForSong(SHOP_COLLECTIBLE_SONG_ID);

    if (shopCollectibleReward.status === "awarded") {
      shopSetStatus("YOUR COLLECTIBLE IS READY!");
      playCollectibleReward(
        shopCollectibleReward.collectible,
        () => window.location.assign(data.download_url)
      );
    } else {
      window.location.assign(data.download_url);
      shopSetStatus("DOWNLOAD STARTED.");
    }
  } catch (error) {
    console.error("SHOP DOWNLOAD ERROR:", error);
    shopSetStatus(error.message || "DOWNLOAD FAILED.");
  } finally {
    button.disabled = false;
  }
}

shopForm.addEventListener("submit", async event => {
  event.preventDefault();

  const amount = Number(shopAmount.value);

  if (
    !Number.isFinite(amount) ||
    (amount > 0 && amount < 1) ||
    amount > 99999999.99 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 0.00001
  ) {
    shopSetStatus("ENTER A VALID AMOUNT.");
    return;
  }

  if (!shopTurnstileToken) {
    shopSetStatus("PLEASE COMPLETE THE SECURITY CHECK.");
    return;
  }

  shopBuyButton.disabled = true;
  shopDownloads.hidden = true;
  shopSetStatus("CREATING YOUR ORDER...");

  const token = shopTurnstileToken;
  shopResetTurnstile();

  try {
    const order = await shopCreateOrder(amount, token);

    if (order.payment_status === "free" && order.download_token) {
      shopShowDownloads(order.download_token);
      return;
    }

    if (
      order.payment_status === "pending" &&
      order.checkout_url
    ) {
      rememberPendingCollectibleSong(SHOP_COLLECTIBLE_SONG_ID);
      shopSetStatus("REDIRECTING TO SUMUP...");
      window.location.assign(order.checkout_url);
      return;
    }

    throw new Error("Unexpected order response.");
  } catch (error) {
    console.error("SHOP ORDER ERROR:", error);
    shopSetStatus(error.message || "ORDER FAILED. PLEASE TRY AGAIN.");
    shopBuyButton.disabled = false;
  }
});

$("shopDownloadMp3").addEventListener("click", () => {
  shopDownload("mp3");
});

$("shopDownloadWav").addEventListener("click", () => {
  shopDownload("wav");
});


async function shopHandlePaymentReturn() {
  const params = new URLSearchParams(window.location.search);

  if (params.get("shop") !== "return") return;

  showWindow("digitalDownloadWidget");
  shopShowProduct();
  shopInitializeTurnstile();

  const orderReference = params.get("order");

  if (!orderReference) {
    shopSetStatus("ORDER REFERENCE MISSING.");
    return;
  }

  shopBuyButton.disabled = true;
  shopSetStatus("VERIFYING PAYMENT WITH SUMUP...");

  try {
    const result = await shopVerifyPayment(orderReference);
    shopCollectibleReward = awardPendingCollectible();
    shopShowDownloads(result.download_token);

    if (shopCollectibleReward.status === "awarded") {
      playCollectibleReward(shopCollectibleReward.collectible);
    }
  } catch (error) {
    console.error("SHOP PAYMENT VERIFICATION ERROR:", error);
    shopSetStatus(
      error.message || "PAYMENT NOT CONFIRMED. PLEASE CONTACT US."
    );
    shopBuyButton.disabled = false;
  } finally {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("shop");
    cleanUrl.searchParams.delete("order");
    window.history.replaceState({}, "", cleanUrl);
  }
}

shopHandlePaymentReturn();
