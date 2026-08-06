"use strict";

const tasks = [
  { instruction: "Build the sentence.", sentence: "I study English every day.", words: ["I", "study", "English", "every", "day"] },
  { instruction: "Build the sentence.", sentence: "The dragon is sleeping.", words: ["The", "dragon", "is", "sleeping"] },
  { instruction: "Build the sentence.", sentence: "Stacy has a magic wand.", words: ["Stacy", "has", "a", "magic", "wand"] },
  { instruction: "Build the sentence.", sentence: "We make potions in class.", words: ["We", "make", "potions", "in", "class"] },
  { instruction: "Build the sentence.", sentence: "The blue crystal is glowing.", words: ["The", "blue", "crystal", "is", "glowing"] },
  { instruction: "Build the sentence.", sentence: "The wizard does not like spiders.", words: ["The", "wizard", "does", "not", "like", "spiders"] },
  { instruction: "Build the sentence.", sentence: "Stacy cannot open the door.", words: ["Stacy", "cannot", "open", "the", "door"] },
  { instruction: "Build the question.", sentence: "Where is the golden key?", words: ["Where", "is", "the", "golden", "key"] },
  { instruction: "Build the question.", sentence: "Do you know this spell?", words: ["Do", "you", "know", "this", "spell"] },
  { instruction: "Build the sentence.", sentence: "The creatures are not dangerous.", words: ["The", "creatures", "are", "not", "dangerous"] },
  { instruction: "Build the sentence.", sentence: "Stacy is making a powerful potion.", words: ["Stacy", "is", "making", "a", "powerful", "potion"] },
  { instruction: "Build the sentence.", sentence: "The little owl can speak English.", words: ["The", "little", "owl", "can", "speak", "English"] },
  { instruction: "Build the sentence.", sentence: "We found the crystal under the table.", words: ["We", "found", "the", "crystal", "under", "the", "table"] },
  { instruction: "Build the question.", sentence: "Why is the magical book glowing?", words: ["Why", "is", "the", "magical", "book", "glowing"] },
  { instruction: "Build the sentence.", sentence: "The ancient spell protects our school.", words: ["The", "ancient", "spell", "protects", "our", "school"] }
];

const BEST_SCORE_KEY = "magicEnglishSpellDuelBestScore";
const MAX_SHIELD = 3;
const state = {
  taskIndex: 0,
  completed: 0,
  score: 0,
  streak: 0,
  combo: 1,
  bestCombo: 1,
  shields: MAX_SHIELD,
  selected: [],
  shuffled: [],
  locked: true
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  progress: $("#progress"), score: $("#score"), combo: $("#combo"), shields: $("#shieldCrystals"),
  start: $("#startScreen"), game: $("#gamePanel"), defeat: $("#defeatScreen"), victory: $("#victoryScreen"),
  task: $("#taskText"), bank: $("#wordBank"), answer: $("#answerLine"), feedback: $("#feedback"),
  power: $("#powerCallout"), check: $("#checkButton"), undo: $("#undoButton"), clear: $("#clearButton"),
  battle: $("#battleScene"), shade: $("#shadeWrap"), health: $("#shadeHealth"), book: $("#spellbook"),
  help: $("#helpModal"), live: $("#liveMessage"), sound: $("#soundButton")
};
elements.lockedPanel = $("#lockedPanel");

let soundEnabled = true;
let audioContext = null;
const pendingTimers = new Set();

function later(callback, delay) {
  const timer = window.setTimeout(() => {
    pendingTimers.delete(timer);
    callback();
  }, delay);
  pendingTimers.add(timer);
  return timer;
}

