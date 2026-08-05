"use strict";

const tasks = [
  { description: "This creature is blue. It has wings and a long tail.", options: ["Moon Dragon", "Crystal Fox", "Mushroom Monster"], answer: "Moon Dragon" },
  { description: "This creature looks like a white fox. Its tail shines like a crystal.", options: ["Crystal Fox", "Fire Rabbit", "Cloud Cat"], answer: "Crystal Fox" },
  { description: "This creature is a purple bird with large eyes and a golden star.", options: ["Star Owl", "Shadow Bat", "River Fairy"], answer: "Star Owl" },
  { description: "This creature is small and green. It wears a red mushroom cap.", options: ["Mushroom Monster", "Forest Goblin", "Rainbow Slime"], answer: "Mushroom Monster" },
  { description: "This white cat is soft and can float in the air.", options: ["Cloud Cat", "Crystal Fox", "Fire Rabbit"], answer: "Cloud Cat" },
  { description: "This orange creature has long ears that glow like fire.", options: ["Fire Rabbit", "Moon Dragon", "Crystal Fox"], answer: "Fire Rabbit" },
  { description: "This tiny magical creature has blue wings and lives near water.", options: ["River Fairy", "Star Owl", "Shadow Bat"], answer: "River Fairy" },
  { description: "This green creature lives in the forest and carries a small backpack.", options: ["Forest Goblin", "Mushroom Monster", "Rainbow Slime"], answer: "Forest Goblin" },
  { description: "This dark creature sleeps during the day and flies at night.", options: ["Shadow Bat", "Star Owl", "Moon Dragon"], answer: "Shadow Bat" },
  { description: "This soft round creature changes color and has no legs.", options: ["Rainbow Slime", "Cloud Cat", "Mushroom Monster"], answer: "Rainbow Slime" },
  { description: "It has wings, but it is not a bird. It is large and can breathe magical smoke.", options: ["Moon Dragon", "Star Owl", "River Fairy"], answer: "Moon Dragon" },
  { description: "It looks like an animal from the forest, but its silver tail is made of crystal light.", options: ["Crystal Fox", "Forest Goblin", "Cloud Cat"], answer: "Crystal Fox" },
  { description: "It can fly, but it does not have feathers. It is small, dark and active at night.", options: ["Shadow Bat", "Star Owl", "River Fairy"], answer: "Shadow Bat" },
  { description: "It is smaller than the dragon and brighter than the goblin. It has wings and protects rivers.", options: ["River Fairy", "Moon Dragon", "Forest Goblin"], answer: "River Fairy" },
  { description: "It cannot walk or fly. It moves by bouncing and shines in many colors.", options: ["Rainbow Slime", "Fire Rabbit", "Cloud Cat"], answer: "Rainbow Slime" }
];

const creatures = {
  "Moon Dragon": { image: "images/creatures/moon-dragon.png", glow: "#69d9ff" },
  "Crystal Fox": { image: "images/creatures/crystal-fox.png", glow: "#dceaff" },
  "Star Owl": { image: "images/creatures/star-owl.png", glow: "#d49bff" },
  "Mushroom Monster": { image: "images/creatures/mushroom-monster.png", glow: "#7ee69c" },
  "Cloud Cat": { image: "images/creatures/cloud-cat.png", glow: "#c8efff" },
  "Fire Rabbit": { image: "images/creatures/fire-rabbit.png", glow: "#ff9b58" },
  "River Fairy": { image: "images/creatures/river-fairy.png", glow: "#62e4ff" },
  "Forest Goblin": { image: "images/creatures/forest-goblin.png", glow: "#8bd15f" },
  "Shadow Bat": { image: "images/creatures/shadow-bat.png", glow: "#a27bdb" },
  "Rainbow Slime": { image: "images/creatures/rainbow-slime.png", glow: "#ff8fd8" }
};

const levelMessages = [
  "You have met the magical creatures.",
  "You can understand creature features.",
  ""
];

const levelElement = document.querySelector("#level");
const progressElement = document.querySelector("#progress");
const scoreElement = document.querySelector("#score");
const heartsElement = document.querySelector("#hearts");
const descriptionText = document.querySelector("#descriptionText");
const creatureCards = document.querySelector("#creatureCards");
const feedback = document.querySelector("#feedback");
const gamePanel = document.querySelector("#gamePanel");
const finalScreen = document.querySelector("#finalScreen");
const helpModal = document.querySelector("#helpModal");
const levelModal = document.querySelector("#levelModal");
const escapedModal = document.querySelector("#escapedModal");
const helpButton = document.querySelector("#helpButton");
const closeHelpButton = document.querySelector("#closeHelpButton");
const soundButton = document.querySelector("#soundButton");
const listenButton = document.querySelector("#listenButton");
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
let activeUtterance = null;

function currentLevel() {
  return Math.floor(currentTaskIndex / 5);
}

