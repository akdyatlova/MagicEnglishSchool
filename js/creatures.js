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

const $ = (selector) => document.querySelector(selector);
const elements = {
  progress: $("#progress"), score: $("#score"), lights: $("#hearts"), streak: $("#rescueStreak"),
  cards: $("#creatureCards"), feedback: $("#feedback"), status: $("#listeningStatus"),
  listen: $("#listenButton"), visual: $("#soundVisual"), fallback: $("#speechFallback"),
  textFallback: $("#textFallback"), fallbackDescription: $("#fallbackDescription"),
  tryListening: $("#tryListeningButton"), useText: $("#useTextFallbackButton"),
  game: $("#gamePanel"), final: $("#finalScreen"), help: $("#helpModal"),
  escaped: $("#escapedModal"), live: $("#liveMessage"), sound: $("#soundButton"),
  locked: $("#lockedPanel"), rescueSlots: $("#rescueSlots"), moonlight: $("#moonlightVision")
};

let currentTaskIndex = 0;
let score = 0;
let sanctuaryLight = 3;
let rescueStreak = 0;
let rescuedCount = 0;
let soundEnabled = true;
let audioContext = null;
let nextTaskTimer = null;
let activeUtterance = null;
let speechToken = 0;
let speechWatchdog = null;
let hasListened = false;
let listeningCount = 0;
let isListening = false;
let textFallbackUsed = false;
let taskLocked = false;
const BEST_SCORE_KEY = "magicEnglishCreaturesBestScore";

function shuffle(options) {
  const result = [...options];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function announce(message) {
  elements.live.textContent = "";
  window.requestAnimationFrame(() => { elements.live.textContent = message; });
}

function currentReward() {
  if (textFallbackUsed) return 50;
  return Math.max(50, 150 - Math.max(0, listeningCount - 1) * 20);
}

function renderTask() {
  stopSpeech();
  window.clearTimeout(nextTaskTimer);
  hasListened = false;
  listeningCount = 0;
  isListening = false;
  textFallbackUsed = false;
  taskLocked = false;
  elements.progress.textContent = `Rescue ${currentTaskIndex + 1} of ${tasks.length}`;
  elements.feedback.textContent = "";
  elements.feedback.className = "feedback";
  elements.status.textContent = "Listen to the magical clue.";
  elements.listen.textContent = "LISTEN TO THE CLUE";
  elements.listen.disabled = false;
  elements.visual.classList.remove("is-listening");
  elements.fallback.hidden = true;
  elements.textFallback.hidden = true;
  elements.fallbackDescription.textContent = "";
  elements.cards.innerHTML = "";

  shuffle(tasks[currentTaskIndex].options).forEach((creatureName) => {
    const details = creatures[creatureName];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "creature-card is-locked";
    button.dataset.creature = creatureName;
    button.style.setProperty("--creature-glow", details.glow);
    button.disabled = true;
    button.setAttribute("aria-label", creatureName);
    button.innerHTML = `
      <img class="creature-image" src="${details.image}" alt="">
      <span class="creature-name">${creatureName}</span>
    `;
    button.addEventListener("click", handleCreatureChoice);
    elements.cards.append(button);
  });
}

function setCardsListeningLocked(locked) {
  elements.cards.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("is-locked", locked);
    button.disabled = locked || taskLocked || button.classList.contains("wrong");
  });
}

function finishListening(token) {
  if (token !== speechToken || !activeUtterance) return;
  window.clearTimeout(speechWatchdog);
  speechWatchdog = null;
  activeUtterance = null;
  isListening = false;
  hasListened = true;
  listeningCount += 1;
  window.magicSchoolMusic?.restore();
  elements.visual.classList.remove("is-listening");
  elements.status.textContent = "Choose the creature.";
  elements.listen.textContent = "LISTEN AGAIN";
  elements.listen.disabled = false;
  setCardsListeningLocked(false);
  announce("Choose the creature.");
}

function showSpeechFailure(token) {
  if (token !== speechToken || !isListening) return;
  window.clearTimeout(speechWatchdog);
  speechWatchdog = null;
  activeUtterance = null;
  isListening = false;
  window.magicSchoolMusic?.restore();
  elements.visual.classList.remove("is-listening");
  elements.status.textContent = "The magical voice is unavailable.";
  elements.listen.disabled = true;
  elements.fallback.hidden = false;
  setCardsListeningLocked(!hasListened);
  announce("The magical voice is unavailable. Please check your browser sound and try again.");
  elements.tryListening.focus();
}

