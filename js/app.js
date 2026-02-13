/* ============================================================
 *  app.js  -  Main application controller for the Barcelona Language App
 *  Depends on: utils.js, progress.js, lessonLoader.js, quizEngine.js
 *  Loaded last via <script> tag.
 *  Exposes: window.App
 * ============================================================ */

(function (global) {
  'use strict';

  /* ----------------------------------------------------------
   *  Singleton instances
   * ---------------------------------------------------------- */
  var progress = null;   // ProgressManager
  var loader   = null;   // LessonLoader
  var quiz     = null;   // QuizEngine (active quiz, if any)

  /* DOM references (populated in init) */
  var appEl       = null;
  var mainContent = null;

  /* Current route state */
  var currentRoute = { view: 'dashboard', lessonId: null };

  /* Active language filter ('all', 'catalan', 'spanish') */
  var activeFilter = 'all';

  /* ----------------------------------------------------------
   *  init()  -  called on DOMContentLoaded
   * ---------------------------------------------------------- */
  function init() {
    progress = new ProgressManager();
    loader   = new LessonLoader();

    appEl       = document.getElementById('app');
    mainContent = document.getElementById('main-content') || appEl;

    if (!mainContent) {
      console.error('[App] #app or #main-content element not found.');
      return;
    }

    // Listen for hash changes (SPA routing)
    window.addEventListener('hashchange', onHashChange);

    // Navigate to current hash (or default to dashboard)
    onHashChange();
  }

  /* ----------------------------------------------------------
   *  Routing
   * ---------------------------------------------------------- */
  function onHashChange() {
    var hash = (location.hash || '#dashboard').substring(1); // strip '#'
    var parts = hash.split('/');

    var view     = parts[0] || 'dashboard';
    var lessonId = parts.slice(1).join('/') || null;

    currentRoute = { view: view, lessonId: lessonId };

    switch (view) {
      case 'lesson':
        if (lessonId) {
          showLesson(lessonId);
        } else {
          showDashboard();
        }
        break;
      case 'quiz':
        if (lessonId) {
          startQuiz(lessonId);
        } else {
          showDashboard();
        }
        break;
      case 'dashboard':
      default:
        showDashboard();
        break;
    }
  }

  /* ----------------------------------------------------------
   *  showDashboard()
   * ---------------------------------------------------------- */
  function showDashboard() {
    mainContent.innerHTML =
      '<div class="dashboard-loading"><p>\uB808\uC2A8 \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uB294 \uC911...</p></div>';

    loader.loadCatalog()
      .then(function (catalog) {
        renderDashboard(catalog);
      })
      .catch(function (err) {
        loader.showError(mainContent, err.message);
      });
  }

  function renderDashboard(catalog) {
    var lessons  = catalog.lessons || catalog;
    if (!Array.isArray(lessons)) lessons = [];
    var overview = progress.getOverview(lessons.length);

    var html = '';

    // ---- Overview card ----
    html += '<div class="dashboard-overview">';
    html +=   '<h1>\uBC14\uB974\uC140\uB85C\uB098 \uC5B8\uC5B4 \uD559\uC2B5</h1>';
    html +=   '<div class="overview-stats">';
    html +=     '<div class="stat">';
    html +=       '<span class="stat-value">' + overview.totalPoints + '</span>';
    html +=       '<span class="stat-label">\uCD1D \uC810\uC218</span>';
    html +=     '</div>';
    html +=     '<div class="stat">';
    html +=       '<span class="stat-value">' + overview.lessonsCompleted + '</span>';
    html +=       '<span class="stat-label">\uC644\uB8CC\uD55C \uB808\uC2A8</span>';
    html +=     '</div>';
    html +=     '<div class="stat">';
    html +=       '<span class="stat-value">' + overview.percentage + '%</span>';
    html +=       '<span class="stat-label">\uC9C4\uD589\uB960</span>';
    html +=     '</div>';
    html +=   '</div>';
    html += '</div>';

    // ---- Filter tabs ----
    html += '<div class="filter-tabs">';
    html += _filterTabHtml('all',     '\uC804\uCCB4');
    html += _filterTabHtml('catalan', 'Catal\u00E0');
    html += _filterTabHtml('spanish', 'Espa\u00F1ol');
    html += '</div>';

    // ---- Lesson cards ----
    html += '<div class="lesson-grid" id="lesson-grid">';
    for (var i = 0; i < lessons.length; i++) {
      html += _lessonCardHtml(lessons[i]);
    }
    if (lessons.length === 0) {
      html += '<p class="empty-state">\uB808\uC2A8\uC774 \uC544\uC9C1 \uC5C6\uC2B5\uB2C8\uB2E4.</p>';
    }
    html += '</div>';

    mainContent.innerHTML = html;

    // ---- Wire filter tabs ----
    var filterBtns = mainContent.querySelectorAll('.filter-tab');
    for (var f = 0; f < filterBtns.length; f++) {
      filterBtns[f].addEventListener('click', function () {
        activeFilter = this.getAttribute('data-filter');
        _applyFilter();
        // Update active class
        var all = mainContent.querySelectorAll('.filter-tab');
        for (var x = 0; x < all.length; x++) all[x].classList.remove('filter-tab--active');
        this.classList.add('filter-tab--active');
      });
    }

    // ---- Wire lesson card buttons ----
    var lessonBtns = mainContent.querySelectorAll('[data-action="view-lesson"]');
    for (var v = 0; v < lessonBtns.length; v++) {
      lessonBtns[v].addEventListener('click', function () {
        location.hash = '#lesson/' + this.getAttribute('data-lesson-id');
      });
    }

    var quizBtns = mainContent.querySelectorAll('[data-action="start-quiz"]');
    for (var q = 0; q < quizBtns.length; q++) {
      quizBtns[q].addEventListener('click', function () {
        location.hash = '#quiz/' + this.getAttribute('data-lesson-id');
      });
    }

    var resetBtns = mainContent.querySelectorAll('[data-action="reset-lesson"]');
    for (var r = 0; r < resetBtns.length; r++) {
      resetBtns[r].addEventListener('click', function () {
        var lid = this.getAttribute('data-lesson-id');
        if (confirm('\uC774 \uB808\uC2A8\uC758 \uC9C4\uD589 \uC0C1\uD669\uC744 \uCD08\uAE30\uD654\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?')) {
          progress.resetLesson(lid);
          showDashboard(); // re-render
        }
      });
    }

    // Apply initial filter
    _applyFilter();
  }

  function _filterTabHtml(key, label) {
    var cls = (key === activeFilter) ? 'filter-tab filter-tab--active' : 'filter-tab';
    return '<button type="button" class="' + cls + '" data-filter="' + key + '">' +
           escapeHtml(label) + '</button>';
  }

  function _lessonCardHtml(lesson) {
    var lp = progress.getLessonProgress(lesson.id);
    var lang = (lesson.language || '').toLowerCase();
    var langLabel = lang === 'catalan' ? 'Catal\u00E0' : (lang === 'spanish' ? 'Espa\u00F1ol' : lang);

    var statusClass = '';
    var statusText  = '';
    if (lp.status === 'completed') {
      statusClass = 'status-completed';
      statusText  = '[O] \uC644\uB8CC';
    } else if (lp.status === 'in_progress') {
      statusClass = 'status-progress';
      statusText  = '[~] \uC9C4\uD589 \uC911';
    } else {
      statusClass = 'status-new';
      statusText  = '\uC2DC\uC791 \uC804';
    }

    var html = '<div class="lesson-card" data-language="' + escapeHtml(lang) + '">';
    html += '<div class="lesson-card-header">';
    html +=   '<span class="lesson-lang-badge">' + escapeHtml(langLabel) + '</span>';
    html +=   '<span class="lesson-status ' + statusClass + '">' + statusText + '</span>';
    html += '</div>';
    html += '<h3 class="lesson-title">' + escapeHtml(lesson.title || lesson.id) + '</h3>';
    if (lesson.description) {
      html += '<p class="lesson-desc">' + escapeHtml(lesson.description) + '</p>';
    }
    if (lp.bestScore > 0) {
      html += '<p class="lesson-best">\uCD5C\uACE0 \uC810\uC218: ' + lp.bestScore +
              (lp.totalPoints ? ' / ' + lp.totalPoints : '') + '</p>';
    }
    html += '<div class="lesson-card-actions">';
    html += '<button type="button" class="btn btn-secondary btn-sm" data-action="view-lesson" data-lesson-id="' +
            escapeHtml(lesson.id) + '">\uB808\uC2A8 \uBCF4\uAE30</button>';
    if (lesson.exercisePath) {
      html += '<button type="button" class="btn btn-primary btn-sm" data-action="start-quiz" data-lesson-id="' +
              escapeHtml(lesson.id) + '">\uD034\uC988 \uC2DC\uC791</button>';
    }
    if (lp.status !== 'not_started') {
      html += '<button type="button" class="btn btn-danger btn-sm" data-action="reset-lesson" data-lesson-id="' +
              escapeHtml(lesson.id) + '">\uCD08\uAE30\uD654</button>';
    }
    html += '</div>';
    html += '</div>';
    return html;
  }

  function _applyFilter() {
    var cards = mainContent.querySelectorAll('.lesson-card');
    for (var i = 0; i < cards.length; i++) {
      var lang = cards[i].getAttribute('data-language') || '';
      if (activeFilter === 'all' || lang === activeFilter) {
        cards[i].style.display = '';
      } else {
        cards[i].style.display = 'none';
      }
    }
  }

  /* ----------------------------------------------------------
   *  showLesson(lessonId)
   * ---------------------------------------------------------- */
  function showLesson(lessonId) {
    mainContent.innerHTML =
      '<div class="lesson-loading"><p>\uB808\uC2A8\uC744 \uBD88\uB7EC\uC624\uB294 \uC911...</p></div>';

    loader.loadCatalog()
      .then(function () {
        var lessonMeta = loader.getLessonById(lessonId);
        if (!lessonMeta) {
          throw new Error('\uB808\uC2A8\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4: ' + lessonId);
        }
        return loader.loadLesson(lessonMeta.contentPath).then(function (htmlContent) {
          return { meta: lessonMeta, html: htmlContent };
        });
      })
      .then(function (result) {
        renderLessonView(result.meta, result.html);
      })
      .catch(function (err) {
        loader.showError(mainContent, err.message);
      });
  }

  function renderLessonView(meta, htmlContent) {
    var lang = (meta.language || '').toLowerCase();
    var langLabel = lang === 'catalan' ? 'Catal\u00E0' : (lang === 'spanish' ? 'Espa\u00F1ol' : lang);

    var html = '';
    html += '<div class="lesson-view">';

    // Navigation bar
    html += '<div class="lesson-nav">';
    html += '<button type="button" class="btn btn-secondary" id="btn-back"><- \uB300\uC2DC\uBCF4\uB4DC</button>';
    html += '<span class="lesson-nav-title">' + escapeHtml(langLabel) + ' - ' + escapeHtml(meta.title || meta.id) + '</span>';
    if (meta.exercisePath) {
      html += '<button type="button" class="btn btn-primary" id="btn-start-quiz">\uD034\uC988 \uC2DC\uC791 -></button>';
    }
    html += '</div>';

    // Lesson content
    html += '<div class="lesson-content" id="lesson-content">';
    html += htmlContent;
    html += '</div>';

    // Bottom actions
    html += '<div class="lesson-bottom-actions">';
    html += '<button type="button" class="btn btn-secondary" id="btn-back-bottom"><- \uB300\uC2DC\uBCF4\uB4DC</button>';
    if (meta.exercisePath) {
      html += '<button type="button" class="btn btn-primary" id="btn-start-quiz-bottom">\uD034\uC988 \uC2DC\uC791 -></button>';
    }
    html += '</div>';

    html += '</div>';

    mainContent.innerHTML = html;

    // Wire events
    var backBtns = mainContent.querySelectorAll('#btn-back, #btn-back-bottom');
    for (var b = 0; b < backBtns.length; b++) {
      backBtns[b].addEventListener('click', function () {
        location.hash = '#dashboard';
      });
    }

    var quizBtns = mainContent.querySelectorAll('#btn-start-quiz, #btn-start-quiz-bottom');
    for (var q = 0; q < quizBtns.length; q++) {
      quizBtns[q].addEventListener('click', function () {
        location.hash = '#quiz/' + meta.id;
      });
    }
  }

  /* ----------------------------------------------------------
   *  startQuiz(lessonId)
   * ---------------------------------------------------------- */
  function startQuiz(lessonId) {
    mainContent.innerHTML =
      '<div class="quiz-loading"><p>\uC5F0\uC2B5\uBB38\uC81C\uB97C \uBD88\uB7EC\uC624\uB294 \uC911...</p></div>';

    loader.loadCatalog()
      .then(function () {
        var lessonMeta = loader.getLessonById(lessonId);
        if (!lessonMeta) {
          throw new Error('\uB808\uC2A8\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4: ' + lessonId);
        }
        if (!lessonMeta.exercisePath) {
          throw new Error('\uC774 \uB808\uC2A8\uC5D0\uB294 \uC5F0\uC2B5\uBB38\uC81C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.');
        }
        return loader.loadExercises(lessonMeta.exercisePath).then(function (exercises) {
          return { meta: lessonMeta, exercises: exercises };
        });
      })
      .then(function (result) {
        renderQuizView(result.meta, result.exercises);
      })
      .catch(function (err) {
        loader.showError(mainContent, err.message);
      });
  }

  function renderQuizView(meta, exercises) {
    var lang = (meta.language || '').toLowerCase();
    var langLabel = lang === 'catalan' ? 'Catal\u00E0' : (lang === 'spanish' ? 'Espa\u00F1ol' : lang);

    var html = '';
    html += '<div class="quiz-view">';

    // Navigation bar
    html += '<div class="quiz-nav">';
    html += '<button type="button" class="btn btn-secondary btn-sm" id="btn-quit-quiz"><- \uADF8\uB9CC\uB450\uAE30</button>';
    html += '<span class="quiz-nav-title">' + escapeHtml(langLabel) + ' - ' + escapeHtml(meta.title || meta.id) + '</span>';
    html += '</div>';

    // Quiz container
    html += '<div class="quiz-container" id="quiz-container"></div>';
    html += '</div>';

    mainContent.innerHTML = html;

    // Quit button
    var quitBtn = mainContent.querySelector('#btn-quit-quiz');
    if (quitBtn) {
      quitBtn.addEventListener('click', function () {
        if (confirm('\uD034\uC988\uB97C \uC911\uB2E8\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C? \uC9C4\uD589 \uC0C1\uD669\uC774 \uC800\uC7A5\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.')) {
          location.hash = '#dashboard';
        }
      });
    }

    // Create and start quiz engine
    var quizContainer = mainContent.querySelector('#quiz-container');
    quiz = new QuizEngine(exercises, quizContainer);

    // Listen for quiz completion to save progress
    quizContainer.addEventListener('quizComplete', function (e) {
      var detail = e.detail;

      // Record individual exercise results
      for (var i = 0; i < detail.results.length; i++) {
        var r = detail.results[i];
        var exId = r.exercise.id || ('ex-' + i);
        progress.recordExercise(meta.id, exId, r.result.correct, r.result.points);
      }

      // Mark lesson complete
      progress.completeLesson(meta.id, detail.totalScore, detail.maxScore);
    });

    quiz.start();
  }

  /* ----------------------------------------------------------
   *  Boot
   * ---------------------------------------------------------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ----------------------------------------------------------
   *  Export (for external access / testing)
   * ---------------------------------------------------------- */
  global.App = {
    init: init,
    showDashboard: showDashboard,
    showLesson: showLesson,
    startQuiz: startQuiz,
    getProgress: function () { return progress; },
    getLoader: function () { return loader; }
  };

})(window);
