"use strict";

const tasks = [
  { instruction: "Choose something yellow and sour.", options: ["apple", "lemon", "mushroom"], answer: "lemon" },
  { instruction: "Choose something red and sweet.", options: ["strawberry", "leaf", "feather"], answer: "strawberry" },
  { instruction: "Choose something that grows in the forest and has a cap.", options: ["lemon", "mushroom", "crystal"], answer: "mushroom" },
  { instruction: "Choose the orange vegetable.", options: ["carrot", "blueberry", "honey"], answer: "carrot" },
  { instruction: "Choose the green part of a plant.", options: ["leaf", "pumpkin", "feather"], answer: "leaf" },
  { instruction: "Choose the small blue fruit.", options: ["blueberry", "apple", "mushroom"], answer: "blueberry" },
  { instruction: "Choose something sweet that is made by bees.", options: ["honey", "lemon", "crystal"], answer: "honey" },
  { instruction: "Choose something light that comes from a bird.", options: ["feather", "leaf", "carrot"], answer: "feather" },
  { instruction: "Choose something large and orange that grows on the ground.", options: ["pumpkin", "strawberry", "apple"], answer: "pumpkin" },
  { instruction: "Choose the hard, shiny magical ingredient.", options: ["crystal", "honey", "flower"], answer: "crystal" },
  { instruction: "Choose a fruit that begins with A and grows on a tree.", options: ["apple", "blueberry", "carrot"], answer: "apple" },
  { instruction: "Choose something colorful that smells nice and grows in a garden.", options: ["flower", "mushroom", "leaf"], answer: "flower" },
  { instruction: "Choose the small green animal that can jump.", options: ["frog", "leaf", "mushroom"], answer: "frog" },
  { instruction: "Choose the silver magical stone connected with the moon.", options: ["moonstone", "crystal", "stardust"], answer: "moonstone" },
  { instruction: "Choose the sparkling magical powder that comes from stars.", options: ["stardust", "honey", "feather"], answer: "stardust" }
];

const ingredientImages = {
  apple: "images/ingredients/apple.png",
  lemon: "images/ingredients/lemon.png",
  strawberry: "images/ingredients/strawberry.png",
  mushroom: "images/ingredients/mushroom.png",
  carrot: "images/ingredients/carrot.png",
  leaf: "images/ingredients/leaf.png",
  blueberry: "images/ingredients/blueberry.png",
  honey: "images/ingredients/honey.png",
  feather: "images/ingredients/feather.png",
  pumpkin: "images/ingredients/pumpkin.png",
  crystal: "images/ingredients/crystal.png",
  flower: "images/ingredients/flower.png",
  frog: "images/ingredients/frog.png",
  moonstone: "images/ingredients/moonstone.png",
  stardust: "images/ingredients/stardust.png"
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  score: $("#score"), progress: $("#progress"), hearts: $("#hearts"), lives: $("#livesValue"),
  timer: $("#roundTimer"), time: $("#timeValue"), task: $("#taskText"), ingredients: $("#ingredients"),
  feedback: $("#feedback"), game: $("#gamePanel"), cauldron: $("#cauldronArea"),
  start: $("#startScreen"), startButton: $("#startButton"),
  victory: $("#finalScreen"), defeat: $("#defeatScreen"), help: $("#helpModal"), timeUp: $("#timeUpModal"),
  helpButton: $("#helpButton"), closeHelp: $("#closeHelpButton"), sound: $("#soundButton"),
  playAgain: $("#playAgainButton"), tryAgain: $("#tryAgainButton"),
  continueBrewing: $("#continueBrewingButton"), viewResults: $("#viewResultsButton"),
  collectCrystal: $("#collectCrystalButton")
};

const GAME_TIME = 30;
const CORRECT_POINTS = 100;
const MAX_LIVES = 3;
const BEST_SCORE_KEY = "magicEnglishPotionBestScore";

