
  // ── Word pool ──────────────────────────────────────────────────────────────
  const WORDS = {
    easy: [
      "the quick brown fox jumps over the lazy dog",
      "she sells sea shells by the sea shore",
      "how much wood would a woodchuck chuck",
      "all good things come to those who wait",
      "a stitch in time saves nine and effort",
      "the early bird catches the worm every day",
      "actions speak louder than words in all cases",
      "practice makes perfect when done with true care",
    ],
    medium: [
      "javascript is a versatile language used for building interactive web applications and dynamic user interfaces",
      "the browser renders html css and javascript together to create the visual experience seen on screen",
      "functions in javascript can be declared with the function keyword or written as arrow functions",
      "arrays and objects are the core data structures in javascript used to store and organize data",
      "asynchronous programming in javascript uses promises and async await to handle operations over time",
      "the document object model allows javascript to access and manipulate html elements dynamically",
    ],
    hard: [
      "encapsulation polymorphism inheritance and abstraction are the four pillars of object-oriented programming paradigms",
      "closures in javascript occur when a function retains access to its lexical scope even after the outer function returns",
      "prototype-based inheritance allows objects to inherit properties and methods directly from other objects in javascript",
      "the event loop continuously checks the call stack and task queue to execute asynchronous callbacks efficiently",
      "webpack and vite are module bundlers that compile and optimize javascript files for production deployment",
      "regular expressions provide a powerful way to search match and replace patterns within strings programmatically",
    ]
  };

  // ── State ──────────────────────────────────────────────────────────────────
  let state = {
    text: '',
    chars: [],
    pos: 0,
    errors: 0,
    totalTyped: 0,
    started: false,
    finished: false,
    timer: null,
    timeLeft: 60,
    totalTime: 60,
    difficulty: 'easy',
    lastWordCount: 0,
  };

  // ── DOM refs ───────────────────────────────────────────────────────────────
  const display    = document.getElementById('text-display');
  const input      = document.getElementById('typing-input');
  const timerEl    = document.getElementById('timer-val');
  const statTimer  = document.getElementById('stat-timer');
  const wpmEl      = document.getElementById('wpm-val');
  const accEl      = document.getElementById('acc-val');
  const errEl      = document.getElementById('err-val');
  const progressEl = document.getElementById('progress-bar');
  const resultPanel= document.getElementById('result-panel');

  // ── Helpers ────────────────────────────────────────────────────────────────
  function getRandomText() {
    const pool = WORDS[state.difficulty];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function renderText() {
    display.innerHTML = state.chars.map((ch, i) => {
      let cls = 'pending';
      if (i < state.pos)      cls = state.chars[i].correct ? 'correct' : 'wrong';
      else if (i === state.pos) cls = 'current';
      return `<span class="char ${cls}">${ch.char === ' ' ? '&nbsp;' : ch.char}</span>`;
    }).join('');
  }

  function updateStats() {
    const elapsed = (state.totalTime - state.timeLeft) || 1;
    const minutes = elapsed / 60;
    const words = state.pos / 5;
    const wpm = Math.round(words / minutes) || 0;
    const acc = state.totalTyped
      ? Math.round(((state.totalTyped - state.errors) / state.totalTyped) * 100)
      : 100;
    wpmEl.textContent = wpm;
    accEl.textContent = acc;
    errEl.textContent = state.errors;
    progressEl.style.width = `${(state.pos / state.chars.length) * 100}%`;
  }

  function startTimer() {
    state.timer = setInterval(() => {
      state.timeLeft--;
      timerEl.textContent = state.timeLeft;
      if (state.timeLeft <= 10) statTimer.classList.add('warn');
      updateStats();
      if (state.timeLeft <= 0) finishTest();
    }, 1000);
  }

  function finishTest() {
    clearInterval(state.timer);
    state.finished = true;
    input.disabled = true;

    // Show result
    const elapsed = state.totalTime;
    const minutes = elapsed / 60;
    const wpm = Math.round((state.pos / 5) / minutes);
    const acc = state.totalTyped
      ? Math.round(((state.totalTyped - state.errors) / state.totalTyped) * 100)
      : 100;

    document.getElementById('r-wpm').textContent   = wpm;
    document.getElementById('r-acc').textContent   = acc + '%';
    document.getElementById('r-chars').textContent = state.pos;
    document.getElementById('r-err').textContent   = state.errors;

    const grades = [
      [100, '🚀 Legendary! You type faster than most professionals.'],
      [80,  '⚡ Excellent! You\'re well above average.'],
      [60,  '✅ Good job! Solid typing speed.'],
      [40,  '📈 Not bad! Keep practicing to improve.'],
      [0,   '💪 Keep going! Everyone starts somewhere.'],
    ];
    const g = grades.find(([min]) => wpm >= min);
    document.getElementById('r-grade').innerHTML = `<strong>${g[1]}</strong>`;

    resultPanel.classList.add('show');
  }

  function initTest(newText = false) {
    clearInterval(state.timer);
    statTimer.classList.remove('warn');
    resultPanel.classList.remove('show');

    const text = newText || getRandomText();
    state = {
      ...state,
      text,
      chars: text.split('').map(c => ({ char: c, correct: null })),
      pos: 0,
      errors: 0,
      totalTyped: 0,
      started: false,
      finished: false,
      timer: null,
      timeLeft: state.totalTime,
    };

    timerEl.textContent = state.totalTime;
    wpmEl.textContent = '0';
    accEl.textContent = '100';
    errEl.textContent = '0';
    progressEl.style.width = '0%';
    input.value = '';
    input.disabled = false;
    input.focus();
    renderText();
  }

  // ── Input handler ──────────────────────────────────────────────────────────
  input.addEventListener('input', e => {
    if (state.finished) return;

    if (!state.started) {
      state.started = true;
      startTimer();
    }

    const typed = input.value;
    const lastChar = typed[typed.length - 1];

    if (!lastChar) {
      // Backspace: don't penalize, just move back
      if (state.pos > 0) state.pos--;
      input.value = '';
      renderText();
      return;
    }

    // Process one character at a time
    input.value = ''; // clear for next char
    if (state.pos >= state.chars.length) return;

    const expected = state.chars[state.pos].char;
    const isCorrect = lastChar === expected;

    state.chars[state.pos].correct = isCorrect;
    if (!isCorrect) state.errors++;
    state.totalTyped++;
    state.pos++;

    // Auto-load more text if near end
    if (state.pos >= state.chars.length - 5) {
      const extra = ' ' + getRandomText();
      state.text += extra;
      const newChars = extra.split('').map(c => ({ char: c, correct: null }));
      state.chars.push(...newChars);
    }

    renderText();
    updateStats();
  });

  // Prevent paste
  input.addEventListener('paste', e => e.preventDefault());

  // ── Buttons ────────────────────────────────────────────────────────────────
  document.getElementById('btn-restart').addEventListener('click', () => initTest());
  document.getElementById('btn-new').addEventListener('click', () => initTest(getRandomText()));
  document.getElementById('btn-try-again').addEventListener('click', () => initTest());

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const t = parseInt(btn.dataset.time);
      state.totalTime = t;
      state.difficulty = t === 15 ? 'hard' : t === 30 ? 'medium' : 'easy';
      initTest();
    });
  });

  // ── Init ───────────────────────────────────────────────────────────────────
  initTest();
