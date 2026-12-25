const K_TRUE = "true";
const K_FALSE = "false";

const MINESWEEPER_SUPABASE_URL = "https://wyygbaxkwqjuloywnxns.supabase.co";
const MINESWEEPER_SUPABASE_KEY = "sb_publishable_8iKzf4qBwlOCemlWt3H7uA_ucIFxN0Y";
const MINESWEEPER_LEADERBOARD_URL = MINESWEEPER_SUPABASE_URL + "/rest/v1/minesweeper_leaderboard";
const MINESWEEPER_MORE_LEADERBOARD_URL = MINESWEEPER_SUPABASE_URL + "/rest/v1/minesweeper_more_leaderboard";

let row_count = 8;
let col_count = 8;
let mine_count = 10;
let mine_array = [];
let time_count = 0;
let timer_id = null;
let game_started = false;
let game_ended = false;
let first_click = true;
let rest_mine = 10;
let oLeftBox, oRightBox, oImgFace, oMainFrame;
let pendingScore = null;
let pendingMoreScore = null;
let currentMode = "normal";
let mineCellSize = 18;

const mineImages = {
  smile: "https://raw.githubusercontent.com/insanerevenueservice/minesweeper/master/images/smile.gif",
  win: "https://raw.githubusercontent.com/insanerevenueservice/minesweeper/master/images/win.gif",
  blast: "https://raw.githubusercontent.com/insanerevenueservice/minesweeper/master/images/blast.gif",
  bomb: "https://raw.githubusercontent.com/insanerevenueservice/minesweeper/master/images/bomb.gif",
  flag: "https://raw.githubusercontent.com/insanerevenueservice/minesweeper/master/images/flag.gif",
  error: "https://raw.githubusercontent.com/insanerevenueservice/minesweeper/master/images/error.gif"
};

function createMineArray(safeIndex = -1) {
  const total = row_count * col_count;
  const values = Array(total).fill(0);
  const candidates = Array.from({ length: total }, (_, index) => index)
    .filter(index => index !== safeIndex);

  // Fisher-Yates shuffle: every board position is selected uniformly.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  candidates.slice(0, mine_count).forEach(index => { values[index] = 9; });

  for (let index = 0; index < total; index++) {
    if (values[index] !== 9) continue;
    const row = Math.floor(index / col_count);
    const col = index % col_count;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= row_count || nc < 0 || nc >= col_count) continue;
        const neighbor = nr * col_count + nc;
        if (values[neighbor] !== 9) values[neighbor]++;
      }
    }
  }
  return values;
}

function stopTimer() {
  if (timer_id !== null) window.clearInterval(timer_id);
  timer_id = null;
}

function startTimer() {
  if (game_started || game_ended) return;
  game_started = true;
  timer_id = window.setInterval(() => {
    const timeLimit = currentMode === "more" ? 99999 : 999;
    time_count = Math.min(timeLimit, time_count + 1);
    oRightBox.textContent = String(time_count);
    if (time_count >= timeLimit) stopTimer();
  }, 1000);
}

function setCellContent(cell, imageUrl, alt) {
  cell.replaceChildren();
  const image = document.createElement("img");
  image.src = imageUrl;
  image.alt = alt;
  image.width = 15;
  image.height = 15;
  image.style.padding = "0";
  image.style.margin = "0";
  cell.appendChild(image);
}

function setCellNumber(cell, value) {
  cell.className = value === 0 ? "mine_down" : "mine_down_" + value;
  cell.textContent = value === 0 ? "" : String(value);
  cell.dataset.expanded = K_TRUE;
  cell.setAttribute("aria-label", value === 0 ? "Empty, revealed" : value + " adjacent mines");
}

function neighborsOf(index) {
  const row = Math.floor(index / col_count);
  const col = index % col_count;
  const neighbors = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < row_count && nc >= 0 && nc < col_count) {
        neighbors.push(nr * col_count + nc);
      }
    }
  }
  return neighbors;
}