let currentTaskIndex = 0;
let score = 0;
let lives = MAX_LIVES;
let secondsRemaining = GAME_TIME;
let phase = "ready";
let selectedIngredient = null;
let countdownTimer = null;
let transitionTimer = null;
let choiceUnlockTimer = null;
let choiceLocked = false;
let resumeAfterHelp = false;
let soundEnabled = true;
let audioContext = null;

function stopCountdown() {
  if (countdownTimer !== null) window.clearInterval(countdownTimer);
  countdownTimer = null;
}

function clearTransitionTimer() {
  if (transitionTimer !== null) window.clearTimeout(transitionTimer);
  transitionTimer = null;
}

function clearChoiceUnlockTimer() {
  if (choiceUnlockTimer !== null) window.clearTimeout(choiceUnlockTimer);
  choiceUnlockTimer = null;
}

function updateCountdown() {
  elements.time.textContent = secondsRemaining;
  elements.timer.setAttribute("aria-label", `${secondsRemaining} seconds remaining on the total run timer`);
  elements.timer.classList.toggle("timer-warning", secondsRemaining <= 15 && secondsRemaining > 5);
  elements.timer.classList.toggle("timer-danger", secondsRemaining <= 5 && secondsRemaining > 0);
  elements.timer.classList.toggle("timer-empty", secondsRemaining === 0);
}

function startCountdown(reset = false) {
  stopCountdown();
  if (reset) secondsRemaining = GAME_TIME;
  updateCountdown();
  if (phase !== "playing") return;

  countdownTimer = window.setInterval(() => {
    if (phase !== "playing" && phase !== "transition") return;
    secondsRemaining = Math.max(0, secondsRemaining - 1);
    updateCountdown();
    if (secondsRemaining === 0) handleTimeOut();
  }, 1000);
}

function handleTimeOut() {
  if (phase !== "playing" && phase !== "transition") return;
  phase = "time-up";
  stopCountdown();
  clearTransitionTimer();
  updateControls();
  lives = Math.max(0, lives - 1);
  updateLives();
  elements.feedback.innerHTML = "<strong>TIME IS UP!</strong><br>The cauldron cracked and one life was lost.";
  elements.feedback.className = "feedback wrong-message";
  setCauldronState("time-up");
  playSound("wrong");
  window.magicSchoolMusic?.restore();

  elements.continueBrewing.hidden = lives === 0;
  elements.viewResults.hidden = lives > 0;
  elements.timeUp.hidden = false;
  (lives > 0 ? elements.continueBrewing : elements.viewResults).focus();
}