function shuffle(options) {
  const result = [...options];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function renderTask() {
  const task = tasks[currentTaskIndex];
  stopSpeech();
  descriptionText.textContent = task.description;
  levelElement.textContent = `Level ${currentLevel() + 1} of 3`;
  progressElement.textContent = `Task ${currentTaskIndex + 1} of ${tasks.length}`;
  feedback.textContent = "";
  feedback.className = "feedback";
  creatureCards.innerHTML = "";

  shuffle(task.options).forEach((creatureName) => {
    const details = creatures[creatureName];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "creature-card";
    button.dataset.creature = creatureName;
    button.style.setProperty("--creature-glow", details.glow);
    button.innerHTML = `
      <img class="creature-image" src="${details.image}" alt="">
      <span class="creature-name">${creatureName}</span>
    `;
    button.addEventListener("click", handleCreatureChoice);
    creatureCards.append(button);
  });
}

function handleCreatureChoice(event) {
  const selectedButton = event.currentTarget;
  if (selectedButton.dataset.creature === tasks[currentTaskIndex].answer) {
    selectedButton.classList.add("correct");
    feedback.textContent = "Creature Found!";
    feedback.className = "feedback correct-message";
    score += 10;
    scoreElement.textContent = score;
    setCardsDisabled(true);
    stopSpeech();
    playSound("correct");
    nextTaskTimer = window.setTimeout(advanceAfterCorrect, 900);
  } else {
    selectedButton.classList.add("wrong");
    selectedButton.disabled = true;
    feedback.textContent = "Try Again!";
    feedback.className = "feedback wrong-message";
    hearts = Math.max(0, hearts - 1);
    updateHearts();
    playSound("wrong");

    if (hearts === 0) {
      setCardsDisabled(true);
      stopSpeech();
      window.setTimeout(() => {
        escapedModal.hidden = false;
        restartLevelButton.focus();
      }, 450);
    } else {
      window.setTimeout(() => {
        selectedButton.classList.remove("wrong");
        selectedButton.disabled = false;
      }, 500);
    }
  }
}

function setCardsDisabled(disabled) {
  creatureCards.querySelectorAll("button").forEach((button) => { button.disabled = disabled; });
}

function advanceAfterCorrect() {
  if (currentTaskIndex === tasks.length - 1) {
    showFinalScreen();
  } else if ((currentTaskIndex + 1) % 5 === 0) {
    showLevelComplete();
  } else {
    currentTaskIndex += 1;
    renderTask();
  }
}

function showLevelComplete() {
  const completedLevel = currentLevel();
  levelModalTitle.textContent = `Level ${completedLevel + 1} Complete!`;
  levelModalText.textContent = levelMessages[completedLevel];
  continueButton.textContent = `Continue to Level ${completedLevel + 2}`;
  levelModal.hidden = false;
  playSound("level");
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
  currentTaskIndex = currentLevel() * 5;
  score = levelStartScore;
  hearts = 3;
  scoreElement.textContent = score;
  updateHearts();
  escapedModal.hidden = true;
  renderTask();
}

function updateHearts() {
  heartsElement.textContent = `${"❤️ ".repeat(hearts)}${"♡ ".repeat(3 - hearts)}`.trim();
  heartsElement.setAttribute("aria-label", `${hearts} hearts remaining`);
}

function showFinalScreen() {
  window.magicEnglishProgress?.markRelic("feather-of-understanding");
  stopSpeech();
  gamePanel.hidden = true;
  finalScreen.hidden = false;
  playSound("reward");
}

function resetGame() {
  window.clearTimeout(nextTaskTimer);
  currentTaskIndex = 0;
  score = 0;
  hearts = 3;
  levelStartScore = 0;
  scoreElement.textContent = score;
  updateHearts();
  finalScreen.hidden = true;
  levelModal.hidden = true;
  escapedModal.hidden = true;
  gamePanel.hidden = false;
  renderTask();
}

function listenToDescription() {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
  stopSpeech();
  const utterance = new SpeechSynthesisUtterance(tasks[currentTaskIndex].description);
  const englishVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("en"));
  if (englishVoice) utterance.voice = englishVoice;
  utterance.lang = englishVoice ? englishVoice.lang : "en-US";
  utterance.rate = 0.88;
  activeUtterance = utterance;
  utterance.addEventListener("start", () => {
    if (activeUtterance === utterance) window.magicSchoolMusic?.duck();
  });
  const finishSpeech = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
      window.magicSchoolMusic?.restore();
    }
  };
  utterance.addEventListener("end", finishSpeech);
  utterance.addEventListener("error", finishSpeech);
  window.speechSynthesis.speak(utterance);
}

function stopSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
  window.magicSchoolMusic?.restore();
}

function getAudioContext() {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContext();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playTone(frequency, start, duration, context, type = "sine") {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playSound(type) {
  if (!soundEnabled) return;
  const context = getAudioContext();
  const now = context.currentTime;
  const sounds = {
    correct: [[660, 0, 0.22], [880, 0.1, 0.28]],
    wrong: [[170, 0, 0.25, "triangle"]],
    level: [[523, 0, 0.28], [659, 0.13, 0.3], [784, 0.27, 0.4]],
    reward: [[523, 0, 0.3], [659, 0.12, 0.35], [784, 0.25, 0.4], [1047, 0.42, 0.55]]
  };
  sounds[type].forEach(([frequency, delay, duration, wave]) => {
    playTone(frequency, now + delay, duration, context, wave || "sine");
  });
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  soundButton.setAttribute("aria-pressed", String(!soundEnabled));
  soundButton.innerHTML = soundEnabled
    ? '<span aria-hidden="true">🔊</span> Sound On'
    : '<span aria-hidden="true">🔇</span> Sound Off';
  if (soundEnabled) playSound("correct");
}

function openHelp() { helpModal.hidden = false; closeHelpButton.focus(); }
function closeHelp() { helpModal.hidden = true; helpButton.focus(); }

helpButton.addEventListener("click", openHelp);
closeHelpButton.addEventListener("click", closeHelp);
soundButton.addEventListener("click", toggleSound);
listenButton.addEventListener("click", listenToDescription);
playAgainButton.addEventListener("click", resetGame);
continueButton.addEventListener("click", continueToNextLevel);
restartLevelButton.addEventListener("click", restartCurrentLevel);

helpModal.addEventListener("click", (event) => {
  if (event.target === helpModal) closeHelp();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !helpModal.hidden) closeHelp();
});

if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
  listenButton.disabled = true;
  listenButton.textContent = "Listen unavailable";
}

window.addEventListener("beforeunload", stopSpeech);
renderTask();
