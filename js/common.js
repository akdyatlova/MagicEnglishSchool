"use strict";

(() => {
  const storageKey = "magicEnglishMusicEnabled";
  const progressKeys = {
    "crystal-of-vocabulary": "magicEnglishPotionCompleted",
    "rune-of-grammar": "magicEnglishSentenceCompleted",
    "feather-of-understanding": "magicEnglishCreaturesCompleted"
  };
  const finalProgressKey = "magicEnglishFinalCompleted";
  const normalVolume = 0.32;
  const duckedVolume = 0.08;
  const musicButtons = document.querySelectorAll("[data-music-toggle]");
  const music = new Audio("sounds/music/magic-school-theme.mp3");

  music.loop = true;
  music.preload = "auto";
  music.volume = normalVolume;

  let musicEnabled = readPreference();
  let userHasInteracted = false;
  let isDucked = false;

  function readPreference() {
    try {
      return localStorage.getItem(storageKey) !== "false";
    } catch (error) {
      return true;
    }
  }

  function savePreference() {
    try {
      localStorage.setItem(storageKey, String(musicEnabled));
    } catch (error) {
      // The page still works when storage is unavailable.
    }
  }

  function readProgress(key) {
    try {
      return localStorage.getItem(key) === "true";
    } catch (error) {
      return false;
    }
  }

  function writeProgress(key) {
    try {
      localStorage.setItem(key, "true");
    } catch (error) {
      // Progress storage is optional when the browser blocks localStorage.
    }
  }

  function markRelic(relicId) {
    const key = progressKeys[relicId];
    if (key) writeProgress(key);
  }

  function hasRelic(relicId) {
    const key = progressKeys[relicId];
    return key ? readProgress(key) : false;
  }

  function hasAllRelics() {
    return Object.keys(progressKeys).every(hasRelic);
  }

  function markFinalCompleted() {
    writeProgress(finalProgressKey);
  }

  function isFinalCompleted() {
    return readProgress(finalProgressKey);
  }

  function clearAdventureProgress() {
    try {
      Object.values(progressKeys).forEach((key) => localStorage.removeItem(key));
      localStorage.removeItem(finalProgressKey);
    } catch (error) {
      // The page can still return home if storage is unavailable.
    }
  }

  function updateButtons() {
    musicButtons.forEach((button) => {
      button.textContent = musicEnabled ? "🎵 Music On" : "🔇 Music Off";
      button.setAttribute("aria-label", musicEnabled
        ? "Turn background music off"
        : "Turn background music on");
      button.setAttribute("aria-pressed", String(!musicEnabled));
    });
  }

  function updateVolume() {
    music.volume = isDucked ? duckedVolume : normalVolume;
  }

  async function playMusic() {
    if (!musicEnabled || !userHasInteracted || !music.paused) return;
    updateVolume();
    try {
      await music.play();
    } catch (error) {
      // Autoplay and missing-file errors must not interrupt the page.
    }
  }

  async function tryAutoplayOnHomePage() {
    const path = window.location.pathname.toLowerCase();
    const isHomePage = path.endsWith("/index.html") || path.endsWith("/");
    if (!isHomePage || !musicEnabled) return;

    updateVolume();
    try {
      await music.play();
      userHasInteracted = true;
      removeFirstInteractionListeners();
    } catch (error) {
      // If autoplay is blocked, the first click or touch will start the music.
    }
  }

  function pauseMusic() {
    music.pause();
  }

  function removeFirstInteractionListeners() {
    document.removeEventListener("pointerdown", handleFirstInteraction);
    document.removeEventListener("keydown", handleFirstInteraction);
  }

  function handleFirstInteraction(event) {
    if (event.target.closest?.("[data-music-toggle]")) return;
    userHasInteracted = true;
    removeFirstInteractionListeners();
    playMusic();
  }

  function toggleMusic() {
    userHasInteracted = true;
    removeFirstInteractionListeners();
    musicEnabled = !musicEnabled;
    savePreference();
    updateButtons();
    if (musicEnabled) {
      playMusic();
    } else {
      pauseMusic();
    }
  }

  function duckMusic() {
    isDucked = true;
    updateVolume();
  }

  function restoreMusic() {
    isDucked = false;
    updateVolume();
  }

  musicButtons.forEach((button) => button.addEventListener("click", toggleMusic));
  document.addEventListener("pointerdown", handleFirstInteraction);
  document.addEventListener("keydown", handleFirstInteraction);
  music.addEventListener("error", () => pauseMusic());

  window.magicSchoolMusic = {
    duck: duckMusic,
    restore: restoreMusic
  };

  window.magicEnglishProgress = {
    keys: { ...progressKeys, final: finalProgressKey },
    markRelic,
    hasRelic,
    hasAllRelics,
    markFinalCompleted,
    isFinalCompleted,
    clearAdventureProgress
  };

  updateButtons();
  tryAutoplayOnHomePage();
})();
