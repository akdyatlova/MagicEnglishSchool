"use strict";

const progress = window.magicEnglishProgress;
const lockedPanel = document.querySelector("#lockedPanel");
const ritualPanel = document.querySelector("#ritualPanel");
const completionPanel = document.querySelector("#completionPanel");
const magicCircle = document.querySelector("#magicCircle");
const relicButtons = [...document.querySelectorAll("[data-relic-step]")];
const spellLines = [...document.querySelectorAll("[data-spell-line]")];
const playAgainButton = document.querySelector("#playAgainButton");
const confirmModal = document.querySelector("#confirmModal");
const confirmRestartButton = document.querySelector("#confirmRestartButton");
const cancelRestartButton = document.querySelector("#cancelRestartButton");

const spokenLines = [
  "Words give magic power.",
  "Grammar gives magic form.",
  "Understanding brings magic to life."
];

let currentStep = 0;
let ritualFinishing = false;
let activeUtterance = null;

function showInitialState() {
  if (!progress?.hasAllRelics()) {
    lockedPanel.hidden = false;
    return;
  }

  if (progress.isFinalCompleted()) {
    completionPanel.hidden = false;
    return;
  }

  ritualPanel.hidden = false;
  relicButtons[0].focus();
}

function activateRelic(event) {
  const button = event.currentTarget;
  const selectedStep = Number(button.dataset.relicStep);
  if (ritualFinishing || selectedStep !== currentStep) return;

  button.classList.add("is-activated");
  button.disabled = true;
  button.setAttribute("aria-label", `${button.getAttribute("aria-label")} — activated`);
  spellLines[selectedStep].hidden = false;
  speakLine(spokenLines[selectedStep]);
  currentStep += 1;

  if (currentStep < relicButtons.length) {
    relicButtons[currentStep].disabled = false;
    relicButtons[currentStep].focus();
  } else {
    ritualFinishing = true;
    relicButtons.forEach((relic) => { relic.disabled = true; });
    window.setTimeout(completeRitual, 1000);
  }
}

function completeRitual() {
  magicCircle.classList.add("is-restored");
  progress.markFinalCompleted();
  window.setTimeout(() => {
    ritualPanel.hidden = true;
    completionPanel.hidden = false;
    completionPanel.querySelector("h2").focus?.();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, 900);
}

function speakLine(text) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
  stopSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  const englishVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("en"));
  if (englishVoice) utterance.voice = englishVoice;
  utterance.lang = englishVoice ? englishVoice.lang : "en-US";
  utterance.rate = 0.88;
  activeUtterance = utterance;
  utterance.addEventListener("start", () => {
    if (activeUtterance === utterance) window.magicSchoolMusic?.duck();
  });
  const finish = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
      window.magicSchoolMusic?.restore();
    }
  };
  utterance.addEventListener("end", finish);
  utterance.addEventListener("error", finish);
  window.speechSynthesis.speak(utterance);
}

function stopSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
  window.magicSchoolMusic?.restore();
}

function openRestartConfirmation() {
  confirmModal.hidden = false;
  confirmRestartButton.focus();
}

function closeRestartConfirmation() {
  confirmModal.hidden = true;
  playAgainButton.focus();
}

function startNewAdventure() {
  stopSpeech();
  progress?.clearAdventureProgress();
  window.location.href = "index.html";
}

relicButtons.forEach((button) => button.addEventListener("click", activateRelic));
playAgainButton.addEventListener("click", openRestartConfirmation);
confirmRestartButton.addEventListener("click", startNewAdventure);
cancelRestartButton.addEventListener("click", closeRestartConfirmation);

confirmModal.addEventListener("click", (event) => {
  if (event.target === confirmModal) closeRestartConfirmation();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmModal.hidden) closeRestartConfirmation();
});

window.addEventListener("beforeunload", stopSpeech);
showInitialState();
