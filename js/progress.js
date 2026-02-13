/* ============================================================
 *  progress.js  -  ProgressManager for the Barcelona Language App
 *  Depends on: (none - standalone, uses localStorage)
 *  Exposes: window.ProgressManager
 * ============================================================ */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'catalan-progress';

  /* ----------------------------------------------------------
   *  Constructor
   * ---------------------------------------------------------- */
  function ProgressManager() {
    this.data = null;
    this.storageAvailable = _testStorage();
    this.load();
  }

  /* ----------------------------------------------------------
   *  _testStorage() -> boolean
   *  Guard against environments where localStorage is blocked.
   * ---------------------------------------------------------- */
  function _testStorage() {
    try {
      var t = '__storage_test__';
      localStorage.setItem(t, t);
      localStorage.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ----------------------------------------------------------
   *  _freshData() -> object
   *  Returns the blank progress skeleton.
   * ---------------------------------------------------------- */
  function _freshData() {
    return {
      version: 1,
      totalPoints: 0,
      lessonsCompleted: 0,
      lessons: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  /* ----------------------------------------------------------
   *  load()
   * ---------------------------------------------------------- */
  ProgressManager.prototype.load = function () {
    if (!this.storageAvailable) {
      this.data = _freshData();
      return;
    }
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.data = JSON.parse(raw);
        // Ensure required top-level keys exist (forward-compat)
        if (!this.data.lessons) this.data.lessons = {};
        if (typeof this.data.totalPoints !== 'number') this.data.totalPoints = 0;
        if (typeof this.data.lessonsCompleted !== 'number') this.data.lessonsCompleted = 0;
      } else {
        this.data = _freshData();
      }
    } catch (e) {
      console.warn('[ProgressManager] localStorage parse error, resetting.', e);
      this.data = _freshData();
    }
  };

  /* ----------------------------------------------------------
   *  save()
   * ---------------------------------------------------------- */
  ProgressManager.prototype.save = function () {
    if (!this.storageAvailable) return;
    try {
      this.data.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('[ProgressManager] localStorage write error.', e);
    }
  };

  /* ----------------------------------------------------------
   *  getOverview() -> {totalPoints, lessonsCompleted, totalLessons, percentage}
   * ---------------------------------------------------------- */
  ProgressManager.prototype.getOverview = function (catalogTotal) {
    var lessonIds = Object.keys(this.data.lessons);
    var totalLessons = catalogTotal || lessonIds.length;
    var completed = 0;
    var totalPoints = 0;

    for (var i = 0; i < lessonIds.length; i++) {
      var lp = this.data.lessons[lessonIds[i]];
      if (lp.status === 'completed') completed++;
      totalPoints += (lp.bestScore || 0);
    }

    return {
      totalPoints: totalPoints,
      lessonsCompleted: completed,
      totalLessons: totalLessons,
      percentage: totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0
    };
  };

  /* ----------------------------------------------------------
   *  getLessonProgress(lessonId) -> object | null
   * ---------------------------------------------------------- */
  ProgressManager.prototype.getLessonProgress = function (lessonId) {
    if (!lessonId) return null;
    var lp = this.data.lessons[lessonId];
    if (!lp) {
      return {
        status: 'not_started',
        score: 0,
        totalPoints: 0,
        bestScore: 0,
        attempts: 0,
        exerciseResults: {}
      };
    }
    return {
      status: lp.status || 'not_started',
      score: lp.score || 0,
      totalPoints: lp.totalPoints || 0,
      bestScore: lp.bestScore || 0,
      attempts: lp.attempts || 0,
      exerciseResults: lp.exerciseResults || {}
    };
  };

  /* ----------------------------------------------------------
   *  _ensureLesson(lessonId) -> lesson record
   * ---------------------------------------------------------- */
  ProgressManager.prototype._ensureLesson = function (lessonId) {
    if (!this.data.lessons[lessonId]) {
      this.data.lessons[lessonId] = {
        status: 'in_progress',
        score: 0,
        totalPoints: 0,
        bestScore: 0,
        attempts: 0,
        exerciseResults: {}
      };
    }
    return this.data.lessons[lessonId];
  };

  /* ----------------------------------------------------------
   *  recordExercise(lessonId, exerciseId, correct, points)
   * ---------------------------------------------------------- */
  ProgressManager.prototype.recordExercise = function (lessonId, exerciseId, correct, points) {
    var lp = this._ensureLesson(lessonId);

    if (!lp.exerciseResults) lp.exerciseResults = {};

    var prev = lp.exerciseResults[exerciseId];
    lp.exerciseResults[exerciseId] = {
      correct: correct,
      points: points,
      attempts: (prev ? prev.attempts : 0) + 1,
      lastAttempt: new Date().toISOString()
    };

    if (lp.status === 'not_started') {
      lp.status = 'in_progress';
    }

    this.save();
  };

  /* ----------------------------------------------------------
   *  completeLesson(lessonId, score, totalPoints)
   * ---------------------------------------------------------- */
  ProgressManager.prototype.completeLesson = function (lessonId, score, totalPoints) {
    var lp = this._ensureLesson(lessonId);

    var wasCompleted = lp.status === 'completed';

    lp.status = 'completed';
    lp.score = score;
    lp.totalPoints = totalPoints;
    lp.attempts = (lp.attempts || 0) + 1;

    if (score > (lp.bestScore || 0)) {
      lp.bestScore = score;
    }

    // Recompute aggregate totals
    this._recomputeTotals();
    this.save();
  };

  /* ----------------------------------------------------------
   *  _recomputeTotals()
   * ---------------------------------------------------------- */
  ProgressManager.prototype._recomputeTotals = function () {
    var ids = Object.keys(this.data.lessons);
    var completed = 0;
    var pts = 0;
    for (var i = 0; i < ids.length; i++) {
      var lp = this.data.lessons[ids[i]];
      if (lp.status === 'completed') completed++;
      pts += (lp.bestScore || 0);
    }
    this.data.lessonsCompleted = completed;
    this.data.totalPoints = pts;
  };

  /* ----------------------------------------------------------
   *  resetLesson(lessonId)
   * ---------------------------------------------------------- */
  ProgressManager.prototype.resetLesson = function (lessonId) {
    if (this.data.lessons[lessonId]) {
      delete this.data.lessons[lessonId];
      this._recomputeTotals();
      this.save();
    }
  };

  /* ----------------------------------------------------------
   *  getReviewQueue() -> array
   *  Returns exercises answered incorrectly, across all lessons.
   * ---------------------------------------------------------- */
  ProgressManager.prototype.getReviewQueue = function () {
    var queue = [];
    var lessonIds = Object.keys(this.data.lessons);

    for (var i = 0; i < lessonIds.length; i++) {
      var lessonId = lessonIds[i];
      var results = this.data.lessons[lessonId].exerciseResults || {};
      var exIds = Object.keys(results);
      for (var j = 0; j < exIds.length; j++) {
        var er = results[exIds[j]];
        if (!er.correct) {
          queue.push({
            lessonId: lessonId,
            exerciseId: exIds[j],
            attempts: er.attempts,
            lastAttempt: er.lastAttempt
          });
        }
      }
    }

    // Sort: fewest attempts first (weakest), then most recent last
    queue.sort(function (a, b) {
      if (a.attempts !== b.attempts) return a.attempts - b.attempts;
      return (a.lastAttempt || '').localeCompare(b.lastAttempt || '');
    });

    return queue;
  };

  /* ----------------------------------------------------------
   *  exportData() -> string (JSON)
   * ---------------------------------------------------------- */
  ProgressManager.prototype.exportData = function () {
    return JSON.stringify(this.data, null, 2);
  };

  /* ----------------------------------------------------------
   *  Export
   * ---------------------------------------------------------- */
  global.ProgressManager = ProgressManager;

})(window);
