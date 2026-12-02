/**
 * app.js
 * Front-end logic for Triviabook. Calls the /triviabook API with fetch
 * and renders the results into the page.
 */

"use strict";

const API_BASE = "/triviabook";

// Id of the random question currently on screen.
let currentQuestionId = null;

/**
 * Sends a request and returns { ok, data } with the parsed JSON body.
 * @param {string} url
 * @param {object} [options]
 */
async function request(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  return { ok: response.ok, data };
}

/**
 * Sends a JSON POST request.
 * @param {string} url
 * @param {object} body
 */
function postJson(url, body) {
  return request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

/**
 * Renders a list of question objects into a <ul>.
 * @param {HTMLElement} listEl
 * @param {object[]} questions
 */
function renderQuestions(listEl, questions) {
  listEl.innerHTML = "";
  if (questions.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No questions found.";
    listEl.appendChild(li);
    return;
  }
  questions.forEach((q) => {
    const li = document.createElement("li");
    li.textContent = `[${q.difficulty}] ${q.question} — ${q.answer}`;
    listEl.appendChild(li);
  });
}

/** Loads a random question (without its answer). */
async function loadRandomQuestion() {
  const { ok, data } = await request(`${API_BASE}/random`);
  const card = document.getElementById("random-question");
  card.classList.remove("hidden");
  document.getElementById("answer-result").textContent = "";
  document.getElementById("guess-input").value = "";

  if (!ok) {
    document.getElementById("random-text").textContent = data.error;
    return;
  }
  currentQuestionId = data.id;
  document.getElementById("random-meta").textContent = `${data.topic} · ${data.difficulty}`;
  document.getElementById("random-text").textContent = data.question;
}

/** Submits the guess for the current random question. */
async function checkAnswer(event) {
  event.preventDefault();
  const guess = document.getElementById("guess-input").value;
  const resultEl = document.getElementById("answer-result");
  const { ok, data } = await postJson(`${API_BASE}/answer`, { id: currentQuestionId, guess });

  if (!ok) {
    resultEl.className = "error";
    resultEl.textContent = data.error;
    return;
  }
  resultEl.className = data.correct ? "correct" : "incorrect";
  resultEl.textContent = data.correct
    ? `Correct! The answer is ${data.answer}.`
    : `Not quite. The answer is ${data.answer}.`;
}

/** Loads all topics into the topic list. Clicking one searches it. */
async function loadTopics() {
  const { data } = await request(`${API_BASE}/topics`);
  const list = document.getElementById("topic-list");
  list.innerHTML = "";
  data.forEach((topic) => {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = topic;
    link.addEventListener("click", () => {
      document.getElementById("search-topic").value = topic;
      searchTopic();
    });
    li.appendChild(link);
    list.appendChild(li);
  });
}

/** Searches a topic using the optional difficulty and limit filters. */
async function searchTopic(event) {
  if (event) {
    event.preventDefault();
  }
  const topic = document.getElementById("search-topic").value.trim();
  const difficulty = document.getElementById("search-difficulty").value;
  const limit = document.getElementById("search-limit").value;

  const params = new URLSearchParams();
  if (difficulty) params.set("difficulty", difficulty);
  if (limit) params.set("limit", limit);
  const query = params.toString() ? `?${params}` : "";

  const errorEl = document.getElementById("search-error");
  const resultsEl = document.getElementById("search-results");
  const { ok, data } = await request(`${API_BASE}/topic/${encodeURIComponent(topic)}${query}`);

  if (!ok) {
    errorEl.textContent = data.error;
    resultsEl.innerHTML = "";
    return;
  }
  errorEl.textContent = "";
  renderQuestions(resultsEl, data);
}

/** Adds a new question and shows the updated list for its topic. */
async function addQuestion(event) {
  event.preventDefault();
  const form = event.target;
  const body = Object.fromEntries(new FormData(form));
  const messageEl = document.getElementById("add-message");
  const { ok, data } = await postJson(`${API_BASE}/question/add`, body);

  if (!ok) {
    messageEl.className = "error";
    messageEl.textContent = data.error;
    return;
  }
  messageEl.className = "correct";
  messageEl.textContent = `Question added to '${body.topic.trim().toLowerCase()}'.`;
  renderQuestions(document.getElementById("add-results"), data);
  form.reset();
  loadTopics();
}

document.getElementById("random-btn").addEventListener("click", loadRandomQuestion);
document.getElementById("answer-form").addEventListener("submit", checkAnswer);
document.getElementById("search-form").addEventListener("submit", searchTopic);
document.getElementById("add-form").addEventListener("submit", addQuestion);

loadTopics();