function listenToDescription() {
  if (isListening || taskLocked) return;
  stopSpeech();
  isListening = true;
  const token = speechToken;
  elements.fallback.hidden = true;
  elements.status.textContent = "Listening...";
  elements.listen.disabled = true;
  elements.visual.classList.add("is-listening");
  setCardsListeningLocked(true);
  window.magicSchoolMusic?.duck();
  announce("Listening.");

  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    showSpeechFailure(token);
    return;
  }

  const utterance = new SpeechSynthesisUtterance(tasks[currentTaskIndex].description);
  const voices = window.speechSynthesis.getVoices();
  const englishVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith("en-gb"))
    || voices.find((voice) => voice.lang.toLowerCase().startsWith("en-us"))
    || voices.find((voice) => voice.lang.toLowerCase().startsWith("en"));
  if (englishVoice) utterance.voice = englishVoice;
  utterance.lang = englishVoice?.lang || "en-US";
  utterance.rate = 0.9;
  activeUtterance = utterance;
  utterance.addEventListener("end", () => finishListening(token), { once: true });
  utterance.addEventListener("error", () => showSpeechFailure(token), { once: true });
  speechWatchdog = window.setTimeout(() => showSpeechFailure(token), 12000);

  try { window.speechSynthesis.speak(utterance); }
  catch (_) { showSpeechFailure(token); }
}

function stopSpeech() {
  speechToken += 1;
  window.clearTimeout(speechWatchdog);
  speechWatchdog = null;
  activeUtterance = null;
  isListening = false;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  window.magicSchoolMusic?.restore();
  elements.visual?.classList.remove("is-listening");
}

function retryListening() {
  elements.fallback.hidden = true;
  elements.listen.disabled = false;
  listenToDescription();
}

function useTextFallback() {
  stopSpeech();
  textFallbackUsed = true;
  hasListened = true;
  elements.fallback.hidden = true;
  elements.textFallback.hidden = false;
  elements.fallbackDescription.textContent = tasks[currentTaskIndex].description;
  elements.status.textContent = "Choose the creature.";
  elements.listen.textContent = "TEXT FALLBACK ACTIVE";
  elements.listen.disabled = true;
  setCardsListeningLocked(false);
  announce("Text Fallback used. Choose the creature. Maximum reward is 50 points.");
}

function handleCreatureChoice(event) {
  if (!hasListened || isListening || taskLocked) return;
  const selectedButton = event.currentTarget;
  if (selectedButton.dataset.creature === tasks[currentTaskIndex].answer) {
    taskLocked = true;
    const reward = currentReward();
    score += reward;
    rescueStreak += 1;
    rescuedCount += 1;
    if (rescueStreak % 3 === 0) {
      score += 50;
      sanctuaryLight = Math.min(3, sanctuaryLight + 1);
      elements.moonlight.textContent = "Moonlight Vision awakened! +50 and one light restored";
      elements.moonlight.classList.add("is-active");
    } else {
      const remaining = 3 - (rescueStreak % 3);
      elements.moonlight.textContent = `${remaining} more rescue${remaining === 1 ? "" : "s"} to Moonlight Vision`;
      elements.moonlight.classList.remove("is-active");
    }
    elements.score.textContent = score;
    elements.streak.textContent = rescueStreak;
    updateLights();
    updateRescueSlots();
    selectedButton.classList.add("correct");
    elements.feedback.textContent = `Creature Found! +${reward}`;
    elements.feedback.className = "feedback correct-message";
    setCardsListeningLocked(true);
    stopSpeech();
    playSound("correct");
    announce(`Creature Found. ${reward} points earned.`);
    nextTaskTimer = window.setTimeout(advanceAfterCorrect, 900);
  } else {
    selectedButton.classList.add("wrong");
    selectedButton.disabled = true;
    sanctuaryLight = Math.max(0, sanctuaryLight - 1);
    rescueStreak = 0;
    elements.streak.textContent = rescueStreak;
    elements.moonlight.textContent = "Moonlight Vision: build a 3-rescue streak";
    elements.moonlight.classList.remove("is-active");
    updateLights();
    elements.feedback.textContent = "Listen again and find the hidden creature.";
    elements.feedback.className = "feedback wrong-message";
    playSound("wrong");
    announce(`Incorrect choice. One Sanctuary Light lost. ${sanctuaryLight} remaining. Listen again.`);

    if (sanctuaryLight === 0) {
      taskLocked = true;
      setCardsListeningLocked(true);
      stopSpeech();
      window.setTimeout(() => {
        elements.escaped.hidden = false;
        $("#tryAgainButton").focus();
      }, 450);
    }
  }
}

