/* ===========================
   App State Variables
   =========================== */
let currentSet = 'basic';              // Currently selected quiz set
let currentQuestion = 0;               // Index of the current question
let userAnswers = [];                   // Stores user's answers
let timer;                              // Timer interval reference
let timeLeft = 30 * 60;                 // 30 minutes in seconds
let quizActive = false;                 // Whether quiz is in progress
let quizSubmitted = false;              // Whether quiz has been submitted

/* ===========================
   DOM Elements
   =========================== */
const quizSelector = document.getElementById('quizSelector');       // Quiz difficulty buttons
const introScreen = document.getElementById('introScreen');         // Intro screen container
const quizContainer = document.getElementById('quizContainer');     // Main quiz container
const resultsContainer = document.getElementById('resultsContainer'); // Results container
const questionNumber = document.getElementById('questionNumber');   // Display question number
const questionElement = document.getElementById('question');        // Question text
const optionsElement = document.getElementById('options');          // Options container
const progressBar = document.getElementById('progressBar');         // Progress bar element
const prevBtn = document.getElementById('prevBtn');                 // Previous question button
const nextBtn = document.getElementById('nextBtn');                 // Next question button
const submitBtn = document.getElementById('submitBtn');             // Submit quiz button
const restartBtn = document.getElementById('restartBtn');           // Restart quiz button
const startBtn = document.getElementById('startBtn');               // Start quiz button
const timerElement = document.getElementById('timer');              // Timer display
const scoreElement = document.getElementById('score');              // Score display
const scoreDetailsElement = document.getElementById('scoreDetails');// Score details
const questionNav = document.getElementById('questionNav');         // Question navigation buttons

/* ===========================
   Initialize App
   =========================== */
function init() {
    // Quiz set selection: only works before quiz starts
    quizSelector.addEventListener('click', (e) => {
        if (e.target.classList.contains('quiz-btn') && !quizActive) {
            document.querySelectorAll('.quiz-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            currentSet = e.target.dataset.set; // Update selected quiz set
        }
    });

    // Button event listeners
    startBtn.addEventListener('click', startQuiz);
    prevBtn.addEventListener('click', showPreviousQuestion);
    nextBtn.addEventListener('click', showNextQuestion);
    submitBtn.addEventListener('click', submitQuiz);

    const restartBtn = document.getElementById("restartBtn");

    restartBtn.addEventListener("click", () => {
        location.reload(); // reloads the current page
    });

}

/* ===========================
   Start Quiz
   =========================== */
function startQuiz() {
    currentQuestion = 0; // Reset to first question
    userAnswers = Array(quizSets[currentSet].length).fill(null); // Empty answers
    timeLeft = 30 * 60;  // Reset timer
    quizActive = true;
    quizSubmitted = false;

    // Hide intro screen and show quiz container
    introScreen.style.display = 'none';
    quizContainer.classList.add('active');
    resultsContainer.classList.remove('active');

    // Only show the active quiz set button
    document.querySelectorAll('.quiz-btn').forEach(btn => {
        if (btn.dataset.set !== currentSet) btn.style.display = 'none';
        else btn.style.display = '';
    });

    updateTimerDisplay();
    startTimer();          // Start countdown
    renderQuestionNav();   // Generate question navigation buttons
    showQuestion();        // Show the first question
}

/* ===========================
   Render Question Navigation Buttons
   =========================== */
let visitedQuestions = new Set(); // Track visited questions

function renderQuestionNav() {
    questionNav.innerHTML = ''; // Clear previous buttons
    for (let i = 0; i < quizSets[currentSet].length; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1; // Question number
        btn.classList.toggle('active', i === currentQuestion); // Highlight current question
        btn.addEventListener('click', () => {
            currentQuestion = i;
            showQuestion();
        });
        questionNav.appendChild(btn);
    }
    updateQuestionNavColors(); // Update button colors based on state
}

/* ===========================
   Show Question & Options
   =========================== */
function showQuestion() {
    const question = quizSets[currentSet][currentQuestion];

    // Mark question as visited
    visitedQuestions.add(currentQuestion);

    // Display question number and text
    questionNumber.textContent = `Question ${currentQuestion + 1} of ${quizSets[currentSet].length}`;
    questionElement.textContent = question.question;

    // Render options
    optionsElement.innerHTML = '';
    question.options.forEach((option, index) => {
        const optionDiv = document.createElement('div');
        optionDiv.classList.add('option');

        if (quizSubmitted) {
            // After submit: mark correct/wrong and disable selection
            if (index === question.correct) optionDiv.classList.add('correct');
            if (userAnswers[currentQuestion] === index && index !== question.correct) optionDiv.classList.add('wrong');
            optionDiv.style.cursor = 'default';
        } else {
            // During quiz: highlight selected option
            if (userAnswers[currentQuestion] === index) optionDiv.classList.add('selected');
            optionDiv.style.cursor = 'pointer';
        }

        // Option radio input and label
        optionDiv.innerHTML = `
            <input type="radio" name="answer" id="option-${index}" value="${index}" 
                ${userAnswers[currentQuestion] === index ? 'checked' : ''} 
                ${quizSubmitted ? 'disabled' : ''}>
            <label for="option-${index}">${option}</label>
        `;

        // Click handler for selecting option
        if (!quizSubmitted) {
            optionDiv.addEventListener('click', () => {
                userAnswers[currentQuestion] = index;
                updateSelectedOption();
                updateQuestionNavColors();
            });
        }

        optionsElement.appendChild(optionDiv);
    });

    updateSelectedOption();    // Highlight selected option
    updateNavButtons();        // Enable/disable prev/next
    updateProgressBar();       // Update progress bar
    updateQuestionNavActive(); // Highlight active nav button
}

/* ===========================
   Helper Functions
   =========================== */
// Highlight selected option
function updateSelectedOption() {
    document.querySelectorAll('.option').forEach((opt, idx) => {
        if (!quizSubmitted) {
            opt.classList.toggle('selected', userAnswers[currentQuestion] === idx);
            const input = opt.querySelector('input');
            if (input) input.checked = userAnswers[currentQuestion] === idx;
        }
    });
}

// Enable/disable Previous and Next buttons
function updateNavButtons() {
    prevBtn.disabled = currentQuestion === 0;
    nextBtn.disabled = currentQuestion === quizSets[currentSet].length - 1;
}

// Update progress bar width
function updateProgressBar() {
    const progress = ((currentQuestion + 1) / quizSets[currentSet].length) * 100;
    progressBar.style.width = `${progress}%`;
}

// Update active state in question nav
function updateQuestionNavActive() {
    Array.from(questionNav.children).forEach((btn, idx) => {
        btn.classList.toggle('active', idx === currentQuestion);
    });
}

// Update question nav colors based on answers and submission
function updateQuestionNavColors() {
    Array.from(questionNav.children).forEach((btn, idx) => {
        btn.classList.remove('answered', 'unanswered', 'wrong', 'notselected');
        const userAns = userAnswers[idx];
        const correctAns = quizSets[currentSet][idx].correct;

        if (quizSubmitted) {
            if (userAns === null) btn.classList.add('notselected');
            else if (userAns === correctAns) btn.classList.add('answered');
            else btn.classList.add('wrong');
        } else {
            if (userAns !== null) btn.classList.add('answered');
            else if (visitedQuestions.has(idx)) btn.classList.add('unanswered');
            else btn.classList.add('notselected');
        }
    });
}

/* ===========================
   Question Navigation
   =========================== */
function showNextQuestion() {
    if (currentQuestion < quizSets[currentSet].length - 1) {
        currentQuestion++;
        showQuestion();
    }
}

function showPreviousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        showQuestion();
    }
}