function shuffleOptions(options) {
  const shuffled = [...options];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function renderTask() {
  const task = tasks[currentTaskIndex];
  elements.task.textContent = task.instruction;
  elements.progress.textContent = `Task ${currentTaskIndex + 1} of ${tasks.length}`;
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  elements.ingredients.innerHTML = "";
  selectedIngredient = null;
  choiceLocked = false;
  clearChoiceUnlockTimer();

  shuffleOptions(task.options).forEach((ingredientName) => {
    const button = document.createElement("button");
    button.className = "ingredient";
    button.type = "button";
    button.dataset.ingredient = ingredientName;
    button.innerHTML = `
      <img class="ingredient-image" src="${ingredientImages[ingredientName]}" alt="">
      <span>${ingredientName}</span>
    `;
    button.addEventListener("click", handleIngredientChoice);
    elements.ingredients.append(button);
  });
  updateControls();
}

function handleIngredientChoice(event) {
  if (phase !== "playing" || choiceLocked) return;
  selectedIngredient = event.currentTarget.dataset.ingredient;
  if (selectedIngredient === tasks[currentTaskIndex].answer) handleCorrectAnswer();
  else handleWrongAnswer();
}

function updateControls() {
  const disabled = phase !== "playing";
  elements.ingredients.querySelectorAll(".ingredient").forEach((button) => { button.disabled = disabled; });
}

function handleCorrectAnswer() {
  choiceLocked = true;
  phase = "transition";
  updateControls();
  elements.ingredients.querySelector(`[data-ingredient="${selectedIngredient}"]`)?.classList.add("correct");
  elements.feedback.innerHTML = `<strong>CORRECT INGREDIENT!</strong><br>+${CORRECT_POINTS} points`;
  elements.feedback.className = "feedback correct-message";
  score += CORRECT_POINTS;
  elements.score.textContent = score;
  setCauldronState("success");
  playSound("correct");

  clearTransitionTimer();
  transitionTimer = window.setTimeout(() => {
    transitionTimer = null;
    if (currentTaskIndex === tasks.length - 1) {
      showVictory();
      return;
    }
    currentTaskIndex += 1;
    setCauldronState("normal");
    phase = "playing";
    renderTask();
    startCountdown(false);
  }, 850);
}

function handleWrongAnswer() {
  const selectedButton = elements.ingredients.querySelector(`[data-ingredient="${selectedIngredient}"]`);
  if (!selectedButton || selectedButton.disabled) return;
  selectedButton.disabled = true;
  choiceLocked = true;
  clearChoiceUnlockTimer();
  choiceUnlockTimer = window.setTimeout(() => {
    choiceUnlockTimer = null;
    if (phase === "playing") choiceLocked = false;
  }, 250);
  lives = Math.max(0, lives - 1);
  updateLives();
  selectedButton.classList.add("wrong");
  elements.feedback.innerHTML = "<strong>WRONG INGREDIENT!</strong><br>One life was lost.";
  elements.feedback.className = "feedback wrong-message";
  setCauldronState(lives === 0 ? "broken" : "unstable");
  playSound("wrong");
  window.magicSchoolMusic?.restore();

  clearTransitionTimer();
  if (lives === 0) {
    phase = "transition";
    stopCountdown();
    updateControls();
  }
  transitionTimer = window.setTimeout(() => {
    transitionTimer = null;
    if (lives === 0) {
      showDefeat();
      return;
    }
    setCauldronState("normal");
  }, 800);
}

function clearSelection() {
  selectedIngredient = null;
  elements.ingredients.querySelectorAll(".ingredient").forEach((button) => {
    button.classList.remove("wrong", "correct");
  });
}

function setCauldronState(state) {
  elements.cauldron.classList.remove("is-success", "is-unstable", "is-cracked", "exploded");
  if (state === "success") elements.cauldron.classList.add("is-success");
  if (state === "unstable") elements.cauldron.classList.add("is-unstable");
  if (state === "time-up" || state === "broken") elements.cauldron.classList.add("is-cracked", "exploded");
}

function continueBrewing() {
  if (phase !== "time-up" || lives === 0) return;
  elements.timeUp.hidden = true;
  secondsRemaining = GAME_TIME;
  clearSelection();
  setCauldronState("normal");
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  phase = "playing";
  updateCountdown();
  updateControls();
  startCountdown(false);
}

function startGame() {
  if (phase !== "ready") return;
  elements.start.hidden = true;
  phase = "playing";
  updateControls();
  startCountdown(false);
}

function showDefeat() {
  stopCountdown();
  clearTransitionTimer();
  phase = "defeat";
  updateControls();
  setCauldronState("broken");
  elements.timeUp.hidden = true;
  $("#defeatProgress").textContent = `Task ${currentTaskIndex} of ${tasks.length}`;
  $("#defeatScore").textContent = score;
  elements.game.hidden = true;
  elements.start.hidden = true;
  elements.victory.hidden = true;
  elements.defeat.hidden = false;
  elements.tryAgain.focus();
}

function updateLives() {
  elements.hearts.textContent = `${"❤️ ".repeat(lives)}${"♡ ".repeat(MAX_LIVES - lives)}`.trim();
  elements.lives.textContent = `${lives} of ${MAX_LIVES}`;
  elements.lives.parentElement.setAttribute("aria-label", `${lives} of ${MAX_LIVES} lives remaining`);
}

function showVictory() {
  stopCountdown();
  clearTransitionTimer();
  phase = "victory";
  updateControls();
  window.magicEnglishProgress?.markRelic("crystal-of-vocabulary");
  const best = Math.max(readBestScore(), score);
  saveBestScore(best);
  $("#finalScore").textContent = score;
  $("#finalLives").textContent = `${lives} of ${MAX_LIVES}`;
  $("#bestScore").textContent = best;
  elements.progress.textContent = `Task ${tasks.length} of ${tasks.length}`;
  elements.game.hidden = true;
  elements.start.hidden = true;
  elements.defeat.hidden = true;
  elements.victory.hidden = false;
  elements.collectCrystal.focus();
}

function resetGame() {
  stopCountdown();
  clearTransitionTimer();
  clearChoiceUnlockTimer();
  currentTaskIndex = 0;
  score = 0;
  lives = MAX_LIVES;
  secondsRemaining = GAME_TIME;
  selectedIngredient = null;
  choiceLocked = false;
  phase = "ready";
  resumeAfterHelp = false;
  elements.score.textContent = score;
  updateLives();
  updateCountdown();
  setCauldronState("normal");
  elements.victory.hidden = true;
  elements.defeat.hidden = true;
  elements.timeUp.hidden = true;
  elements.start.hidden = false;
  elements.game.hidden = false;
  elements.collectCrystal.textContent = "COLLECT THE CRYSTAL";
  elements.collectCrystal.disabled = false;
  renderTask();
  elements.startButton.focus();
}

function collectCrystal() {
  window.magicEnglishProgress?.markRelic("crystal-of-vocabulary");
  elements.collectCrystal.textContent = "CRYSTAL COLLECTED!";
  elements.collectCrystal.disabled = true;
}

function readBestScore() {
  try { return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0; }
  catch (_) { return 0; }
}

function saveBestScore(value) {
  try { window.localStorage.setItem(BEST_SCORE_KEY, String(value)); }
  catch (_) { /* Best score is optional when storage is blocked. */ }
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

function playSound(type) {
  if (!soundEnabled) return;
  const context = getAudioContext();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = type === "correct" ? "sine" : "triangle";
  oscillator.frequency.setValueAtTime(type === "correct" ? 660 : 180, now);
  if (type === "correct") oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.18);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.26);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  elements.sound.setAttribute("aria-pressed", String(!soundEnabled));
  elements.sound.innerHTML = soundEnabled
    ? '<span aria-hidden="true">🔊</span> Sound On'
    : '<span aria-hidden="true">🔇</span> Sound Off';
  if (soundEnabled) playSound("correct");
}