function revealCell(index) {
  if (game_ended) return;
  const cell = document.getElementById("mine_" + index);
  if (!cell || cell.dataset.expanded === K_TRUE || cell.dataset.marked === K_TRUE) return;

  if (first_click) {
    first_click = false;
    if (mine_array[index] === 9) {
      mine_array = createMineArray(index);
      mine_array.forEach((value, i) => {
        document.getElementById("mine_" + i).dataset.mineValue = String(value);
      });
    }
  }

  startTimer();
  const value = Number(cell.dataset.mineValue);
  if (value === 9) {
    cell.className = "mine_down_bomb_blast";
    cell.dataset.expanded = K_TRUE;
    setCellContent(cell, mineImages.bomb, "Mine");
    endGame(false);
    return;
  }

  setCellNumber(cell, value);
  if (value === 0) neighborsOf(index).forEach(revealCell);
  checkWin();
}

function toggleFlag(index) {
  if (game_ended) return;
  const cell = document.getElementById("mine_" + index);
  if (!cell || cell.dataset.expanded === K_TRUE) return;

  if (cell.dataset.marked === K_TRUE) {
    cell.dataset.marked = K_FALSE;
    cell.dataset.detected = K_FALSE;
    cell.replaceChildren();
    cell.textContent = "";
    cell.className = "mine_up";
    rest_mine++;
  } else {
    cell.dataset.marked = K_TRUE;
    cell.dataset.detected = K_FALSE;
    cell.className = "mine_up";
    setCellContent(cell, mineImages.flag, "Flag");
    rest_mine--;
  }
  oLeftBox.textContent = String(rest_mine);
}

function chordCell(index) {
  const cell = document.getElementById("mine_" + index);
  if (game_ended || !cell || cell.dataset.expanded !== K_TRUE) return;
  const value = Number(cell.dataset.mineValue);
  if (!value) return;
  const neighbors = neighborsOf(index);
  const flags = neighbors.filter(i =>
    document.getElementById("mine_" + i).dataset.marked === K_TRUE
  ).length;
  if (flags !== value) return;
  neighbors.forEach(i => {
    const neighbor = document.getElementById("mine_" + i);
    if (neighbor.dataset.marked !== K_TRUE && neighbor.dataset.expanded !== K_TRUE) {
      revealCell(i);
    }
  });
}

function checkWin() {
  const safeCells = row_count * col_count - mine_count;
  const revealedSafeCells = Array.from({ length: row_count * col_count }, (_, i) => i)
    .filter(i => {
      const cell = document.getElementById("mine_" + i);
      return mine_array[i] !== 9 && cell.dataset.expanded === K_TRUE;
    }).length;
  if (revealedSafeCells === safeCells) endGame(true);
}

function endGame(won) {
  if (game_ended) return;
  game_ended = true;
  stopTimer();
  if (won) {
    oImgFace.src = mineImages.win;
    if (currentMode === "more") {
      pendingMoreScore = time_count;
      const scoreValue = document.getElementById("moreWinningTime");
      const submitPanel = document.getElementById("moreSubmit");
      if (scoreValue) scoreValue.textContent = time_count + " seconds";
      if (submitPanel) submitPanel.hidden = false;
    } else {
      pendingScore = time_count;
      const scoreValue = document.getElementById("minesweeperWinningTime");
      const submitPanel = document.getElementById("minesweeperSubmit");
      if (scoreValue) scoreValue.textContent = time_count + " seconds";
      if (submitPanel) submitPanel.hidden = false;
    }
    revealAllMines(true);
  } else {
    oImgFace.src = mineImages.blast;
    revealAllMines(false);
  }
}

function revealAllMines(won) {
  for (let i = 0; i < row_count * col_count; i++) {
    const cell = document.getElementById("mine_" + i);
    if (mine_array[i] === 9) {
      cell.className = "mine_down_bomb";
      setCellContent(cell, won || cell.dataset.marked === K_TRUE ? mineImages.flag : mineImages.bomb,
        won || cell.dataset.marked === K_TRUE ? "Flagged mine" : "Mine");
    } else if (!won && cell.dataset.marked === K_TRUE) {
      cell.className = "mine_down_bomb";
      setCellContent(cell, mineImages.error, "Incorrect flag");
    }
  }
}

