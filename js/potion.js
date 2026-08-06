"use strict";

const tasks = [
  "Choose something yellow and sour.",
  "Choose something red and sweet.",
  "Choose something that grows in the forest and has a cap.",
  "Choose the orange vegetable.",
  "Choose the green part of a plant.",
  "Choose the small blue fruit.",
  "Choose something sweet that is made by bees.",
  "Choose something light that comes from a bird.",
  "Choose something large and orange that grows on the ground.",
  "Choose the hard, shiny magical ingredient.",
  "Choose a fruit that begins with A and grows on a tree.",
  "Choose something colorful that smells nice and grows in a garden.",
  "Choose the small green animal that can jump.",
  "Choose the silver magical stone connected with the moon.",
  "Choose the sparkling magical powder that comes from stars."
];

const BEST_SCORE_KEY = "magicEnglishPotionBestScore";
const ROUND_SECONDS = 20;
const state = { task: 0, score: 0, lives: 3, time: ROUND_SECONDS, selected: [], locked: true };
let timerId = null;
let transitionId = null;
let soundEnabled = true;
let audioContext = null;

const $ = (selector) => document.querySelector(selector);
const elements = {
  progress: $("#progress"), score: $("#score"), hearts: $("#hearts"), timer: $("#timer"),
  time: $("#timeValue"), progressBar: $("#progressBar"), start: $("#startPanel"), game: $("#gamePanel"),
  wordBank: $("#wordBank"), selected: $("#selectedWords"), check: $("#checkButton"), undo: $("#undoButton"),
  clear: $("#clearButton"), stage: $("#cauldronStage"), feedback: $("#feedback"), timeout: $("#timeoutScreen"),
  correctSpell: $("#correctSpell"), gameOver: $("#gameOverScreen"), final: $("#finalScreen"), live: $("#liveMessage")
};

