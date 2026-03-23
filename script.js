// DOM elements
const startScreen = document.getElementById("start-screen");
const loadingScreen = document.getElementById("loading-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const startButton = document.getElementById("start-btn");
const questionText = document.getElementById("question-text");
const answersContainer = document.getElementById("answers-container");
const currentQuestionSpan = document.getElementById("current-question");
const totalQuestionsSpan = document.getElementById("total-questions");
const scoreSpan = document.getElementById("score");
const finalScoreSpan = document.getElementById("final-score");
const maxScoreSpan = document.getElementById("max-score");
const resultMessage = document.getElementById("result-message");
const restartButton = document.getElementById("restart-btn");
const progressBar = document.getElementById("progress");
const timerSpan = document.getElementById("timer");
const highScoreSpan = document.getElementById("high-score");
const answerReview = document.getElementById("answer-review");

// Selectors
const categorySelect = document.getElementById("category");
const difficultySelect = document.getElementById("difficulty");
const amountSelect = document.getElementById("amount");

// Fallback local questions
const allQuestions = [
  {
    question: "What is the capital of France?",
    answers: [
      { text: "London", correct: false },
      { text: "Berlin", correct: false },
      { text: "Paris", correct: true },
      { text: "Madrid", correct: false },
    ],
  },
  {
    question: "Which planet is known as the Red Planet?",
    answers: [
      { text: "Venus", correct: false },
      { text: "Mars", correct: true },
      { text: "Jupiter", correct: false },
      { text: "Saturn", correct: false },
    ],
  },
  {
    question: "What is the largest ocean on Earth?",
    answers: [
      { text: "Atlantic Ocean", correct: false },
      { text: "Indian Ocean", correct: false },
      { text: "Arctic Ocean", correct: false },
      { text: "Pacific Ocean", correct: true },
    ],
  },
  {
    question: "Which of these is NOT a programming language?",
    answers: [
      { text: "Java", correct: false },
      { text: "Python", correct: false },
      { text: "Banana", correct: true },
      { text: "JavaScript", correct: false },
    ],
  },
  {
    question: "What is the chemical symbol for gold?",
    answers: [
      { text: "Go", correct: false },
      { text: "Gd", correct: false },
      { text: "Au", correct: true },
      { text: "Ag", correct: false },
    ],
  },
];

// Quiz state
let quizQuestions = [];
let currenQuestionIndex = 0;
let score = 0;
let answersDisabled = false;
let timerInterval = null;
let timeLeft = 15;
let highScore = 0;
let reviewData = []; // stores question + user answer for review

// Event listeners
startButton.addEventListener("click", startQuiz);
restartButton.addEventListener("click", restartQuiz);

// ─── Start Quiz ───────────────────────────────────────────
async function startQuiz() {
  currenQuestionIndex = 0;
  score = 0;
  reviewData = [];
  scoreSpan.textContent = score;

  // Show loading screen
  startScreen.classList.remove("active");

  // Fetch questions
  quizQuestions = await fetchQuestions();

  // Switch to quiz screen
  quizScreen.classList.add("active");

  totalQuestionsSpan.textContent = quizQuestions.length;
  maxScoreSpan.textContent = quizQuestions.length;

  showQuestion();
}

// ─── Fetch Questions ──────────────────────────────────────
async function fetchQuestions() {
  const category = categorySelect.value;
  const difficulty = difficultySelect.value;
  const amount = amountSelect.value;

  // Build URL based on selections
  let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
  if (category) url += `&category=${category}`;
  if (difficulty) url += `&difficulty=${difficulty}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.response_code !== 0) {
      console.warn("API error code:", data.response_code);
      return getRandomQuestions(allQuestions, 5);
    }

    return data.results.map((q) => {
      const answers = [
        ...q.incorrect_answers.map((a) => ({
          text: decodeHTML(a),
          correct: false,
        })),
        {
          text: decodeHTML(q.correct_answer),
          correct: true,
        },
      ];
      answers.sort(() => Math.random() - 0.5);
      return {
        question: decodeHTML(q.question),
        answers: answers,
      };
    });
  } catch (error) {
    console.error("API failed, using local questions");
    return getRandomQuestions(allQuestions, 5);
  }
}

// ─── Show Question ────────────────────────────────────────
function showQuestion() {
  answersDisabled = false;
  const currQuestion = quizQuestions[currenQuestionIndex];
  currentQuestionSpan.textContent = currenQuestionIndex + 1;

  const progressPercent = (currenQuestionIndex / quizQuestions.length) * 100;
  progressBar.style.width = progressPercent + "%";

  questionText.textContent = currQuestion.question;
  answersContainer.innerHTML = "";

  currQuestion.answers.forEach((answer) => {
    const button = document.createElement("button");
    button.textContent = answer.text;
    button.classList.add("answer-btn");
    button.dataset.correct = answer.correct;
    button.addEventListener("click", selectAnswer);
    answersContainer.appendChild(button);
  });

  // Start timer
  startTimer();
}

// ─── Timer ────────────────────────────────────────────────
function startTimer() {
  clearInterval(timerInterval);
  timeLeft = 15;
  timerSpan.textContent = timeLeft;

  timerInterval = setInterval(() => {
    timeLeft--;
    timerSpan.textContent = timeLeft;

    // Turn red when under 5 seconds
    if (timeLeft <= 5) {
      timerSpan.style.color = "white";
    } else {
      timerSpan.style.color = "white";
    }

    // Time's up — auto move to next
    if (timeLeft === 0) {
      clearInterval(timerInterval);
      answersDisabled = true;

      // Highlight correct answer
      Array.from(answersContainer.children).forEach((button) => {
        if (button.dataset.correct === "true") {
          button.classList.add("correct");
        }
      });

      // Save as wrong in review
      reviewData.push({
        question: quizQuestions[currenQuestionIndex].question,
        yourAnswer: "Time's up!",
        correctAnswer: quizQuestions[currenQuestionIndex].answers.find(
          (a) => a.correct,
        ).text,
        isCorrect: false,
      });

      setTimeout(() => {
        currenQuestionIndex++;
        if (currenQuestionIndex < quizQuestions.length) {
          showQuestion();
        } else {
          showResults();
        }
      }, 1000);
    }
  }, 1000);
}

// ─── Select Answer ────────────────────────────────────────
function selectAnswer(event) {
  if (answersDisabled) return;
  answersDisabled = true;
  clearInterval(timerInterval);

  const selectedButton = event.target;
  const isCorrect = selectedButton.dataset.correct === "true";

  // Highlight correct and incorrect
  Array.from(answersContainer.children).forEach((button) => {
    if (button.dataset.correct === "true") {
      button.classList.add("correct");
    } else if (button === selectedButton) {
      button.classList.add("incorrect");
    }
  });

  if (isCorrect) {
    score++;
    scoreSpan.textContent = score;
  }

  // Save for review
  reviewData.push({
    question: quizQuestions[currenQuestionIndex].question,
    yourAnswer: selectedButton.textContent,
    correctAnswer: quizQuestions[currenQuestionIndex].answers.find(
      (a) => a.correct,
    ).text,
    isCorrect: isCorrect,
  });

  setTimeout(() => {
    currenQuestionIndex++;
    if (currenQuestionIndex < quizQuestions.length) {
      showQuestion();
    } else {
      showResults();
    }
  }, 1000);
}

// ─── Show Results ─────────────────────────────────────────
function showResults() {
  clearInterval(timerInterval);
  quizScreen.classList.remove("active");
  resultScreen.classList.add("active");
  finalScoreSpan.textContent = score;

  const percentage = (score / quizQuestions.length) * 100;
  if (percentage === 100) {
    resultMessage.textContent = "Great Job!";
  } else if (percentage >= 80) {
    resultMessage.textContent = "Good Job , Keep Trying!";
  } else if (percentage >= 60) {
    resultMessage.textContent = "Good Keep it up!";
  } else {
    resultMessage.textContent = "Needs improvement!";
  }

  // Update high score
  if (score > highScore) {
    highScore = score;
    highScoreSpan.textContent = highScore;
  }

  // Show answer review
  showReview();
}

// ─── Answer Review ────────────────────────────────────────
function showReview() {
  answerReview.innerHTML =
    "<h3 style='margin-bottom:12px; color:#534ab7;'>Review</h3>";

  reviewData.forEach((item, index) => {
    const div = document.createElement("div");
    div.style.cssText = `
            text-align: left;
            padding: 12px;
            margin-bottom: 10px;
            border-radius: 10px;
            background: ${item.isCorrect ? "#eaf3de" : "#fcebeb"};
            border: 2px solid ${item.isCorrect ? "#97c459" : "#f09595"};
        `;
    div.innerHTML = `
            <p style="font-weight:600; color:#26215c; margin-bottom:6px;">
                Q${index + 1}: ${item.question}
            </p>
            <p style="font-size:0.9rem; color:${item.isCorrect ? "#27500a" : "#791f1f"};">
                Your answer: ${item.yourAnswer}
            </p>
            ${
              !item.isCorrect
                ? `
            <p style="font-size:0.9rem; color:#27500a;">
                Correct answer: ${item.correctAnswer}
            </p>`
                : ""
            }
        `;
    answerReview.appendChild(div);
  });
}

// ─── Restart ──────────────────────────────────────────────
function restartQuiz() {
  resultScreen.classList.remove("active");
  startScreen.classList.add("active");
}

// ─── Helpers ──────────────────────────────────────────────
function decodeHTML(text) {
  const div = document.createElement("div");
  div.innerHTML = text;
  return div.textContent;
}

function getRandomQuestions(questions, count) {
  return [...questions].sort(() => Math.random() - 0.5).slice(0, count);
}