function clearPendingTimers() {
  pendingTimers.forEach((timer) => window.clearTimeout(timer));
  pendingTimers.clear();
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function wordItems(words) {
  return words.map((word, index) => ({ id: `${state.taskIndex}-${index}`, word }));
}

function normalizeSentence(text) {
  return text.toLowerCase().replace(/[.!?]/g, "").replace(/\s+/g, " ").trim();
}

function announce(message) {
  elements.live.textContent = "";
  window.requestAnimationFrame(() => { elements.live.textContent = message; });
}

function renderHealth() {
  const remaining = tasks.length - state.completed;
  elements.health.innerHTML = "";
  for (let index = 0; index < tasks.length; index += 1) {
    const segment = document.createElement("span");
    segment.className = index < remaining ? "health-segment" : "health-segment is-empty";
    elements.health.append(segment);
  }
  elements.health.setAttribute("aria-label", `Grammar Shade has ${remaining} of ${tasks.length} health`);
  const ratio = remaining / tasks.length;
  elements.shade.style.setProperty("--shade-scale", String(0.7 + ratio * 0.3));
  elements.shade.style.setProperty("--shade-opacity", String(0.28 + ratio * 0.72));
  elements.shade.style.setProperty("--shade-glow", `${8 + ratio * 24}px`);
}

function renderShields() {
  elements.shields.innerHTML = "";
  for (let index = 0; index < MAX_SHIELD; index += 1) {
    const crystal = document.createElement("span");
    crystal.className = index < state.shields ? "shield-crystal" : "shield-crystal is-broken";
    crystal.setAttribute("aria-hidden", "true");
    elements.shields.append(crystal);
  }
  elements.shields.setAttribute("aria-label", `${state.shields} shield crystals remaining`);
}

function updateStatus() {
  elements.progress.textContent = `${Math.min(state.taskIndex + 1, tasks.length)} of ${tasks.length}`;
  elements.score.textContent = state.score;
  elements.combo.textContent = `x${state.combo}`;
  elements.combo.classList.toggle("combo-max", state.combo === 3);
  renderShields();
  renderHealth();
}

function renderAnswer() {
  elements.answer.innerHTML = "";
  if (!state.selected.length) {
    const placeholder = document.createElement("span");
    placeholder.className = "answer-placeholder";
    placeholder.textContent = "Choose the words in order…";
    elements.answer.append(placeholder);
  } else {
    state.selected.forEach((item) => {
      const word = document.createElement("span");
      word.className = "answer-word";
      word.textContent = item.word;
      elements.answer.append(word);
    });
  }
  updateControls();
}

function renderWords() {
  elements.bank.innerHTML = "";
  state.shuffled.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "word-card";
    button.textContent = item.word;
    button.dataset.wordId = item.id;
    button.hidden = state.selected.some((selected) => selected.id === item.id);
    button.disabled = state.locked;
    button.addEventListener("click", () => selectWord(item));
    elements.bank.append(button);
  });
  renderAnswer();
}

function updateControls() {
  const hasWords = state.selected.length > 0;
  elements.check.disabled = state.locked || !hasWords;
  elements.undo.disabled = state.locked || !hasWords;
  elements.clear.disabled = state.locked || !hasWords;
  elements.bank.querySelectorAll("button").forEach((button) => { button.disabled = state.locked; });
}

function setLocked(locked) {
  state.locked = locked;
  updateControls();
}

function prepareTask() {
  const task = tasks[state.taskIndex];
  state.selected = [];
  state.shuffled = shuffle(wordItems(task.words));
  elements.task.textContent = task.instruction;
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  elements.power.textContent = "";
  elements.power.className = "power-callout";
  elements.answer.className = "answer-line";
  elements.battle.className = "battle-scene";
  setLocked(false);
  renderWords();
  updateStatus();
}

function selectWord(item) {
  if (state.locked || state.selected.some((selected) => selected.id === item.id)) return;
  state.selected.push(item);
  elements.answer.className = "answer-line";
  elements.feedback.textContent = "";
  renderWords();
}

function undoWord() {
  if (state.locked || !state.selected.length) return;
  state.selected.pop();
  renderWords();
}