function wordsFor(sentence) { return sentence.match(/[A-Za-z]+(?:'[A-Za-z]+)?|[.,!?]/g) || []; }
function normalize(words) { return words.join(" ").replace(/\s+([.,!?])/g, "$1"); }
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function updateStatus() {
  elements.progress.textContent = `${state.task + 1} of ${tasks.length}`;
  elements.score.textContent = state.score;
  elements.hearts.textContent = `${"♥ ".repeat(state.lives)}${"♡ ".repeat(3 - state.lives)}`.trim();
  elements.hearts.setAttribute("aria-label", `${state.lives} lives remaining`);
  elements.time.textContent = state.time;
  elements.timer.setAttribute("aria-label", `${state.time} seconds remaining`);
  elements.timer.className = `timer ${state.time <= 5 ? "timer--danger" : state.time <= 10 ? "timer--warning" : "timer--safe"}`;
  elements.stage.classList.toggle("danger", state.time <= 5);
  elements.progressBar.style.width = `${(state.task / tasks.length) * 100}%`;
}

function announce(message) { elements.live.textContent = ""; requestAnimationFrame(() => { elements.live.textContent = message; }); }
function stopTimer() { window.clearInterval(timerId); timerId = null; }
function setLocked(locked) {
  state.locked = locked;
  elements.check.disabled = locked;
  elements.undo.disabled = locked;
  elements.clear.disabled = locked;
  elements.wordBank.querySelectorAll("button").forEach((button) => { button.disabled = locked; });
}

function renderSelected() {
  elements.selected.innerHTML = "";
  state.selected.forEach((item) => {
    const chip = document.createElement("span");
    chip.className = "selected-word";
    chip.textContent = item.word;
    elements.selected.append(chip);
  });
}

function addWord(event) {
  if (state.locked) return;
  const button = event.currentTarget;
  button.hidden = true;
  state.selected.push({ id: button.dataset.id, word: button.dataset.word });
  renderSelected();
}

function renderTask() {
  stopTimer();
  state.time = ROUND_SECONDS;
  state.selected = [];
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  elements.stage.className = "cauldron-stage";
  elements.wordBank.innerHTML = "";
  shuffle(wordsFor(tasks[state.task]).map((word, id) => ({ word, id: String(id) }))).forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "word-ingredient";
    button.dataset.id = item.id;
    button.dataset.word = item.word;
    button.textContent = item.word;
    button.addEventListener("click", addWord);
    elements.wordBank.append(button);
  });
  renderSelected();
  updateStatus();
  setLocked(false);
  timerId = window.setInterval(tick, 1000);
}

function tick() {
  state.time = Math.max(0, state.time - 1);
  updateStatus();
  if (state.time <= 5 && state.time > 0) announce(`${state.time} seconds remaining`);
  if (state.time === 0) handleTimeout();
}

function undo() {
  if (state.locked || !state.selected.length) return;
  const item = state.selected.pop();
  const button = elements.wordBank.querySelector(`[data-id="${item.id}"]`);
  if (button) button.hidden = false;
  renderSelected();
}

function clearSpell() {
  if (state.locked) return;
  state.selected = [];
  elements.wordBank.querySelectorAll("button").forEach((button) => { button.hidden = false; });
  renderSelected();
}

function checkPotion() {
  if (state.locked) return;
  const answer = normalize(state.selected.map((item) => item.word));
  if (answer === tasks[state.task]) {
    stopTimer();
    setLocked(true);
    state.score += 100 + state.time * 10;
    elements.feedback.textContent = "Perfect Potion!";
    elements.feedback.className = "feedback success";
    elements.stage.classList.add("success");
    updateStatus();
    announce("Perfect Potion!");
    playSound("correct");
    speak(tasks[state.task]);
    transitionId = window.setTimeout(advance, 1250);
  } else {
    state.time = Math.max(0, state.time - 3);
    elements.feedback.textContent = "The potion is unstable! −3 seconds";
    elements.feedback.className = "feedback error";
    elements.stage.classList.remove("wrong");
    void elements.stage.offsetWidth;
    elements.stage.classList.add("wrong");
    playSound("wrong");
    updateStatus();
    if (state.time === 0) handleTimeout();
  }
}

function advance() {
  if (state.task === tasks.length - 1) return showVictory();
  state.task += 1;
  renderTask();
}

function handleTimeout() {
  if (state.locked) return;
  stopTimer();
  setLocked(true);
  state.lives -= 1;
  updateStatus();
  elements.stage.classList.add("exploded");
  announce(`Time is over. One life lost. ${state.lives} lives remaining.`);
  playSound("boom");
  elements.correctSpell.textContent = tasks[state.task];
  transitionId = window.setTimeout(() => {
    elements.game.hidden = true;
    if (state.lives === 0) elements.gameOver.hidden = false;
    else elements.timeout.hidden = false;
  }, 1000);
}

function nextAfterTimeout() {
  elements.timeout.hidden = true;
  elements.game.hidden = false;
  renderTask();
}

function readBest() { try { return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0; } catch (_) { return 0; } }
function saveBest(value) { try { localStorage.setItem(BEST_SCORE_KEY, String(value)); } catch (_) { /* optional */ } }
function showVictory() {
  stopTimer();
  const best = Math.max(readBest(), state.score);
  saveBest(best);
  window.magicEnglishProgress?.markRelic("crystal-of-vocabulary");
  elements.progressBar.style.width = "100%";
  elements.game.hidden = true;
  elements.final.hidden = false;
  $("#finalScore").textContent = state.score;
  $("#finalLives").textContent = state.lives;
  $("#bestScore").textContent = best;
}

function resetGame(startImmediately = true) {
  stopTimer(); window.clearTimeout(transitionId); window.speechSynthesis?.cancel();
  Object.assign(state, { task: 0, score: 0, lives: 3, time: ROUND_SECONDS, selected: [], locked: true });
  [elements.timeout, elements.gameOver, elements.final, elements.start].forEach((panel) => { panel.hidden = true; });
  elements.game.hidden = !startImmediately;
  elements.start.hidden = startImmediately;
  updateStatus();
  if (startImmediately) renderTask();
}

function speak(text) {
  if (!soundEnabled || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US"; utterance.rate = 0.88;
  window.speechSynthesis.speak(utterance);
}

function getAudioContext() {
  if (!audioContext) { const AudioCtor = window.AudioContext || window.webkitAudioContext; if (!AudioCtor) return null; audioContext = new AudioCtor(); }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}
function playSound(type) {
  if (!soundEnabled) return;
  const context = getAudioContext(); if (!context) return;
  const oscillator = context.createOscillator(); const gain = context.createGain(); const now = context.currentTime;
  oscillator.type = type === "correct" ? "sine" : "triangle";
  oscillator.frequency.setValueAtTime(type === "correct" ? 620 : type === "boom" ? 95 : 170, now);
  oscillator.frequency.exponentialRampToValueAtTime(type === "correct" ? 940 : 70, now + 0.28);
  gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  oscillator.connect(gain); gain.connect(context.destination); oscillator.start(now); oscillator.stop(now + 0.36);
}

$("#startButton").addEventListener("click", () => { elements.start.hidden = true; elements.game.hidden = false; renderTask(); });
elements.check.addEventListener("click", checkPotion);
elements.undo.addEventListener("click", undo);
elements.clear.addEventListener("click", clearSpell);
$("#nextButton").addEventListener("click", nextAfterTimeout);
$("#tryAgainButton").addEventListener("click", () => resetGame(true));
$("#playAgainButton").addEventListener("click", () => resetGame(true));
$("#collectButton").addEventListener("click", (event) => { window.magicEnglishProgress?.markRelic("crystal-of-vocabulary"); event.currentTarget.textContent = "CRYSTAL COLLECTED!"; event.currentTarget.disabled = true; announce("Crystal of Vocabulary collected."); });
$("#soundButton").addEventListener("click", (event) => { soundEnabled = !soundEnabled; event.currentTarget.textContent = soundEnabled ? "🔊 Sound On" : "🔇 Sound Off"; event.currentTarget.setAttribute("aria-pressed", String(!soundEnabled)); if (!soundEnabled) window.speechSynthesis?.cancel(); });
$("#helpButton").addEventListener("click", () => { stopTimer(); $("#helpModal").hidden = false; $("#closeHelpButton").focus(); });
$("#closeHelpButton").addEventListener("click", () => { $("#helpModal").hidden = true; $("#helpButton").focus(); if (!state.locked && !elements.game.hidden) timerId = window.setInterval(tick, 1000); });
$("#helpModal").addEventListener("click", (event) => { if (event.target === $("#helpModal")) $("#closeHelpButton").click(); });

updateStatus();