function MineButton(value, index) {
  const cell = document.createElement("div");
  cell.id = "mine_" + index;
  cell.className = "mine_up";
  cell.style.width = mineCellSize + "px";
  cell.style.height = mineCellSize + "px";
  cell.dataset.mineValue = String(value);
  cell.dataset.expanded = K_FALSE;
  cell.dataset.marked = K_FALSE;
  cell.dataset.detected = K_FALSE;
  cell.dataset.index = String(index);
  cell.setAttribute("role", "button");
  cell.setAttribute("aria-label", "Covered square");
  cell.addEventListener("click", event => {
    if (event.shiftKey) chordCell(index);
    else revealCell(index);
  });
  cell.addEventListener("contextmenu", event => {
    event.preventDefault();
    toggleFlag(index);
  });
  cell.addEventListener("auxclick", event => {
    if (event.button === 1) {
      event.preventDefault();
      chordCell(index);
    }
  });
  return cell;
}

function FaceButton() {
  const wrap = document.createElement("div");
  wrap.className = "container_border";
  wrap.style.width = "30px";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "img_button_up";
  button.style.width = "24px";
  button.style.height = "24px";
  button.setAttribute("aria-label", "Restart game");
  oImgFace = document.createElement("img");
  oImgFace.src = mineImages.smile;
  oImgFace.alt = "Game status";
  oImgFace.style.padding = "0";
  oImgFace.style.margin = "2px 0 0";
  button.appendChild(oImgFace);
  button.addEventListener("click", RefreshMainFrame);
  wrap.appendChild(button);
  return wrap;
}

function FunctionBar() {
  const bar = document.createElement("div");
  bar.className = "function_bar_div";
  const panel = document.createElement("div");
  panel.className = "panle_down_div";

  oLeftBox = document.createElement("div");
  oLeftBox.className = "function_left_div";
  oLeftBox.textContent = String(mine_count);

  oRightBox = document.createElement("div");
  oRightBox.className = "function_right_div";
  oRightBox.textContent = "0";

  const middle = document.createElement("div");
  middle.className = "function_mid_div";
  middle.appendChild(FaceButton());
  panel.append(oLeftBox, oRightBox, middle);
  bar.appendChild(panel);
  return bar;
}

