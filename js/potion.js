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

const levelDetails = [
  { name: "Basic Ingredients", message: "You have learned the basic ingredients." },
  { name: "Ingredient Properties", message: "You can understand ingredient properties." },
  { name: "Advanced Magic", message: "" }
];

const scoreElement = document.querySelector("#score");
const levelElement = document.querySelector("#level");
const progressElement = document.querySelector("#progress");
const heartsElement = document.querySelector("#hearts");
const roundTimerElement = document.querySelector("#roundTimer");
const timeValueElement = document.querySelector("#timeValue");
const taskText = document.querySelector("#taskText");
const ingredientsContainer = document.querySelector("#ingredients");
const feedback = document.querySelector("#feedback");
const gamePanel = document.querySelector("#gamePanel");
const finalScreen = document.querySelector("#finalScreen");
const helpModal = document.querySelector("#helpModal");
const levelModal = document.querySelector("#levelModal");
const lostMagicModal = document.querySelector("#lostMagicModal");
const helpButton = document.querySelector("#helpButton");
const closeHelpButton = document.querySelector("#closeHelpButton");
const soundButton = document.querySelector("#soundButton");
const playAgainButton = document.querySelector("#playAgainButton");
const continueButton = document.querySelector("#continueButton");
const restartLevelButton = document.querySelector("#restartLevelButton");
const levelModalTitle = document.querySelector("#levelModalTitle");
const levelModalText = document.querySelector("#levelModalText");

let currentTaskIndex = 0;
let score = 0;
let hearts = 3;
let levelStartScore = 0;
let soundEnabled = true;
let audioContext = null;
let nextTaskTimer = null;
const TASK_SECONDS = 4;
let secondsRemaining = TASK_SECONDS;
let countdownTimer = null;
let countdownActive = false;

function stopCountdown() {
  window.clearInterval(countdownTimer);
  countdownTimer = null;
}

function updateCountdown() {
  timeValueElement.textContent = secondsRemaining;
  roundTimerElement.setAttribute("aria-label", `${secondsRemaining} seconds remaining`);
  roundTimerElement.classList.toggle("timer-warning", secondsRemaining <= 3 && secondsRemaining > 2);
  roundTimerElement.classList.toggle("timer-danger", secondsRemaining <= 2);
}

function startCountdown(reset = true) {
  stopCountdown();
  if (reset) secondsRemaining = TASK_SECONDS;
  countdownActive = true;
  updateCountdown();
  countdownTimer = window.setInterval(() => {
    secondsRemaining = Math.max(0, secondsRemaining - 1);
    updateCountdown();
    if (secondsRemaining === 0) handleTimeOut();
  }, 1000);
}

function handleTimeOut() {
  stopCountdown();
  countdownActive = false;
  setIngredientButtonsDisabled(true);
  hearts = Math.max(0, hearts - 1);
  updateHearts();
  feedback.textContent = "Time is up! Try this potion again.";
  feedback.className = "feedback wrong-message";
  playSound("wrong");

  if (hearts === 0) {
    window.setTimeout(() => {
      lostMagicModal.hidden = false;
      restartLevelButton.focus();
    }, 450);
  } else {
    nextTaskTimer = window.setTimeout(renderTask, 900);
  }
}

function getCurrentLevel() {
  return Math.floor(currentTaskIndex / 5);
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
  stopCountdown();
  countdownActive = false;
  const task = tasks[currentTaskIndex];
  const level = getCurrentLevel();
  taskText.textContent = task.instruction;
  levelElement.textContent = `Level ${level + 1} of 3`;
  progressElement.textContent = `Task ${currentTaskIndex + 1} of ${tasks.length}`;
  feedback.textContent = "";
  feedback.className = "feedback";
  ingredientsContainer.innerHTML = "";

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
    ingredientsContainer.append(button);
  });
  startCountdown();
}

