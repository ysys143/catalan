/* ============================================================
 *  quizEngine.js  -  Quiz / Exercise engine for the Barcelona Language App
 *  Depends on: utils.js (levenshtein, normalizeAnswer, accentInsensitiveCompare,
 *              escapeHtml, isKorean, stripAccents)
 *              progress.js (ProgressManager) - optional, for recording
 *  Exposes: window.QuizEngine
 * ============================================================ */

(function (global) {
  'use strict';

  /* Catalan & Spanish special characters the learner might need */
  var SPECIAL_CHARS = [
    'a\u0300', 'e\u0300', 'e\u0301', 'i\u0301', 'i\u0308', 'o\u0300', 'o\u0301', 'u\u0301', 'u\u0308',
    '\u00E7', '\u00F1', 'l\u00B7l',
    '\u00C0', '\u00C8', '\u00C9', '\u00CD', '\u00CF', '\u00D2', '\u00D3', '\u00DA', '\u00DC',
    '\u00C7', '\u00D1',
    '\u00BF', '\u00A1'
  ];

  /* Resolve combined forms to precomposed characters for display */
  var CHAR_DISPLAY = [
    '\u00E0', '\u00E8', '\u00E9', '\u00ED', '\u00EF', '\u00F2', '\u00F3', '\u00FA', '\u00FC',
    '\u00E7', '\u00F1', 'l\u00B7l',
    '\u00C0', '\u00C8', '\u00C9', '\u00CD', '\u00CF', '\u00D2', '\u00D3', '\u00DA', '\u00DC',
    '\u00C7', '\u00D1',
    '\u00BF', '\u00A1'
  ];

  /* Points awarded per exercise type (defaults) */
  var DEFAULT_POINTS = 10;

  /* ----------------------------------------------------------
   *  Constructor
   *  @param {Array}       exercises    - array of exercise objects
   *  @param {HTMLElement}  container    - DOM element for rendering
   *  @param {object}      [options]    - optional overrides
   * ---------------------------------------------------------- */
  function QuizEngine(exercises, container, options) {
    if (!Array.isArray(exercises) || exercises.length === 0) {
      throw new Error('\uC5F0\uC2B5\uBB38\uC81C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.');
    }
    if (!container) {
      throw new Error('\uB80C\uB354\uB9C1 \uB300\uC0C1 \uC694\uC18C\uAC00 \uC9C0\uC815\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.');
    }

    this.exercises = exercises;
    this.container = container;
    this.options = options || {};

    this.currentIndex = 0;
    this.results = [];          // {exercise, userAnswer, result}
    this.totalScore = 0;
    this.maxScore = 0;
    this.hintUsed = false;

    // Calculate maximum possible score
    for (var i = 0; i < exercises.length; i++) {
      this.maxScore += (exercises[i].points || DEFAULT_POINTS);
    }
  }

  /* ----------------------------------------------------------
   *  start()
   * ---------------------------------------------------------- */
  QuizEngine.prototype.start = function () {
    this.currentIndex = 0;
    this.results = [];
    this.totalScore = 0;
    this.hintUsed = false;
    this.showExercise(0);
  };

  /* ----------------------------------------------------------
   *  showExercise(index)
   * ---------------------------------------------------------- */
  QuizEngine.prototype.showExercise = function (index) {
    if (index < 0 || index >= this.exercises.length) {
      this.showSummary();
      return;
    }

    this.currentIndex = index;
    this.hintUsed = false;
    var exercise = this.exercises[index];

    // Normalize exercise keys
    if (exercise.question && !exercise.prompt) {
      exercise.prompt = exercise.question;
    }
    if (exercise.context && !exercise.sentence) {
      exercise.sentence = exercise.context;
    }

    // Progress header
    var progressHtml =
      '<div class="quiz-progress">' +
        '<span class="quiz-counter">' +
          '\uBB38\uC81C ' + (index + 1) + ' / ' + this.exercises.length +
        '</span>' +
        '<div class="quiz-progress-bar">' +
          '<div class="quiz-progress-fill" style="width:' +
            Math.round(((index) / this.exercises.length) * 100) + '%"></div>' +
        '</div>' +
        '<span class="quiz-score">\uC810\uC218: ' + this.totalScore + '</span>' +
      '</div>';

    var bodyHtml = '';

    switch (exercise.type) {
      case 'translation':
        bodyHtml = this.renderTranslation(exercise);
        break;
      case 'multiple-choice':
      case 'multiple_choice':
      case 'multipleChoice':
        bodyHtml = this.renderMultipleChoice(exercise);
        break;
      case 'fill-blank':
      case 'fill_blank':
      case 'fillBlank':
        bodyHtml = this.renderFillBlank(exercise);
        break;
      default:
        bodyHtml = '<p class="error">\uC54C \uC218 \uC5C6\uB294 \uBB38\uC81C \uC720\uD615: ' + escapeHtml(exercise.type) + '</p>';
    }

    this.container.innerHTML = progressHtml + '<div class="quiz-body">' + bodyHtml + '</div>';

    this._bindEvents(exercise);
  };

  /* ----------------------------------------------------------
   *  renderTranslation(exercise) -> HTML string
   *  Korean prompt + text input + special char buttons + submit
   * ---------------------------------------------------------- */
  QuizEngine.prototype.renderTranslation = function (exercise) {
    var html = '';

    html += '<div class="exercise-card">';
    html +=   '<p class="exercise-type-label">\uBC88\uC5ED</p>';
    html +=   '<p class="exercise-prompt">' + escapeHtml(exercise.prompt) + '</p>';

    if (exercise.context) {
      html += '<p class="exercise-context">' + escapeHtml(exercise.context) + '</p>';
    }

    html += _renderSpecialChars();

    html +=   '<input type="text" class="answer-input" id="answer-input" ' +
              'placeholder="\uB2F5\uC744 \uC785\uB825\uD558\uC138\uC694..." autocomplete="off" autocapitalize="off" spellcheck="false">';

    html +=   '<div class="exercise-actions">';
    if (exercise.hint) {
      html += '<button type="button" class="btn btn-hint" id="btn-hint">\uD78C\uD2B8 \uBCF4\uAE30 (-2\uC810)</button>';
    }
    html +=   '<button type="button" class="btn btn-primary" id="btn-submit">\uD655\uC778</button>';
    html +=   '</div>';

    html +=   '<div class="hint-area" id="hint-area" style="display:none;"></div>';
    html +=   '<div class="feedback-area" id="feedback-area"></div>';
    html += '</div>';

    return html;
  };

  /* ----------------------------------------------------------
   *  renderMultipleChoice(exercise) -> HTML string
   * ---------------------------------------------------------- */
  QuizEngine.prototype.renderMultipleChoice = function (exercise) {
    var html = '';
    var options = exercise.options || [];

    html += '<div class="exercise-card">';
    html +=   '<p class="exercise-type-label">\uAC1D\uAD00\uC2DD</p>';
    html +=   '<p class="exercise-prompt">' + escapeHtml(exercise.prompt) + '</p>';

    if (exercise.context) {
      html += '<p class="exercise-context">' + escapeHtml(exercise.context) + '</p>';
    }

    html +=   '<div class="mc-options">';
    for (var i = 0; i < options.length; i++) {
      html += '<button type="button" class="btn btn-option mc-option" data-index="' + i + '">' +
              escapeHtml(options[i]) +
              '</button>';
    }
    html +=   '</div>';

    if (exercise.hint) {
      html += '<div class="exercise-actions">';
      html += '<button type="button" class="btn btn-hint" id="btn-hint">\uD78C\uD2B8 \uBCF4\uAE30 (-2\uC810)</button>';
      html += '</div>';
    }

    html +=   '<div class="hint-area" id="hint-area" style="display:none;"></div>';
    html +=   '<div class="feedback-area" id="feedback-area"></div>';
    html += '</div>';

    return html;
  };

  /* ----------------------------------------------------------
   *  renderFillBlank(exercise) -> HTML string
   * ---------------------------------------------------------- */
  QuizEngine.prototype.renderFillBlank = function (exercise) {
    var html = '';

    // Build the sentence with a visual blank
    var sentence = exercise.sentence || exercise.prompt || '';
    var displaySentence = sentence.replace(/_{2,}|___+|\[\.\.\.\]|\(\.\.\.\)/g,
      '<span class="blank-marker">______</span>');

    html += '<div class="exercise-card">';
    html +=   '<p class="exercise-type-label">\uBE48\uCE78 \uCC44\uC6B0\uAE30</p>';

    if (exercise.prompt && exercise.sentence) {
      html += '<p class="exercise-prompt">' + escapeHtml(exercise.prompt) + '</p>';
    }

    html +=   '<p class="exercise-sentence">' + displaySentence + '</p>';

    html += _renderSpecialChars();

    html +=   '<input type="text" class="answer-input" id="answer-input" ' +
              'placeholder="\uBE48\uCE78\uC5D0 \uB4E4\uC5B4\uAC08 \uB2E8\uC5B4\uB97C \uC785\uB825\uD558\uC138\uC694..." autocomplete="off" autocapitalize="off" spellcheck="false">';

    html +=   '<div class="exercise-actions">';
    if (exercise.hint) {
      html += '<button type="button" class="btn btn-hint" id="btn-hint">\uD78C\uD2B8 \uBCF4\uAE30 (-2\uC810)</button>';
    }
    html +=   '<button type="button" class="btn btn-primary" id="btn-submit">\uD655\uC778</button>';
    html +=   '</div>';

    html +=   '<div class="hint-area" id="hint-area" style="display:none;"></div>';
    html +=   '<div class="feedback-area" id="feedback-area"></div>';
    html += '</div>';

    return html;
  };

  /* ----------------------------------------------------------
   *  _renderSpecialChars() -> HTML string
   * ---------------------------------------------------------- */
  function _renderSpecialChars() {
    var html = '<div class="special-chars">';
    for (var i = 0; i < CHAR_DISPLAY.length; i++) {
      html += '<button type="button" class="char-btn" data-char="' +
              escapeHtml(CHAR_DISPLAY[i]) + '">' + escapeHtml(CHAR_DISPLAY[i]) + '</button>';
    }
    html += '</div>';
    return html;
  }

  /* ----------------------------------------------------------
   *  _bindEvents(exercise)
   *  Wires up buttons and keyboard events after render.
   * ---------------------------------------------------------- */
  QuizEngine.prototype._bindEvents = function (exercise) {
    var self = this;

    // Special character buttons -> insert at cursor
    var charBtns = this.container.querySelectorAll('.char-btn');
    for (var c = 0; c < charBtns.length; c++) {
      charBtns[c].addEventListener('click', function () {
        var ch = this.getAttribute('data-char');
        var input = self.container.querySelector('#answer-input');
        if (input) {
          _insertAtCursor(input, ch);
          input.focus();
        }
      });
    }

    // Submit button
    var submitBtn = this.container.querySelector('#btn-submit');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        var input = self.container.querySelector('#answer-input');
        var answer = input ? input.value : '';
        self._handleSubmit(exercise, answer);
      });
    }

    // Enter key submits
    var answerInput = this.container.querySelector('#answer-input');
    if (answerInput) {
      answerInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var btn = self.container.querySelector('#btn-submit');
          if (btn && !btn.disabled) btn.click();
        }
      });
      // Auto-focus
      setTimeout(function () { answerInput.focus(); }, 50);
    }

    // Multiple choice options
    var mcBtns = this.container.querySelectorAll('.mc-option');
    for (var m = 0; m < mcBtns.length; m++) {
      mcBtns[m].addEventListener('click', function () {
        var idx = parseInt(this.getAttribute('data-index'), 10);
        var options = exercise.options || [];
        self._handleSubmit(exercise, options[idx]);
      });
    }

    // Hint button
    var hintBtn = this.container.querySelector('#btn-hint');
    if (hintBtn) {
      hintBtn.addEventListener('click', function () {
        self.showHint(exercise);
      });
    }
  };

  /* ----------------------------------------------------------
   *  _handleSubmit(exercise, userAnswer)
   *  Common handler for all exercise types.
   * ---------------------------------------------------------- */
  QuizEngine.prototype._handleSubmit = function (exercise, userAnswer) {
    // Disable further input
    var submitBtn = this.container.querySelector('#btn-submit');
    if (submitBtn) submitBtn.disabled = true;

    var input = this.container.querySelector('#answer-input');
    if (input) input.disabled = true;

    var mcBtns = this.container.querySelectorAll('.mc-option');
    for (var i = 0; i < mcBtns.length; i++) {
      mcBtns[i].disabled = true;
    }

    var result = this.checkAnswer(exercise, userAnswer);

    // Deduct hint penalty
    if (this.hintUsed) {
      result.points = Math.max(0, result.points - 2);
      if (result.hintPenalty === undefined) result.hintPenalty = true;
    }

    // Record
    this.totalScore += result.points;
    this.results.push({
      exercise: exercise,
      userAnswer: userAnswer,
      result: result
    });

    // Highlight MC buttons
    if (exercise.type === 'multiple-choice' || exercise.type === 'multiple_choice' || exercise.type === 'multipleChoice') {
      this._highlightMcOptions(exercise, userAnswer);
    }

    this.showFeedback(result);
  };

  /* ----------------------------------------------------------
   *  _highlightMcOptions(exercise, userAnswer)
   * ---------------------------------------------------------- */
  QuizEngine.prototype._highlightMcOptions = function (exercise, userAnswer) {
    var options = exercise.options || [];
    var correctAnswer = exercise.answer;
    // For MC, resolve numeric index to text
    if (typeof correctAnswer === 'number' && options) {
      correctAnswer = options[correctAnswer];
    }
    var btns = this.container.querySelectorAll('.mc-option');

    for (var i = 0; i < btns.length; i++) {
      var opt = options[i];
      if (normalizeAnswer(opt) === normalizeAnswer(correctAnswer)) {
        btns[i].classList.add('mc-option--correct');
      } else if (opt === userAnswer && normalizeAnswer(opt) !== normalizeAnswer(correctAnswer)) {
        btns[i].classList.add('mc-option--incorrect');
      }
    }
  };

  /* ----------------------------------------------------------
   *  checkAnswer(exercise, userAnswer) -> result object
   *
   *  Returns: {correct, partial, points, maxPoints, message, correctAnswer}
   * ---------------------------------------------------------- */
  QuizEngine.prototype.checkAnswer = function (exercise, userAnswer) {
    var maxPoints = exercise.points || DEFAULT_POINTS;
    var type = exercise.type;

    // Empty answer
    if (!userAnswer || (typeof userAnswer === 'string' && userAnswer.trim() === '')) {
      return {
        correct: false,
        partial: false,
        points: 0,
        maxPoints: maxPoints,
        message: '\uB2F5\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.',
        correctAnswer: exercise.answer
      };
    }

    // ----- Multiple Choice -----
    if (type === 'multiple-choice' || type === 'multiple_choice' || type === 'multipleChoice') {
      // For MC, resolve numeric index to text
      var correctAnswer = exercise.answer;
      if (typeof correctAnswer === 'number' && exercise.options) {
        correctAnswer = exercise.options[correctAnswer];
      }
      var mcCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(correctAnswer);
      return {
        correct: mcCorrect,
        partial: false,
        points: mcCorrect ? maxPoints : 0,
        maxPoints: maxPoints,
        message: mcCorrect ? '\uC815\uD655\uD569\uB2C8\uB2E4!' : '\uC544\uC26C\uC2B5\uB2C8\uB2E4.',
        correctAnswer: correctAnswer
      };
    }

    // ----- Fill in the Blank -----
    if (type === 'fill-blank' || type === 'fill_blank' || type === 'fillBlank') {
      var fbNorm = normalizeAnswer(userAnswer);
      var fbCorrect = fbNorm === normalizeAnswer(exercise.answer);

      // Also check alternatives
      if (!fbCorrect && exercise.alternatives) {
        for (var a = 0; a < exercise.alternatives.length; a++) {
          if (fbNorm === normalizeAnswer(exercise.alternatives[a])) {
            fbCorrect = true;
            break;
          }
        }
      }

      return {
        correct: fbCorrect,
        partial: false,
        points: fbCorrect ? maxPoints : 0,
        maxPoints: maxPoints,
        message: fbCorrect ? '\uC815\uD655\uD569\uB2C8\uB2E4!' : '\uC544\uC26C\uC2B5\uB2C8\uB2E4.',
        correctAnswer: exercise.answer
      };
    }

    // ----- Translation (most complex scoring) -----
    return this._checkTranslation(exercise, userAnswer, maxPoints);
  };

  /* ----------------------------------------------------------
   *  _checkTranslation(exercise, userAnswer, maxPoints) -> result
   * ---------------------------------------------------------- */
  QuizEngine.prototype._checkTranslation = function (exercise, userAnswer, maxPoints) {
    var normUser = normalizeAnswer(userAnswer);
    var normAnswer = normalizeAnswer(exercise.answer);
    var alternatives = exercise.alternatives || [];

    // 1. Exact match with primary answer
    if (normUser === normAnswer) {
      return {
        correct: true,
        partial: false,
        points: maxPoints,
        maxPoints: maxPoints,
        message: '\uC815\uD655\uD569\uB2C8\uB2E4!',
        correctAnswer: exercise.answer
      };
    }

    // 2. Exact match with any alternative
    for (var i = 0; i < alternatives.length; i++) {
      if (normUser === normalizeAnswer(alternatives[i])) {
        return {
          correct: true,
          partial: false,
          points: maxPoints,
          maxPoints: maxPoints,
          message: '\uC815\uD655\uD569\uB2C8\uB2E4!',
          correctAnswer: exercise.answer
        };
      }
    }

    // 3. Accent-insensitive match (80% credit)
    if (accentInsensitiveCompare(userAnswer, exercise.answer)) {
      return {
        correct: true,
        partial: true,
        points: Math.round(maxPoints * 0.8),
        maxPoints: maxPoints,
        message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uC545\uC13C\uD2B8\uC5D0 \uC8FC\uC758\uD558\uC138\uC694.',
        correctAnswer: exercise.answer,
        accentNote: true
      };
    }
    for (var j = 0; j < alternatives.length; j++) {
      if (accentInsensitiveCompare(userAnswer, alternatives[j])) {
        return {
          correct: true,
          partial: true,
          points: Math.round(maxPoints * 0.8),
          maxPoints: maxPoints,
          message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uC545\uC13C\uD2B8\uC5D0 \uC8FC\uC758\uD558\uC138\uC694.',
          correctAnswer: exercise.answer,
          accentNote: true
        };
      }
    }

    // 4. Close match via Levenshtein (70% credit for long answers)
    //    "Long" = normalized answer length > 4 characters, threshold <= 2
    var allAnswers = [exercise.answer].concat(alternatives);
    for (var k = 0; k < allAnswers.length; k++) {
      var normTarget = normalizeAnswer(allAnswers[k]);
      if (normTarget.length > 4) {
        var dist = levenshtein(normUser, normTarget);
        if (dist > 0 && dist <= 2) {
          return {
            correct: false,
            partial: true,
            points: Math.round(maxPoints * 0.7),
            maxPoints: maxPoints,
            message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uCCA0\uC790\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.',
            correctAnswer: exercise.answer
          };
        }
      }
    }

    // Also check accent-stripped Levenshtein
    for (var l = 0; l < allAnswers.length; l++) {
      var normTargetStripped = stripAccents(normalizeAnswer(allAnswers[l]));
      var normUserStripped = stripAccents(normUser);
      if (normTargetStripped.length > 4) {
        var distStripped = levenshtein(normUserStripped, normTargetStripped);
        if (distStripped > 0 && distStripped <= 2) {
          return {
            correct: false,
            partial: true,
            points: Math.round(maxPoints * 0.7),
            maxPoints: maxPoints,
            message: '\uAC70\uC758 \uB9DE\uC558\uC2B5\uB2C8\uB2E4! \uCCA0\uC790\uC640 \uC545\uC13C\uD2B8\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.',
            correctAnswer: exercise.answer
          };
        }
      }
    }

    // 5. Incorrect
    return {
      correct: false,
      partial: false,
      points: 0,
      maxPoints: maxPoints,
      message: '\uC544\uC26C\uC2B5\uB2C8\uB2E4.',
      correctAnswer: exercise.answer
    };
  };

  /* ----------------------------------------------------------
   *  showHint(exercise)
   * ---------------------------------------------------------- */
  QuizEngine.prototype.showHint = function (exercise) {
    var hintArea = this.container.querySelector('#hint-area');
    var hintBtn = this.container.querySelector('#btn-hint');

    if (!exercise.hint || !hintArea) return;

    this.hintUsed = true;
    hintArea.innerHTML = '<p class="hint-text">[HINT] ' + escapeHtml(exercise.hint) + '</p>';
    hintArea.style.display = 'block';

    if (hintBtn) hintBtn.disabled = true;
  };

  /* ----------------------------------------------------------
   *  showFeedback(result)
   * ---------------------------------------------------------- */
  QuizEngine.prototype.showFeedback = function (result) {
    var self = this;
    var area = this.container.querySelector('#feedback-area');
    if (!area) return;

    var cls = result.correct ? 'quiz-feedback--correct' : (result.partial ? 'quiz-feedback--partial' : 'quiz-feedback--incorrect');
    var icon = result.correct ? '[O]' : (result.partial ? '[~]' : '[X]');

    var html = '<div class="quiz-feedback ' + cls + '">';
    html += '<p class="feedback-icon">' + icon + '</p>';
    html += '<p class="feedback-message">' + escapeHtml(result.message) + '</p>';

    // Show points earned
    html += '<p class="feedback-points">' + result.points + ' / ' + result.maxPoints + ' \uC810</p>';

    if (result.hintPenalty) {
      html += '<p class="feedback-note">\uD78C\uD2B8 \uC0AC\uC6A9\uC73C\uB85C -2\uC810</p>';
    }

    // Show correct answer if wrong
    if (!result.correct) {
      html += '<p class="feedback-answer">\uC815\uB2F5: <strong>' + escapeHtml(result.correctAnswer) + '</strong></p>';
    }

    // Explanation if provided
    var exercise = this.exercises[this.currentIndex];
    if (exercise && exercise.explanation) {
      html += '<p class="feedback-explanation">' + escapeHtml(exercise.explanation) + '</p>';
    }

    html += '<button type="button" class="btn btn-primary" id="btn-next">';
    html += (this.currentIndex < this.exercises.length - 1) ? '\uB2E4\uC74C \uBB38\uC81C' : '\uACB0\uACFC \uBCF4\uAE30';
    html += '</button>';
    html += '</div>';

    area.innerHTML = html;

    // Next button
    var nextBtn = this.container.querySelector('#btn-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        self.nextExercise();
      });
      nextBtn.focus();
    }
  };

  /* ----------------------------------------------------------
   *  nextExercise()
   * ---------------------------------------------------------- */
  QuizEngine.prototype.nextExercise = function () {
    this.currentIndex++;
    if (this.currentIndex >= this.exercises.length) {
      this.showSummary();
    } else {
      this.showExercise(this.currentIndex);
    }
  };

  /* ----------------------------------------------------------
   *  showSummary()
   *  Final results screen.
   * ---------------------------------------------------------- */
  QuizEngine.prototype.showSummary = function () {
    var self = this;
    var percentage = this.maxScore > 0 ? Math.round((this.totalScore / this.maxScore) * 100) : 0;
    var correctCount = 0;
    var partialCount = 0;
    var incorrectCount = 0;
    var wrongExercises = [];

    for (var i = 0; i < this.results.length; i++) {
      var r = this.results[i];
      if (r.result.correct && !r.result.partial) {
        correctCount++;
      } else if (r.result.partial) {
        partialCount++;
      } else {
        incorrectCount++;
      }
      if (!r.result.correct) {
        wrongExercises.push(r);
      }
    }

    // Praise based on score
    var praise;
    if (percentage >= 90) {
      praise = '\uD6CC\uB96D\uD569\uB2C8\uB2E4! \uC644\uBCBD\uC5D0 \uAC00\uAE4C\uC6B4 \uC810\uC218\uC785\uB2C8\uB2E4!';
    } else if (percentage >= 70) {
      praise = '\uC798 \uD588\uC2B5\uB2C8\uB2E4! \uC870\uAE08\uB9CC \uB354 \uC5F0\uC2B5\uD558\uBA74 \uC644\uBCBD\uD574\uC9C8 \uAC70\uC608\uC694.';
    } else if (percentage >= 50) {
      praise = '\uC88B\uC740 \uC2DC\uB3C4\uC785\uB2C8\uB2E4! \uBCF5\uC2B5\uC744 \uD1B5\uD574 \uC2E4\uB825\uC744 \uB192\uC5EC \uBCF4\uC138\uC694.';
    } else {
      praise = '\uAD1C\uCC2E\uC544\uC694! \uB2E4\uC2DC \uD55C\uBC88 \uB3C4\uC804\uD574 \uBCF4\uC138\uC694.';
    }

    var html = '<div class="quiz-summary">';
    html += '<h2>\uD034\uC988 \uACB0\uACFC</h2>';
    html += '<p class="summary-praise">' + escapeHtml(praise) + '</p>';

    html += '<div class="summary-score">';
    html += '<span class="score-big">' + this.totalScore + '</span>';
    html += '<span class="score-separator"> / </span>';
    html += '<span class="score-max">' + this.maxScore + '</span>';
    html += '<span class="score-label"> \uC810 (' + percentage + '%)</span>';
    html += '</div>';

    html += '<div class="summary-breakdown">';
    html += '<div class="breakdown-item correct">\uC815\uB2F5: ' + correctCount + '\uAC1C</div>';
    if (partialCount > 0) {
      html += '<div class="breakdown-item partial">\uBD80\uBD84 \uC815\uB2F5: ' + partialCount + '\uAC1C</div>';
    }
    html += '<div class="breakdown-item incorrect">\uC624\uB2F5: ' + incorrectCount + '\uAC1C</div>';
    html += '</div>';

    // Wrong answers detail
    if (wrongExercises.length > 0) {
      html += '<div class="summary-wrong">';
      html += '<h3>\uD2C0\uB9B0 \uBB38\uC81C \uBCF5\uC2B5</h3>';
      for (var w = 0; w < wrongExercises.length; w++) {
        var we = wrongExercises[w];
        html += '<div class="wrong-item">';
        html += '<p class="wrong-prompt">' + escapeHtml(we.exercise.prompt || we.exercise.sentence || '') + '</p>';
        html += '<p class="wrong-yours">\uB0B4 \uB2F5: ' + escapeHtml(we.userAnswer || '(\uBBF8\uC785\uB825)') + '</p>';
        html += '<p class="wrong-correct">\uC815\uB2F5: ' + escapeHtml(we.result.correctAnswer) + '</p>';
        if (we.exercise.explanation) {
          html += '<p class="wrong-explanation">' + escapeHtml(we.exercise.explanation) + '</p>';
        }
        html += '</div>';
      }
      html += '</div>';
    }

    html += '<div class="summary-actions">';
    html += '<button type="button" class="btn btn-primary" id="btn-retry">\uB2E4\uC2DC \uD480\uAE30</button>';
    html += '<button type="button" class="btn btn-secondary" id="btn-dashboard">\uB300\uC2DC\uBCF4\uB4DC</button>';
    if (wrongExercises.length > 0) {
      html += '<button type="button" class="btn btn-secondary" id="btn-review-wrong">\uD2C0\uB9B0 \uBB38\uC81C\uB9CC \uB2E4\uC2DC \uD480\uAE30</button>';
    }
    html += '</div>';
    html += '</div>';

    this.container.innerHTML = html;

    // Dispatch completion event
    var event;
    try {
      event = new CustomEvent('quizComplete', {
        detail: {
          totalScore: this.totalScore,
          maxScore: this.maxScore,
          percentage: percentage,
          results: this.results,
          correctCount: correctCount,
          partialCount: partialCount,
          incorrectCount: incorrectCount
        }
      });
    } catch (e) {
      // IE fallback
      event = document.createEvent('CustomEvent');
      event.initCustomEvent('quizComplete', true, true, {
        totalScore: this.totalScore,
        maxScore: this.maxScore,
        percentage: percentage,
        results: this.results
      });
    }
    this.container.dispatchEvent(event);

    // Retry button
    var retryBtn = this.container.querySelector('#btn-retry');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        self.start();
      });
    }

    // Dashboard button
    var dashBtn = this.container.querySelector('#btn-dashboard');
    if (dashBtn) {
      dashBtn.addEventListener('click', function () {
        location.hash = '#dashboard';
      });
    }

    // Review wrong answers only
    var reviewBtn = this.container.querySelector('#btn-review-wrong');
    if (reviewBtn) {
      reviewBtn.addEventListener('click', function () {
        var wrongOnly = wrongExercises.map(function (we) { return we.exercise; });
        self.exercises = wrongOnly;
        self.maxScore = 0;
        for (var r = 0; r < wrongOnly.length; r++) {
          self.maxScore += (wrongOnly[r].points || DEFAULT_POINTS);
        }
        self.start();
      });
    }
  };

  /* ----------------------------------------------------------
   *  _insertAtCursor(input, text)
   *  Inserts text at the current cursor position in an input.
   * ---------------------------------------------------------- */
  function _insertAtCursor(input, text) {
    if (!input) return;

    var start = input.selectionStart;
    var end = input.selectionEnd;
    var val = input.value;

    if (typeof start === 'number') {
      input.value = val.substring(0, start) + text + val.substring(end);
      var newPos = start + text.length;
      input.setSelectionRange(newPos, newPos);
    } else {
      // Fallback: append
      input.value += text;
    }

    // Trigger input event so any listeners are notified
    var evt;
    try {
      evt = new Event('input', { bubbles: true });
    } catch (e) {
      evt = document.createEvent('Event');
      evt.initEvent('input', true, true);
    }
    input.dispatchEvent(evt);
  }

  /* ----------------------------------------------------------
   *  Export
   * ---------------------------------------------------------- */
  global.QuizEngine = QuizEngine;

})(window);
