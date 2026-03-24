// ── Config ────────────────────────────────────────────────────────────────────
const API_BASE = "http://localhost:8000"; // Change to your backend URL in production

// ── State ─────────────────────────────────────────────────────────────────────
let state = {
  topics: [],
  questions: [],        // questions for current topic
  currentTopic: null,
  currentIdx: 0,
  isFlipped: false,
  isLoadingFeedback: false,
  stats: { done: 0, good: 0, weak: 0, streak: 0 },
};

// ── DOM refs ──────────────────────────────────────────────────────────────────
const cardEl         = document.getElementById("card");
const cardQEl        = document.getElementById("card-q");
const cardAEl        = document.getElementById("card-a");
const flipBtn        = document.getElementById("flip-btn");
const topicBadge     = document.getElementById("topic-badge");
const topicNav       = document.getElementById("topic-nav");
const userAnswerEl   = document.getElementById("user-answer");
const feedbackPanel  = document.getElementById("feedback-panel");
const feedbackText   = document.getElementById("feedback-text");
const feedbackBtnTxt = document.getElementById("feedback-btn-text");
const btnGood        = document.getElementById("btn-good");
const btnWeak        = document.getElementById("btn-weak");
const statDone       = document.getElementById("stat-done");
const statGood       = document.getElementById("stat-good");
const statWeak       = document.getElementById("stat-weak");
const statStreak     = document.getElementById("stat-streak");
const progressFill   = document.getElementById("progress-fill");
const progressLabel  = document.getElementById("progress-label");

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  try {
    const res = await fetch(`${API_BASE}/topics`);
    const data = await res.json();
    state.topics = data.topics;
    renderTopicNav();
    // Auto-select first topic
    if (state.topics.length) selectTopic(state.topics[0]);
  } catch (err) {
    cardQEl.textContent = "⚠ Cannot connect to backend. Make sure the FastAPI server is running on " + API_BASE;
    console.error("Init error:", err);
  }
}

// ── Topic Nav ─────────────────────────────────────────────────────────────────
function renderTopicNav() {
  topicNav.innerHTML = "";
  state.topics.forEach((topic) => {
    const btn = document.createElement("button");
    btn.className = "topic-item";
    btn.innerHTML = `<span class="t-dot"></span>${topic}`;
    btn.addEventListener("click", () => selectTopic(topic));
    btn.dataset.topic = topic;
    topicNav.appendChild(btn);
  });
}

async function selectTopic(topic) {
  state.currentTopic = topic;
  state.currentIdx = 0;
  state.isFlipped = false;

  // Highlight active topic
  document.querySelectorAll(".topic-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.topic === topic);
  });

  topicBadge.textContent = topic;

  // Fetch questions from backend
  try {
    const res = await fetch(`${API_BASE}/questions/${encodeURIComponent(topic)}`);
    const data = await res.json();
    state.questions = data.questions;
    renderCard();
  } catch (err) {
    cardQEl.textContent = "Failed to load questions. Check your connection.";
    console.error("selectTopic error:", err);
  }
}

// ── Card Rendering ────────────────────────────────────────────────────────────
function renderCard() {
  if (!state.questions.length) return;

  const q = state.questions[state.currentIdx % state.questions.length];
  cardQEl.textContent = q.q;
  cardAEl.textContent = q.a;

  // Reset flip
  cardEl.classList.remove("flipped");
  state.isFlipped = false;

  // Reset feedback
  feedbackPanel.classList.remove("visible");
  feedbackText.textContent = "";
  userAnswerEl.value = "";
  btnGood.disabled = true;
  btnWeak.disabled = true;
  state.isLoadingFeedback = false;
  feedbackBtnTxt.textContent = "Get AI feedback";

  updateProgress();
}

function flipCard() {
  if (state.isLoadingFeedback) return;
  state.isFlipped = !state.isFlipped;
  cardEl.classList.toggle("flipped", state.isFlipped);
  btnGood.disabled = !state.isFlipped;
  btnWeak.disabled = !state.isFlipped;
}

// ── Navigation ────────────────────────────────────────────────────────────────
function nextCard() {
  state.currentIdx++;
  state.stats.done++;
  updateStats();
  renderCard();
}

function markResult(result) {
  if (result === "good") {
    state.stats.good++;
    state.stats.streak++;
  } else {
    state.stats.weak++;
    state.stats.streak = 0;
  }
  updateStats();
  nextCard();
}

// ── Stats & Progress ──────────────────────────────────────────────────────────
function updateStats() {
  statDone.textContent   = state.stats.done;
  statGood.textContent   = state.stats.good;
  statWeak.textContent   = state.stats.weak;
  statStreak.textContent = state.stats.streak;
}

function updateProgress() {
  const total = state.questions.length;
  if (!total) return;
  const current = state.currentIdx % total;
  const pct = Math.round((current / total) * 100);
  progressFill.style.width = pct + "%";
  progressLabel.textContent = `${current} / ${total}`;
}

// ── AI Feedback ───────────────────────────────────────────────────────────────
async function getFeedback() {
  const answer = userAnswerEl.value.trim();
  if (!answer) {
    userAnswerEl.focus();
    userAnswerEl.style.borderColor = "var(--bad)";
    setTimeout(() => (userAnswerEl.style.borderColor = ""), 1000);
    return;
  }
  if (state.isLoadingFeedback) return;

  const q = state.questions[state.currentIdx % state.questions.length];

  state.isLoadingFeedback = true;
  feedbackBtnTxt.innerHTML = `Analyzing<span class="dot">.</span><span class="dot">.</span><span class="dot">.</span>`;
  feedbackPanel.classList.add("visible");
  feedbackText.innerHTML = `<span class="dot">.</span><span class="dot">.</span><span class="dot">.</span>`;

  try {
    const res = await fetch(`${API_BASE}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: state.currentTopic,
        question: q.q,
        user_answer: answer,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Server error");
    }

    const data = await res.json();
    feedbackText.textContent = data.feedback;
    btnGood.disabled = false;
    btnWeak.disabled = false;
  } catch (err) {
    feedbackText.textContent = "Error: " + err.message;
  } finally {
    state.isLoadingFeedback = false;
    feedbackBtnTxt.textContent = "Get AI feedback";
  }
}

// ── Start ─────────────────────────────────────────────────────────────────────
init();