function MineArea() {
  const panel = document.createElement("div");
  panel.className = "panle_down_nopadding_div";
  const table = document.createElement("table");
  table.className = "mine_area_table";
  const body = document.createElement("tbody");

  for (let row = 0; row < row_count; row++) {
    const tr = document.createElement("tr");
    for (let col = 0; col < col_count; col++) {
      const index = row * col_count + col;
      const td = document.createElement("td");
      td.appendChild(MineButton(mine_array[index], index));
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
  table.appendChild(body);
  panel.appendChild(table);
  return panel;
}

function MainFrame() {
  const container = document.createElement("div");
  container.className = "main_container";
  container.style.width = ((mineCellSize + 6) * col_count + 6) + "px";
  container.append(FunctionBar(), MineArea());
  return container;
}

function RefreshMainFrame() {
  stopTimer();
  time_count = 0;
  game_started = false;
  game_ended = false;
  first_click = true;
  rest_mine = mine_count;
  pendingScore = null;
  pendingMoreScore = null;
  const panel = document.getElementById("minesweeperSubmit");
  if (panel) panel.hidden = true;
  const morePanel = document.getElementById("moreSubmit");
  if (morePanel) morePanel.hidden = true;
  const status = document.getElementById("minesweeperSubmitStatus");
  if (status) status.textContent = "";
  const moreStatus = document.getElementById("moreSubmitStatus");
  if (moreStatus) moreStatus.textContent = "";
  mine_array = createMineArray();
  const playground = document.getElementById("playground");
  const oldFrame = oMainFrame;
  oMainFrame = MainFrame();
  if (oldFrame && oldFrame.parentNode === playground) playground.replaceChild(oMainFrame, oldFrame);
  else playground.replaceChildren(oMainFrame);
}

async function loadMinesweeperLeaderboard() {
  const list = document.getElementById("minesweeperLeaderboardList");
  if (!list) return;
  list.textContent = "LOADING...";
  try {
    const response = await fetch(
      MINESWEEPER_LEADERBOARD_URL +
      "?select=player_name,time_seconds&order=time_seconds.asc,created_at.asc&limit=10",
      { headers: { apikey: MINESWEEPER_SUPABASE_KEY } }
    );
    if (!response.ok) throw new Error(await response.text());
    const scores = await response.json();
    list.replaceChildren();
    if (!scores.length) {
      list.textContent = "NO TIMES YET — BE THE FIRST!";
      return;
    }
    scores.forEach((entry, index) => {
      const item = document.createElement("li");
      item.textContent = (index + 1) + ". " + entry.player_name + " — " + entry.time_seconds + "s";
      list.appendChild(item);
    });
  } catch (error) {
    list.textContent = "LEADERBOARD UNAVAILABLE";
    console.error("Minesweeper leaderboard:", error);
  }
}

async function submitMinesweeperScore() {
  const nameInput = document.getElementById("minesweeperPlayerName");
  const status = document.getElementById("minesweeperSubmitStatus");
  const button = document.getElementById("minesweeperSubmitScore");
  const name = nameInput.value.trim();
  if (!name || name.length > 16) {
    status.textContent = "ENTER A NAME (1–16 CHARACTERS)";
    return;
  }
  if (pendingScore === null) return;

  button.disabled = true;
  status.textContent = "SUBMITTING...";
  try {
    const response = await fetch(MINESWEEPER_LEADERBOARD_URL, {
      method: "POST",
      headers: {
        apikey: MINESWEEPER_SUPABASE_KEY,
        Authorization: "Bearer " + MINESWEEPER_SUPABASE_KEY,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify({ player_name: name, time_seconds: pendingScore })
    });
    if (!response.ok) throw new Error(await response.text());
    status.textContent = "TIME SAVED!";
    pendingScore = null;
    await loadMinesweeperLeaderboard();
  } catch (error) {
    status.textContent = "SUBMISSION FAILED — TRY AGAIN";
    console.error("Minesweeper score submission:", error);
  } finally {
    button.disabled = false;
  }
}

async function loadMoreMinesweeperLeaderboard() {
  const list = document.getElementById("moreLeaderboardList");
  if (!list) return;
  list.textContent = "LOADING...";
  try {
    const response = await fetch(
      MINESWEEPER_MORE_LEADERBOARD_URL +
      "?select=player_name,time_seconds&order=time_seconds.asc,created_at.asc&limit=10",
      { headers: { apikey: MINESWEEPER_SUPABASE_KEY } }
    );
    if (!response.ok) throw new Error(await response.text());
    const scores = await response.json();
    list.replaceChildren();
    if (!scores.length) {
      list.textContent = "NO TIMES YET — BE THE FIRST!";
      return;
    }
    scores.forEach((entry, index) => {
      const item = document.createElement("li");
      item.textContent = (index + 1) + ". " + entry.player_name + " — " + entry.time_seconds + "s";
      list.appendChild(item);
    });
  } catch (error) {
    list.textContent = "LEADERBOARD UNAVAILABLE — CHECK SUPABASE SETUP";
    console.error("I WANT MORE leaderboard:", error);
  }
}

async function submitMoreMinesweeperScore() {
  const nameInput = document.getElementById("morePlayerName");
  const status = document.getElementById("moreSubmitStatus");
  const button = document.getElementById("moreSubmitScore");
  const name = nameInput.value.trim();
  if (!name || name.length > 16) {
    status.textContent = "ENTER A NAME (1–16 CHARACTERS)";
    return;
  }
  if (pendingMoreScore === null) return;

  button.disabled = true;
  status.textContent = "SUBMITTING...";
  try {
    const response = await fetch(MINESWEEPER_MORE_LEADERBOARD_URL, {
      method: "POST",
      headers: {
        apikey: MINESWEEPER_SUPABASE_KEY,
        Authorization: "Bearer " + MINESWEEPER_SUPABASE_KEY,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify({ player_name: name, time_seconds: pendingMoreScore })
    });
    if (!response.ok) throw new Error(await response.text());
    status.textContent = "TIME SAVED!";
    pendingMoreScore = null;
    await loadMoreMinesweeperLeaderboard();
  } catch (error) {
    status.textContent = "SUBMISSION FAILED — TRY AGAIN";
    console.error("I WANT MORE score submission:", error);
  } finally {
    button.disabled = false;
  }
}

function enterMoreMinesweeper() {
  currentMode = "more";
  document.body.classList.add("more-mode");
  document.getElementById("minesweeperLeaderboard").hidden = true;
  document.getElementById("moreLeaderboard").style.display = "block";
  document.getElementById("enterMoreMinesweeper").hidden = true;
  document.getElementById("exitMoreMinesweeper").style.display = "inline-block";
  document.getElementById("minesweeperSubmit").hidden = true;
  document.getElementById("moreSubmit").hidden = true;
  window.parent.postMessage("MINESWEEPER_EXPAND", window.location.origin);

  // Wait for the desktop window to expand before measuring its new viewport.
  window.setTimeout(() => {
    mineCellSize = 18;
    const availableWidth = Math.max(240, window.innerWidth - 24);
    const availableHeight = Math.max(300, window.innerHeight - 150);
    col_count = Math.max(8, Math.floor(availableWidth / (mineCellSize + 6)));
    row_count = Math.max(8, Math.floor(availableHeight / (mineCellSize + 6)));
    mine_count = Math.max(10, Math.floor(row_count * col_count * 0.16));
    rest_mine = mine_count;
    RefreshMainFrame();
    loadMoreMinesweeperLeaderboard();
  }, 100);
}

function exitMoreMinesweeper() {
  currentMode = "normal";
  document.body.classList.remove("more-mode");
  document.getElementById("minesweeperLeaderboard").hidden = false;
  document.getElementById("moreLeaderboard").style.display = "none";
  document.getElementById("enterMoreMinesweeper").hidden = false;
  document.getElementById("exitMoreMinesweeper").style.display = "none";
  window.parent.postMessage("MINESWEEPER_RESTORE", window.location.origin);
  mineCellSize = 18;
  row_count = 8;
  col_count = 8;
  mine_count = 10;
  rest_mine = mine_count;
  RefreshMainFrame();
}

function startMinesweeper(row, col, mineNum) {
  row_count = row;
  col_count = col;
  mine_count = mineNum;
  rest_mine = mineNum;
  document.addEventListener("contextmenu", event => {
    if (event.target.closest("#playground")) event.preventDefault();
  });
  RefreshMainFrame();
  loadMinesweeperLeaderboard();
}

document.addEventListener("DOMContentLoaded", () => {
  window.addEventListener("message", event => {
    if (event.origin === window.location.origin &&
        event.source === window.parent &&
        event.data === "MINESWEEPER_RESTORE" &&
        currentMode === "more") {
      exitMoreMinesweeper();
    }
  });
  const submitButton = document.getElementById("minesweeperSubmitScore");
  if (submitButton) submitButton.addEventListener("click", submitMinesweeperScore);
  const moreSubmitButton = document.getElementById("moreSubmitScore");
  if (moreSubmitButton) moreSubmitButton.addEventListener("click", submitMoreMinesweeperScore);
  document.getElementById("enterMoreMinesweeper")?.addEventListener("click", enterMoreMinesweeper);
  document.getElementById("exitMoreMinesweeper")?.addEventListener("click", exitMoreMinesweeper);
  const moreNameInput = document.getElementById("morePlayerName");
  if (moreNameInput) moreNameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") submitMoreMinesweeperScore();
  });
  const nameInput = document.getElementById("minesweeperPlayerName");
  if (nameInput) nameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") submitMinesweeperScore();
  });
});