function advanceAfterCorrect() {
  if (currentTaskIndex === tasks.length - 1) showFinalScreen();
  else { currentTaskIndex += 1; renderTask(); }
}

function updateLights() {
  elements.lights.textContent = `${"✦ ".repeat(sanctuaryLight)}${"◇ ".repeat(3 - sanctuaryLight)}`.trim();
  elements.lights.setAttribute("aria-label", `${sanctuaryLight} sanctuary lights remaining`);
}

function updateRescueSlots() {
  elements.rescueSlots.innerHTML = "";
  for (let index = 0; index < tasks.length; index += 1) {
    const slot = document.createElement("span");
    slot.className = `rescue-slot${index < rescuedCount ? " is-rescued" : ""}`;
    slot.textContent = index < rescuedCount ? "✦" : "·";
    slot.setAttribute("aria-hidden", "true");
    elements.rescueSlots.append(slot);
  }
  elements.rescueSlots.setAttribute("aria-label", `${rescuedCount} of ${tasks.length} creatures rescued`);
}

function readBestScore() {
  try { return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0; }
  catch (_) { return 0; }
}

function saveBestScore(value) {
  try { window.localStorage.setItem(BEST_SCORE_KEY, String(value)); }
  catch (_) { /* Best score is optional when storage is blocked. */ }
}

function showFinalScreen() {
  window.magicEnglishProgress?.markRelic("feather-of-understanding");
  const best = Math.max(readBestScore(), score);
  saveBestScore(best);
  $("#finalScore").textContent = score;
  $("#bestScore").textContent = best;
  stopSpeech();
  elements.game.hidden = true;
  elements.final.hidden = false;
  playSound("reward");
}

function resetGame() {
  window.clearTimeout(nextTaskTimer);
  stopSpeech();
  currentTaskIndex = 0;
  score = 0;
  sanctuaryLight = 3;
  rescueStreak = 0;
  rescuedCount = 0;
  elements.score.textContent = score;
  elements.streak.textContent = rescueStreak;
  elements.moonlight.textContent = "Moonlight Vision: build a 3-rescue streak";
  elements.moonlight.classList.remove("is-active");
  updateLights();
  updateRescueSlots();
  elements.final.hidden = true;
  elements.escaped.hidden = true;
  elements.game.hidden = false;
  renderTask();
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
  if (!context) return;
  const now = context.currentTime;
  const sounds = {
    correct: [[660, 0, 0.22], [880, 0.1, 0.28]],
    wrong: [[170, 0, 0.25, "triangle"]],
    reward: [[523, 0, 0.3], [659, 0.12, 0.35], [784, 0.25, 0.4], [1047, 0.42, 0.55]]
  };
  sounds[type].forEach(([frequency, delay, duration, wave]) => playTone(frequency, now + delay, duration, context, wave || "sine"));
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  elements.sound.setAttribute("aria-pressed", String(!soundEnabled));
  elements.sound.innerHTML = soundEnabled
    ? '<span aria-hidden="true">🔊</span> Sound On'
    : '<span aria-hidden="true">🔇</span> Sound Off';
  if (soundEnabled) playSound("correct");
}

function openHelp() { elements.help.hidden = false; $("#closeHelpButton").focus(); }
function closeHelp() { elements.help.hidden = true; $("#helpButton").focus(); }

$("#helpButton").addEventListener("click", openHelp);
$("#closeHelpButton").addEventListener("click", closeHelp);
elements.sound.addEventListener("click", toggleSound);
elements.listen.addEventListener("click", listenToDescription);
elements.tryListening.addEventListener("click", retryListening);
elements.useText.addEventListener("click", useTextFallback);
$("#playAgainButton").addEventListener("click", resetGame);
$("#tryAgainButton").addEventListener("click", resetGame);
elements.help.addEventListener("click", (event) => { if (event.target === elements.help) closeHelp(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !elements.help.hidden) closeHelp(); });
window.addEventListener("beforeunload", stopSpeech);

if (!window.magicEnglishProgress?.hasRelic("rune-of-grammar")) {
  elements.game.hidden = true;
  elements.locked.hidden = false;
  document.querySelector(".status-panel").hidden = true;
} else {
  updateLights();
  updateRescueSlots();
  renderTask();
}