function clearWords() {
  if (state.locked) return;
  state.selected = [];
  renderWords();
}

function spellPoints(streak) {
  if (streak === 1) return 100;
  if (streak === 2) return 150;
  return 200;
}

function checkSpell() {
  if (state.locked || !state.selected.length) return;
  setLocked(true);
  const answer = state.selected.map((item) => item.word).join(" ");
  const correct = normalizeSentence(answer) === normalizeSentence(tasks[state.taskIndex].sentence);
  if (correct) handleCorrectSpell();
  else handleBrokenSpell();
}

async function handleCorrectSpell() {
  state.streak += 1;
  state.combo = Math.min(3, state.streak);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const isPowerSpell = state.streak === 3;
  state.score += spellPoints(state.streak);
  if (isPowerSpell) {
    state.score += 200;
    if (state.shields < MAX_SHIELD) state.shields += 1;
  }
  state.completed += 1;
  updateStatus();

  elements.feedback.textContent = "Spell Cast!";
  elements.feedback.className = "feedback correct-message";
  elements.answer.classList.add("is-correct");
  elements.battle.classList.add("player-cast", "shade-hit");
  if (isPowerSpell) {
    elements.battle.classList.add("power-spell");
    elements.power.textContent = "POWER SPELL! +200";
    elements.power.className = "power-callout is-active";
  }

  playSound(isPowerSpell ? "power" : "correct");
  announce(isPowerSpell
    ? `Power Spell activated. Spell Cast! Combo x3. ${state.shields} shield crystals remaining.`
    : `Spell Cast! Combo x${state.combo}.`);

  await Promise.all([speakSentence(tasks[state.taskIndex].sentence), wait(1250)]);
  if (state.completed === tasks.length) {
    showVictory();
    return;
  }
  state.taskIndex += 1;
  prepareTask();
}

async function handleBrokenSpell() {
  state.shields = Math.max(0, state.shields - 1);
  state.streak = 0;
  state.combo = 1;
  updateStatus();
  elements.feedback.textContent = "The spell is broken! Try a different word order.";
  elements.feedback.className = "feedback wrong-message";
  elements.answer.classList.add("is-wrong");
  elements.battle.classList.add("shade-attack", "book-hit");
  window.magicSchoolMusic?.duck();
  playSound("wrong");
  announce(`The spell is broken. One shield crystal lost. ${state.shields} shield crystals remaining. Combo reset to x1.`);

  await wait(950);
  window.magicSchoolMusic?.restore();
  if (state.shields === 0) {
    showDefeat();
    return;
  }
  prepareTask();
}

function wait(milliseconds) {
  return new Promise((resolve) => later(resolve, milliseconds));
}

function speakSentence(sentence) {
  if (!soundEnabled || !("speechSynthesis" in window)) return Promise.resolve();
  window.speechSynthesis.cancel();
  window.magicSchoolMusic?.duck();
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(sentence);
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) || null;
    utterance.lang = "en-US";
    utterance.rate = 0.88;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.magicSchoolMusic?.restore();
      resolve();
    };
    utterance.addEventListener("end", finish, { once: true });
    utterance.addEventListener("error", finish, { once: true });
    window.speechSynthesis.speak(utterance);
    later(finish, 3200);
  });
}

function readBestScore() {
  try { return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0; }
  catch (_) { return 0; }
}

function saveBestScore(score) {
  try { window.localStorage.setItem(BEST_SCORE_KEY, String(score)); }
  catch (_) { /* Best score is optional when storage is blocked. */ }
}

function showDefeat() {
  setLocked(true);
  window.speechSynthesis?.cancel();
  elements.battle.classList.add("book-cursed");
  $("#defeatSpells").textContent = `${state.completed} / ${tasks.length}`;
  $("#defeatScore").textContent = state.score;
  $("#defeatCombo").textContent = `x${state.bestCombo}`;
  later(() => {
    elements.game.hidden = true;
    elements.defeat.hidden = false;
    $("#tryAgainButton").focus();
    announce("The spellbook is cursed. The Grammar Shade broke the book shield. Duel lost.");
  }, 450);
}

