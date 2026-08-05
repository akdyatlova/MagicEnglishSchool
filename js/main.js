"use strict";

const enterClassroomButton = document.querySelector(".enter-button");
const sentenceClassroomButton = document.querySelector(".sentence-button");
const creaturesClassroomButton = document.querySelector(".creatures-button");

enterClassroomButton.addEventListener("click", () => {
  window.location.href = "potion.html";
});

sentenceClassroomButton.addEventListener("click", () => {
  window.location.href = "sentence.html";
});

creaturesClassroomButton.addEventListener("click", () => {
  window.location.href = "creatures.html";
});

const treasureProgress = document.querySelector(".treasure-progress");
const treasureElements = document.querySelectorAll("[data-artifact]");
const finalInvitation = document.querySelector("#finalInvitation");

treasureElements.forEach((treasure) => {
  const relicId = treasure.dataset.artifact;
  const isCollected = window.magicEnglishProgress?.hasRelic(relicId) ?? false;
  treasure.classList.toggle("treasure--active", isCollected);
});

if (window.magicEnglishProgress?.hasAllRelics()) {
  treasureProgress.classList.add("treasure-progress--complete");
  finalInvitation.hidden = false;
}