function handleIngredientChoice(event) {
  const selectedButton = event.currentTarget;
  const correctAnswer = tasks[currentTaskIndex].answer;

  if (selectedButton.dataset.ingredient === correctAnswer) {
    stopCountdown();
    countdownActive = false;
    selectedButton.classList.add("correct");
    feedback.textContent = "Correct!";
    feedback.className = "feedback correct-message";
    score += 10;
    scoreElement.textContent = score;
    playSound("correct");
    setIngredientButtonsDisabled(true);
    nextTaskTimer = window.setTimeout(advanceAfterCorrectAnswer, 900);
  } else {
    selectedButton.classList.add("wrong");
    selectedButton.disabled = true;
    feedback.textContent = "Try again!";
    feedback.className = "feedback wrong-message";
    hearts = Math.max(0, hearts - 1);
    updateHearts();
    playSound("wrong");

    if (hearts === 0) {
      stopCountdown();
      setIngredientButtonsDisabled(true);
      window.setTimeout(() => {
        lostMagicModal.hidden = false;
        restartLevelButton.focus();
      }, 450);
    }
  }
}

function setIngredientButtonsDisabled(isDisabled) {
  ingredientsContainer.querySelectorAll("button").forEach((button) => {
    button.disabled = isDisabled;
  });
}

function advanceAfterCorrectAnswer() {
  if (currentTaskIndex === tasks.length - 1) {
    showFinalScreen();
    return;
  }

  if ((currentTaskIndex + 1) % 5 === 0) {
    showLevelComplete();
    return;
  }

  currentTaskIndex += 1;
  renderTask();
}

function showLevelComplete() {
  const completedLevel = getCurrentLevel();
  levelModalTitle.textContent = `Level ${completedLevel + 1} Complete!`;
  levelModalText.textContent = levelDetails[completedLevel].message;
  continueButton.textContent = `Continue to Level ${completedLevel + 2}`;
  levelModal.hidden = false;
  continueButton.focus();
}

function continueToNextLevel() {
  levelModal.hidden = true;
  currentTaskIndex += 1;
  hearts = 3;
  levelStartScore = score;
  updateHearts();
  renderTask();
}

function restartCurrentLevel() {
  window.clearTimeout(nextTaskTimer);
  const level = getCurrentLevel();
  currentTaskIndex = level * 5;
  score = levelStartScore;
  hearts = 3;
  scoreElement.textContent = score;
  updateHearts();
  lostMagicModal.hidden = true;
  renderTask();
}

function updateHearts() {
  const fullHearts = "❤️ ".repeat(hearts);
  const emptyHearts = "♡ ".repeat(3 - hearts);
  heartsElement.textContent = `${fullHearts}${emptyHearts}`.trim();
  heartsElement.setAttribute("aria-label", `${hearts} hearts remaining`);
}

function showFinalScreen() {
  stopCountdown();
  countdownActive = false;
  window.magicEnglishProgress?.markRelic("crystal-of-vocabulary");
  progressElement.textContent = `Task ${tasks.length} of ${tasks.length}`;
  gamePanel.hidden = true;
  finalScreen.hidden = false;
}

function resetGame() {
  stopCountdown();
  countdownActive = false;
  window.clearTimeout(nextTaskTimer);
  currentTaskIndex = 0;
  score = 0;
  levelStartScore = 0;
  hearts = 3;
  scoreElement.textContent = score;
  updateHearts();
  finalScreen.hidden = true;
  levelModal.hidden = true;
  lostMagicModal.hidden = true;
  gamePanel.hidden = false;
  renderTask();
}

function getAudioContext() {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContext();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function playSound(type) {
  if (!soundEnabled) return;
  const context = getAudioContext();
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
  soundButton.setAttribute("aria-pressed", String(!soundEnabled));
  soundButton.innerHTML = soundEnabled
    ? '<span aria-hidden="true">🔊</span> Sound On'
    : '<span aria-hidden="true">🔇</span> Sound Off';
  if (soundEnabled) playSound("correct");
}

function openHelp() {
  stopCountdown();
  helpModal.hidden = false;
  closeHelpButton.focus();
}

function closeHelp() {
  helpModal.hidden = true;
  helpButton.focus();
  if (countdownActive && !gamePanel.hidden && levelModal.hidden && lostMagicModal.hidden) startCountdown(false);
}

helpButton.addEventListener("click", openHelp);
closeHelpButton.addEventListener("click", closeHelp);
soundButton.addEventListener("click", toggleSound);
playAgainButton.addEventListener("click", resetGame);
continueButton.addEventListener("click", continueToNextLevel);
restartLevelButton.addEventListener("click", restartCurrentLevel);

helpModal.addEventListener("click", (event) => {
  if (event.target === helpModal) closeHelp();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !helpModal.hidden) closeHelp();
});

renderTask();