/* ===========================
   Timer Functions
   =========================== */
function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
        if (quizActive) {
            timeLeft--;
            updateTimerDisplay();
            if (timeLeft <= 0) {
                clearInterval(timer);
                submitQuiz();
            }
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    timerElement.classList.remove('timer-warning', 'timer-danger');
    if (timeLeft <= 60) timerElement.classList.add('timer-danger'); // Last minute
    else if (timeLeft <= 300) timerElement.classList.add('timer-warning'); // Last 5 minutes
}

/* ===========================
   Submit Quiz
   =========================== */
function submitQuiz() {
    clearInterval(timer);
    quizActive = false;
    quizSubmitted = true;

    document.querySelectorAll('.quiz-btn').forEach(btn => btn.style.display = '');

    // Calculate score
    let correctCount = 0;
    userAnswers.forEach((ans, idx) => {
        if (ans === quizSets[currentSet][idx].correct) correctCount++;
    });
    const scorePercent = (correctCount / quizSets[currentSet].length) * 100;

    // Show results
    resultsContainer.classList.add('active');
    scoreElement.textContent = `${scorePercent.toFixed(1)}%`;
    scoreDetailsElement.innerHTML = `
        <p>You answered ${correctCount} out of ${quizSets[currentSet].length} questions correctly.</p>
        <p>Time taken: ${formatTime(30 * 60 - timeLeft)}</p>
    `;

    // Disable navigation and submit
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    submitBtn.disabled = true;

    updateQuestionNavColors();
    showQuestion();

    // Reset timer display
    timerElement.textContent = '00:00';
    timerElement.classList.remove('timer-warning', 'timer-danger');
}

// Format seconds to MM:SS
function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/* ===========================
   Reset Quiz
   =========================== */
function resetQuiz() {
    resultsContainer.classList.remove('active');
    introScreen.style.display = 'block';
    quizContainer.classList.remove('active');
    currentQuestion = 0;
    userAnswers = [];
    timeLeft = 30 * 60;
    quizActive = false;
    quizSubmitted = false;
    timerElement.textContent = '30:00';
    timerElement.classList.remove('timer-warning', 'timer-danger');

    document.querySelectorAll('.quiz-btn').forEach(btn => {
        btn.style.display = '';
        btn.classList.remove('active', 'answered', 'unanswered', 'wrong');
    });

    const basicBtn = document.querySelector('.quiz-btn[data-set="basic"]');
    if (basicBtn) basicBtn.classList.add('active');
    currentSet = 'basic';
}

/* ===========================
   Initialize App on DOM Ready
   =========================== */
document.addEventListener('DOMContentLoaded', init);


window.addEventListener("load", function () {
  setTimeout(() => {
    document.getElementById("loader-wrapper").classList.add("hide");
  }, 1500); // 1s ke baad fade-out start hoga
});