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

const levelDetails = [
  "You have learned to build simple sentences.",
  "You can build questions and negative sentences.",
  ""
];

const levelElement = document.querySelector("#level");
const progressElement = document.querySelector("#progress");
const scoreElement = document.querySelector("#score");
const heartsElement = document.querySelector("#hearts");
const taskText = document.querySelector("#taskText");
const wordBank = document.querySelector("#wordBank");
const answerLine = document.querySelector("#answerLine");
const feedback = document.querySelector("#feedback");
const sparkBurst = document.querySelector("#sparkBurst");
const checkButton = document.querySelector("#checkButton");
const undoButton = document.querySelector("#undoButton");
const clearButton = document.querySelector("#clearButton");
const gamePanel = document.querySelector("#gamePanel");
const finalScreen = document.querySelector("#finalScreen");
const helpModal = document.querySelector("#helpModal");
const levelModal = document.querySelector("#levelModal");
const lostPowerModal = document.querySelector("#lostPowerModal");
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
let selectedWords = [];
let shuffledWords = [];
let isChecking = false;
let soundEnabled = true;
let audioContext = null;
let nextTaskTimer = null;

function currentLevel() {
  return Math.floor(currentTaskIndex / 5);
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function makeWordItems(words) {
  return words.map((word, index) => ({ id: `${currentTaskIndex}-${index}`, word }));
}

function renderTask() {
  const task = tasks[currentTaskIndex];
  selectedWords = [];
  shuffledWords = shuffle(makeWordItems(task.words));
  isChecking = false;
  taskText.textContent = task.instruction;
  levelElement.textContent = `Level ${currentLevel() + 1} of 3`;
  progressElement.textContent = `Task ${currentTaskIndex + 1} of ${tasks.length}`;
  feedback.textContent = "";
  feedback.className = "feedback";
  answerLine.className = "answer-line";
  setControlsDisabled(false);
  renderWords();
}

function renderWords() {
  wordBank.innerHTML = "";
  shuffledWords.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "word-card";
    button.textContent = item.word;
    button.dataset.wordId = item.id;
    button.classList.toggle("is-selected", selectedWords.some((selected) => selected.id === item.id));
    button.addEventListener("click", () => selectWord(item));
    wordBank.append(button);
  });
  renderAnswer();
}

function renderAnswer() {
  answerLine.innerHTML = "";
  if (selectedWords.length === 0) {
    const placeholder = document.createElement("span");
    placeholder.className = "answer-placeholder";
    placeholder.textContent = "Choose the words in order…";
    answerLine.append(placeholder);
  } else {
    selectedWords.forEach((item) => {
      const word = document.createElement("span");
      word.className = "answer-word";
      word.textContent = item.word;
      answerLine.append(word);
    });
  }
  undoButton.disabled = selectedWords.length === 0 || isChecking;
  clearButton.disabled = selectedWords.length === 0 || isChecking;
}

function selectWord(item) {
  if (isChecking || selectedWords.some((selected) => selected.id === item.id)) return;
  selectedWords.push(item);
  answerLine.className = "answer-line";
  feedback.textContent = "";
  renderWords();
}

function undoWord() {
  if (isChecking || selectedWords.length === 0) return;
  selectedWords.pop();
  answerLine.className = "answer-line";
  feedback.textContent = "";
  renderWords();
}

function clearWords() {
  if (isChecking) return;
  selectedWords = [];
  answerLine.className = "answer-line";
  feedback.textContent = "";
  renderWords();
}

function normalizeSentence(text) {
  return text.toLowerCase().replace(/[.!?]/g, "").replace(/\s+/g, " ").trim();
}

function checkSpell() {
  if (isChecking || selectedWords.length === 0) return;
  isChecking = true;
  setControlsDisabled(true);
  const answer = selectedWords.map((item) => item.word).join(" ");
  const isCorrect = normalizeSentence(answer) === normalizeSentence(tasks[currentTaskIndex].sentence);

  if (isCorrect) {
    score += 10;
    scoreElement.textContent = score;
    feedback.textContent = "Correct Spell!";
    feedback.className = "feedback correct-message";
    answerLine.classList.add("is-correct");
    showSparkBurst();
    playSound("correct");
    nextTaskTimer = window.setTimeout(advanceAfterCorrect, 1000);
  } else {
    hearts = Math.max(0, hearts - 1);
    updateHearts();
    feedback.textContent = "Try Again!";
    feedback.className = "feedback wrong-message";
    answerLine.classList.add("is-wrong");
    playSound("wrong");

    if (hearts === 0) {
      window.setTimeout(() => {
        lostPowerModal.hidden = false;
        restartLevelButton.focus();
      }, 450);
    } else {
      window.setTimeout(() => {
        isChecking = false;
        answerLine.classList.remove("is-wrong");
        setControlsDisabled(false);
        renderAnswer();
      }, 650);
    }
  }
}

function setControlsDisabled(disabled) {
  checkButton.disabled = disabled;
  undoButton.disabled = disabled || selectedWords.length === 0;
  clearButton.disabled = disabled || selectedWords.length === 0;
  wordBank.querySelectorAll("button").forEach((button) => { button.disabled = disabled; });
}

function showSparkBurst() {
  sparkBurst.classList.remove("is-active");
  void sparkBurst.offsetWidth;
  sparkBurst.classList.add("is-active");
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
  levelModalText.textContent = levelDetails[completedLevel];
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
  lostPowerModal.hidden = true;
  renderTask();
}

function updateHearts() {
  heartsElement.textContent = `${"❤️ ".repeat(hearts)}${"♡ ".repeat(3 - hearts)}`.trim();
  heartsElement.setAttribute("aria-label", `${hearts} hearts remaining`);
}

function showFinalScreen() {
  window.magicEnglishProgress?.markRelic("rune-of-grammar");
  gamePanel.hidden = true;
  finalScreen.hidden = false;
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
  lostPowerModal.hidden = true;
  gamePanel.hidden = false;
  renderTask();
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
  gain.gain.exponentialRampToValueAtTime(0.15, start + 0.02);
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
  if (type === "correct") {
    playTone(660, now, 0.24, context);
    playTone(880, now + 0.1, 0.28, context);
  } else if (type === "level") {
    playTone(523, now, 0.3, context);
    playTone(659, now + 0.14, 0.3, context);
    playTone(784, now + 0.28, 0.42, context);
  } else {
    playTone(180, now, 0.25, context, "triangle");
  }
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

checkButton.addEventListener("click", checkSpell);
undoButton.addEventListener("click", undoWord);
clearButton.addEventListener("click", clearWords);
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