function openHelp() {
  if (phase === "transition" || phase === "time-up") return;
  resumeAfterHelp = phase === "playing" && countdownTimer !== null;
  stopCountdown();
  elements.help.hidden = false;
  elements.closeHelp.focus();
}

function closeHelp() {
  elements.help.hidden = true;
  elements.helpButton.focus();
  if (resumeAfterHelp && phase === "playing") startCountdown(false);
  resumeAfterHelp = false;
}

elements.helpButton.addEventListener("click", openHelp);
elements.closeHelp.addEventListener("click", closeHelp);
elements.sound.addEventListener("click", toggleSound);
elements.startButton.addEventListener("click", startGame);
elements.playAgain.addEventListener("click", resetGame);
elements.tryAgain.addEventListener("click", resetGame);
elements.continueBrewing.addEventListener("click", continueBrewing);
elements.viewResults.addEventListener("click", showDefeat);
elements.collectCrystal.addEventListener("click", collectCrystal);

elements.help.addEventListener("click", (event) => { if (event.target === elements.help) closeHelp(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !elements.help.hidden) closeHelp(); });
window.addEventListener("beforeunload", () => {
  stopCountdown();
  clearTransitionTimer();
  clearChoiceUnlockTimer();
  window.magicSchoolMusic?.restore();
});

resetGame();
