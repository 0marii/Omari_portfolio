const ANSWER_LENGTH = 5;
const ROUNDS = 6;
const letters = document.querySelectorAll(".scoreboard-letter");
const loadingDiv = document.querySelector(".info-bar");

const message = document.getElementById("message");
const replay = document.getElementById("replay");
const practiceWords = ["APPLE", "BREAD", "CHAIR", "DANCE", "EAGLE", "FLAME", "GRAPE", "HOUSE", "LEMON", "MUSIC", "OCEAN", "RIVER", "STONE", "TIGER", "WATER"];
async function requestWord(path, options = {}) {
  const response = await fetch("https://words.dev-apis.com/" + path, {
    ...options, signal: AbortSignal.timeout(4500), cache: "no-store"
  });
  if (!response.ok) throw new Error("Word service unavailable");
  return response.json();
}
async function init() {
  // the state for the app
  let currentRow = 0;
  let currentGuess = "";
  let done = false;
  let isLoading = true;

  // nab the word of the day
  let word;
  let practice = false;
  try {
    const result = await requestWord("word-of-the-day");
    if (typeof result.word !== "string" || !/^[a-z]{5}$/i.test(result.word)) throw new Error("Invalid puzzle");
    word = result.word.toUpperCase();
  } catch {
    practice = true;
    word = practiceWords[Math.floor(Math.random() * practiceWords.length)];
    message.textContent = "Offline practice. Enter any five letters.";
  }
  const wordParts = word.split("");
  isLoading = false;
  setLoading(isLoading);

  // user adds a letter to the current guess
  function addLetter(letter) {
    if (currentGuess.length < ANSWER_LENGTH) {
      currentGuess += letter;
    } else {
      currentGuess = currentGuess.substring(0, currentGuess.length - 1) + letter;
    }

    letters[currentRow * ANSWER_LENGTH + currentGuess.length - 1].innerText =
      letter;
  }

  // use tries to enter a guess
  async function commit() {
    if (currentGuess.length !== ANSWER_LENGTH) {
      // do nothing
      return;
    }

    // check the API to see if it's a valid word
    // skip this step if you're not checking for valid words
    isLoading = true;
    setLoading(isLoading);
    let validWord = true;
    try {
      if (!practice) {
        const result = await requestWord("validate-word", {
          method: "POST", body: JSON.stringify({ word: currentGuess })
        });
        if (typeof result.validWord !== "boolean") throw new Error("Invalid validation response");
        validWord = result.validWord;
      }
    } catch {
      message.textContent = "Word check unavailable. Press Enter to retry.";
      return;
    } finally {
      isLoading = false;
      setLoading(false);
    }

    // not valid, mark the word as invalid and return
    if (!validWord) {
      message.textContent = "Unknown word. Try another guess.";
      markInvalidWord();
      return;
    }

    if (!practice) message.textContent = "";
    const guessParts = currentGuess.split("");
    const map = makeMap(wordParts);
    let allRight = true;

    // first pass just finds correct letters so we can mark those as
    // correct first
    for (let i = 0; i < ANSWER_LENGTH; i++) {
      if (guessParts[i] === wordParts[i]) {
        // mark as correct
        letters[currentRow * ANSWER_LENGTH + i].classList.add("correct");
        map[guessParts[i]]--;
      }
    }

    // second pass finds close and wrong letters
    // we use the map to make sure we mark the correct amount of
    // close letters
    for (let i = 0; i < ANSWER_LENGTH; i++) {
      if (guessParts[i] === wordParts[i]) {
        // do nothing
      } else if (map[guessParts[i]] && map[guessParts[i]] > 0) {
        // mark as close
        allRight = false;
        letters[currentRow * ANSWER_LENGTH + i].classList.add("close");
        map[guessParts[i]]--;
      } else {
        // wrong
        allRight = false;
        letters[currentRow * ANSWER_LENGTH + i].classList.add("wrong");
      }
    }

    currentRow++;
    currentGuess = "";
    if (allRight) {
      // win
      message.textContent = "You win!";
      replay.hidden = false;
      document.querySelector(".brand").classList.add("winner");
      done = true;
    } else if (currentRow === ROUNDS) {
      // lose
      message.textContent = "The word was " + word + ".";
      replay.hidden = false;
      done = true;
    }
  }

  // user hits backspace, if the the length of the string is 0 then do
  // nothing
  function backspace() {
    currentGuess = currentGuess.substring(0, currentGuess.length - 1);
    letters[currentRow * ANSWER_LENGTH + currentGuess.length].innerText = "";
  }

  // let the user know that their guess wasn't a real word
  // skip this if you're not doing guess validation
  function markInvalidWord() {
    for (let i = 0; i < ANSWER_LENGTH; i++) {
      letters[currentRow * ANSWER_LENGTH + i].classList.remove("invalid");

      // long enough for the browser to repaint without the "invalid class" so we can then add it again
      setTimeout(
        () => letters[currentRow * ANSWER_LENGTH + i].classList.add("invalid"),
        10
      );
    }
  }

  // listening for event keys and routing to the right function
  // we listen on keydown so we can catch Enter and Backspace
  function handleKeyPress(action) {
    if (done || isLoading) {
      // do nothing;
      return;
    }



    if (action === "Enter") {
      commit();
    } else if (action === "Backspace") {
      backspace();
    } else if (isLetter(action)) {
      addLetter(action.toUpperCase());
    } else {
      // do nothing
    }
  }
  document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || done || isLoading) return;
    if (event.key === "Enter" && event.target.closest("a, button")) return;
    if (event.key === "Backspace" || event.key === "Enter") event.preventDefault();
    handleKeyPress(event.key);
  });
  for (const keys of ["QWERTYUIOP", "ASDFGHJKL", ["Enter", ..."ZXCVBNM", "Backspace"]]) {
    const row = document.createElement("div");
    row.className = "key-row";
    for (const key of keys) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = key === "Backspace" ? "⌫" : key;
      button.setAttribute("aria-label", key);
      if (key.length > 1) button.className = "wide";
      button.onclick = event => {
        handleKeyPress(key);
        // After a pointer tap, physical Enter should submit the current guess.
        // Keep focus for players navigating the keys with Tab and Enter.
        if (event.detail > 0) button.blur();
      };
      row.append(button);
    }
    document.getElementById("keyboard").append(row);
  }
  replay.onclick = () => location.reload();
}

// a little function to check to see if a character is alphabet letter
// this uses regex (the /[a-zA-Z]/ part) but don't worry about it
// you can learn that later and don't need it too frequently
function isLetter(letter) {
  return /^[a-zA-Z]$/.test(letter);
}

// show the loading spinner when needed
function setLoading(isLoading) {
  loadingDiv.classList.toggle("hidden", !isLoading);
}

// takes an array of letters (like ['E', 'L', 'I', 'T', 'E']) and creates
// an object out of it (like {E: 2, L: 1, T: 1}) so we can use that to
// make sure we get the correct amount of letters marked close instead
// of just wrong or correct
function makeMap(array) {
  const obj = {};
  for (let i = 0; i < array.length; i++) {
    if (obj[array[i]]) {
      obj[array[i]]++;
    } else {
      obj[array[i]] = 1;
    }
  }
  return obj;
}

init();
