// DOM elements
const startScreen = document.getElementById("start-screen");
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
// Quiz questions
let quizQuestions = [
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
// quiz state vars
let currenQuestionIndex = 0;
let score = 0;
let answersDisabled = false;

totalQuestionsSpan.textContent = quizQuestions.length;
maxScoreSpan.textContent = quizQuestions.length;
//  event listeners
startButton.addEventListener("click", startQuiz);
restartButton.addEventListener("click", restartQuiz);
async function startQuiz() {
  currenQuestionIndex = 0;
  score = 0;
  scoreSpan.textContent = score;

  // Show loading state
  startScreen.classList.remove("active");
  quizScreen.classList.add("active");
  questionText.textContent = "Loading questions...";
  answersContainer.innerHTML = "";

  // Fetch from API
  quizQuestions = await fetchQuestions();

  // Update totals
  totalQuestionsSpan.textContent = quizQuestions.length;
  maxScoreSpan.textContent = quizQuestions.length;

  showQuestion();
}
async function fetchQuestions() {
  try {
    const response = await fetch(
      "https://opentdb.com/api.php?amount=7&type=multiple",
    );
    const data = await response.json();

    // Convert API format to your format
    return data.results.map((q) => {
      // Combine correct + incorrect answers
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

      // Shuffle answers so correct isn't always last
      answers.sort(() => Math.random() - 0.5);

      return {
        question: decodeHTML(q.question),
        answers: answers,
      };
    });
  } catch (error) {
    console.error("Failed to fetch questions:", error);
    // Fallback to local questions if API fails
    return getRandomQuestions(allQuestions, 7);
  }
}

// API returns HTML encoded text like &quot; — this fixes it
function decodeHTML(text) {
  const div = document.createElement("div");
  div.innerHTML = text;
  return div.textContent;
}
function showQuestion() {
  // reset state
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
    // what is dataset?
    button.dataset.correct = answer.correct;

    button.addEventListener("click", selectAnswer);
    answersContainer.appendChild(button);
  });
}
function selectAnswer(event) {
  // optimization check
  if (answersDisabled) return;
  answersDisabled = true;
  const selectedButton = event.target;
  const isCorrect = selectedButton.dataset.correct == "true";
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
  setTimeout(() => {
    currenQuestionIndex++;
    if (currenQuestionIndex < quizQuestions.length) {
      showQuestion();
    } else showResults();
  }, 1000);
}
function showResults() {
  quizScreen.classList.remove("active");
  resultScreen.classList.add("active");
  finalScoreSpan.textContent = score;
  const percentage = (score / quizQuestions.length) * 100;
  if (percentage === 100) {
    resultMessage.textContent = "Topper BC!";
  } else if (percentage >= 80) {
    resultMessage.textContent = "Thik hai aur koshishh karr!";
  } else if (percentage >= 60) {
    resultMessage.textContent = "Abhi aur mehnat kr laadle!";
  } else {
    resultMessage.textContent = "Bkl Bihariii!";
  }
}
function restartQuiz() {
  console.log("quiz re-started");
  resultScreen.classList.remove("active");
  startQuiz();
}
