"use strict";

const progress = window.magicEnglishProgress;
const potionButton = document.querySelector("#potionDoorButton");
const sentenceButton = document.querySelector(".sentence-button");
const creaturesButton = document.querySelector(".creatures-button");
const lockedModal = document.querySelector("#doorLockedModal");
const lockedMessage = document.querySelector("#doorLockedMessage");
const closeLockedModalButton = document.querySelector("#closeDoorModalButton");
let lastLockedButton = null;

const hasCrystal = progress?.hasRelic("crystal-of-vocabulary") ?? false;
const hasRune = progress?.hasRelic("rune-of-grammar") ?? false;

function setDoorState(button, unlocked, statusId, requirementId, lockedLabel) {
  const door = button.closest(".magic-door");
  const status = document.querySelector(statusId);
  const requirement = document.querySelector(requirementId);
  door.classList.toggle("magic-door--locked", !unlocked);
  status.textContent = unlocked ? "UNLOCKED" : "LOCKED";
  status.classList.toggle("door-status--unlocked", unlocked);
  requirement.hidden = unlocked;
  door.querySelector(".door-lock").hidden = unlocked;
  button.textContent = unlocked ? "Enter Classroom" : "Locked";
  button.setAttribute("aria-disabled", String(!unlocked));
  if (!unlocked) button.setAttribute("aria-label", lockedLabel);
  else button.removeAttribute("aria-label");
}

function openLockedModal(button, message) {
  lastLockedButton = button;
  lockedMessage.textContent = message;
  lockedModal.hidden = false;
  closeLockedModalButton.focus();
}

function closeLockedModal() {
  lockedModal.hidden = true;
  lastLockedButton?.focus();
}

potionButton.addEventListener("click", () => { window.location.href = "potion.html"; });
sentenceButton.addEventListener("click", () => {
  if (!hasCrystal) {
    openLockedModal(sentenceButton, "Complete Potion Classroom and collect the Crystal of Vocabulary.");
    return;
  }
  window.location.href = "sentence.html";
});
creaturesButton.addEventListener("click", () => {
  if (!hasRune) {
    openLockedModal(creaturesButton, "Complete Sentence Spells and collect the Rune of Grammar.");
    return;
  }
  window.location.href = "creatures.html";
});

setDoorState(
  sentenceButton,
  hasCrystal,
  "#sentenceDoorStatus",
  "#sentenceDoorRequirement",
  "Sentence Spells is locked. Collect the Crystal of Vocabulary first."
);
setDoorState(
  creaturesButton,
  hasRune,
  "#creaturesDoorStatus",
  "#creaturesDoorRequirement",
  "Magical Creatures is locked. Collect the Rune of Grammar first."
);

closeLockedModalButton.addEventListener("click", closeLockedModal);
lockedModal.addEventListener("click", (event) => { if (event.target === lockedModal) closeLockedModal(); });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !lockedModal.hidden) closeLockedModal();
});

const treasureProgress = document.querySelector(".treasure-progress");
const treasureElements = document.querySelectorAll("[data-artifact]");
const finalInvitation = document.querySelector("#finalInvitation");

treasureElements.forEach((treasure) => {
  const relicId = treasure.dataset.artifact;
  treasure.classList.toggle("treasure--active", progress?.hasRelic(relicId) ?? false);
});

if (progress?.hasAllRelics()) {
  treasureProgress.classList.add("treasure-progress--complete");
  finalInvitation.hidden = false;
}