function showVictory() {
  setLocked(true);
  const best = Math.max(readBestScore(), state.score);
  saveBestScore(best);
  window.magicEnglishProgress?.markRelic("rune-of-grammar");
  elements.battle.classList.add("final-cast");
  playSound("victory");
  announce("Grammar Shade defeated. Rune of Grammar earned.");
  later(() => {
    elements.game.hidden = true;
    elements.victory.hidden = false;
    $("#finalScore").textContent = state.score;
    $("#finalCombo").textContent = `x${state.bestCombo}`;
    $("#finalShield").textContent = state.shields;
    $("#bestScore").textContent = best;
    $("#nextRoomButton").focus();
  }, 1100);
}

function resetGame(startImmediately = true) {
  clearPendingTimers();
  window.speechSynthesis?.cancel();
  window.magicSchoolMusic?.restore();
  Object.assign(state, {
    taskIndex: 0, completed: 0, score: 0, streak: 0, combo: 1,
    bestCombo: 1, shields: MAX_SHIELD, selected: [], shuffled: [], locked: true
  });
  elements.start.hidden = startImmediately;
  elements.game.hidden = !startImmediately;
  elements.defeat.hidden = true;
  elements.victory.hidden = true;
  updateStatus();
  if (startImmediately) prepareTask();
}

function getAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playTone(frequency, start, duration, context, type = "sine", volume = 0.13) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playSound(type) {
  if (!soundEnabled) return;
  const context = getAudioContext();
  if (!context) return;
  const now = context.currentTime;
  if (type === "wrong") {
    playTone(190, now, 0.32, context, "triangle", 0.1);
    playTone(125, now + 0.12, 0.34, context, "triangle", 0.08);
  } else if (type === "power" || type === "victory") {
    [523, 659, 784, 1047].forEach((frequency, index) => playTone(frequency, now + index * 0.1, 0.42, context, "sine", 0.11));
  } else {
    playTone(660, now, 0.28, context);
    playTone(880, now + 0.1, 0.3, context);
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  elements.sound.setAttribute("aria-pressed", String(!soundEnabled));
  elements.sound.innerHTML = soundEnabled
    ? '<span aria-hidden="true">🔊</span> Sound On'
    : '<span aria-hidden="true">🔇</span> Sound Off';
  if (!soundEnabled) {
    window.speechSynthesis?.cancel();
    window.magicSchoolMusic?.restore();
  }
  else playSound("correct");
}

function openHelp() { elements.help.hidden = false; $("#closeHelpButton").focus(); }
function closeHelp() { elements.help.hidden = true; $("#helpButton").focus(); }

$("#startButton").addEventListener("click", () => resetGame(true));
elements.check.addEventListener("click", checkSpell);
elements.undo.addEventListener("click", undoWord);
elements.clear.addEventListener("click", clearWords);
$("#helpButton").addEventListener("click", openHelp);
$("#closeHelpButton").addEventListener("click", closeHelp);
elements.sound.addEventListener("click", toggleSound);
$("#tryAgainButton").addEventListener("click", () => resetGame(true));
$("#playAgainButton").addEventListener("click", () => resetGame(true));
elements.help.addEventListener("click", (event) => { if (event.target === elements.help) closeHelp(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !elements.help.hidden) closeHelp(); });
window.addEventListener("beforeunload", () => {
  window.speechSynthesis?.cancel();
  window.magicSchoolMusic?.restore();
});

if (!window.magicEnglishProgress?.hasRelic("crystal-of-vocabulary")) {
  elements.start.hidden = true;
  elements.game.hidden = true;
  document.querySelector(".status-panel").hidden = true;
  elements.lockedPanel.hidden = false;
} else {
  resetGame(false);
}
