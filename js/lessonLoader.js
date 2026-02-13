/* ============================================================
 *  lessonLoader.js  -  Content fetcher for the Barcelona Language App
 *  Depends on: utils.js (parseMarkdown, escapeHtml)
 *  Exposes: window.LessonLoader
 * ============================================================ */

(function (global) {
  'use strict';

  /* ----------------------------------------------------------
   *  Constructor
   * ---------------------------------------------------------- */
  function LessonLoader() {
    this.catalog = null;        // cached meta.json data
    this.lessonCache = {};      // lessonId -> parsed HTML
    this.exerciseCache = {};    // lessonId -> exercises array
  }

  /* ----------------------------------------------------------
   *  loadCatalog() -> Promise<object>
   *  Fetches data/meta.json which lists all lessons.
   * ---------------------------------------------------------- */
  LessonLoader.prototype.loadCatalog = function () {
    var self = this;

    if (self.catalog) {
      return Promise.resolve(self.catalog);
    }

    // Use inline data bundle when available (file:// protocol support)
    if (window.__CATALAN_DATA__ && window.__CATALAN_DATA__.catalog) {
      var data = window.__CATALAN_DATA__.catalog;
      if (data.categories && Array.isArray(data.categories)) {
        var flatLessons = [];
        for (var c = 0; c < data.categories.length; c++) {
          var cat = data.categories[c];
          var catLessons = cat.lessons || [];
          for (var l = 0; l < catLessons.length; l++) {
            var lesson = catLessons[l];
            lesson.category = cat.id;
            lesson.categoryTitle = cat.title;
            lesson.categoryIcon = cat.icon;
            flatLessons.push(lesson);
          }
        }
        data.lessons = flatLessons;
      }
      self.catalog = data;
      return Promise.resolve(data);
    }

    return _fetchJSON('data/meta.json')
      .then(function (data) {
        // Flatten categories into a single lessons array
        if (data.categories && Array.isArray(data.categories)) {
          var flatLessons = [];
          for (var c = 0; c < data.categories.length; c++) {
            var cat = data.categories[c];
            var catLessons = cat.lessons || [];
            for (var l = 0; l < catLessons.length; l++) {
              var lesson = catLessons[l];
              lesson.category = cat.id;
              lesson.categoryTitle = cat.title;
              lesson.categoryIcon = cat.icon;
              flatLessons.push(lesson);
            }
          }
          data.lessons = flatLessons;
        }
        self.catalog = data;
        return data;
      })
      .catch(function (err) {
        console.error('[LessonLoader] meta.json 로딩 실패:', err);
        throw new Error('레슨 목록을 불러올 수 없습니다. 네트워크 연결을 확인해 주세요.');
      });
  };

  /* ----------------------------------------------------------
   *  loadLesson(contentPath) -> Promise<string>
   *  Fetches a markdown file and returns rendered HTML.
   * ---------------------------------------------------------- */
  LessonLoader.prototype.loadLesson = function (contentPath) {
    var self = this;

    if (self.lessonCache[contentPath]) {
      return Promise.resolve(self.lessonCache[contentPath]);
    }

    // Use inline data bundle when available (file:// protocol support)
    if (window.__CATALAN_DATA__ && window.__CATALAN_DATA__.files && window.__CATALAN_DATA__.files[contentPath]) {
      var content = window.__CATALAN_DATA__.files[contentPath];
      var html = parseMarkdown(content);
      self.lessonCache[contentPath] = html;
      return Promise.resolve(html);
    }

    return _fetchText(contentPath)
      .then(function (md) {
        var html = parseMarkdown(md);
        self.lessonCache[contentPath] = html;
        return html;
      })
      .catch(function (err) {
        console.error('[LessonLoader] 레슨 파일 로딩 실패:', contentPath, err);
        throw new Error('레슨 내용을 불러올 수 없습니다: ' + escapeHtml(contentPath));
      });
  };

  /* ----------------------------------------------------------
   *  loadExercises(exercisePath) -> Promise<array>
   *  Fetches and parses an exercise JSON file.
   * ---------------------------------------------------------- */
  LessonLoader.prototype.loadExercises = function (exercisePath) {
    var self = this;

    if (self.exerciseCache[exercisePath]) {
      return Promise.resolve(self.exerciseCache[exercisePath]);
    }

    // Use inline data bundle when available (file:// protocol support)
    if (window.__CATALAN_DATA__ && window.__CATALAN_DATA__.files && window.__CATALAN_DATA__.files[exercisePath]) {
      var data = window.__CATALAN_DATA__.files[exercisePath];
      var exercises = Array.isArray(data) ? data : (data.exercises || []);
      self.exerciseCache[exercisePath] = exercises;
      return Promise.resolve(exercises);
    }

    return _fetchJSON(exercisePath)
      .then(function (data) {
        var exercises = Array.isArray(data) ? data : (data.exercises || []);
        self.exerciseCache[exercisePath] = exercises;
        return exercises;
      })
      .catch(function (err) {
        console.error('[LessonLoader] 연습문제 파일 로딩 실패:', exercisePath, err);
        throw new Error('연습문제를 불러올 수 없습니다: ' + escapeHtml(exercisePath));
      });
  };

  /* ----------------------------------------------------------
   *  renderLessonContent(htmlContent, container)
   *  Injects rendered HTML into a DOM element safely.
   * ---------------------------------------------------------- */
  LessonLoader.prototype.renderLessonContent = function (htmlContent, container) {
    if (!container) {
      console.error('[LessonLoader] 렌더링 대상 요소를 찾을 수 없습니다.');
      return;
    }
    container.innerHTML = htmlContent;
  };

  /* ----------------------------------------------------------
   *  getLessonById(lessonId) -> lesson object | null
   *  Convenience: look up a lesson in the cached catalog.
   * ---------------------------------------------------------- */
  LessonLoader.prototype.getLessonById = function (lessonId) {
    if (!this.catalog) return null;

    var lessons = this.catalog.lessons || this.catalog;
    if (!Array.isArray(lessons)) return null;

    for (var i = 0; i < lessons.length; i++) {
      if (lessons[i].id === lessonId) return lessons[i];
    }
    return null;
  };

  /* ----------------------------------------------------------
   *  showError(container, message)
   *  Renders a user-facing error card (Korean).
   * ---------------------------------------------------------- */
  LessonLoader.prototype.showError = function (container, message) {
    if (!container) return;
    container.innerHTML =
      '<div class="error-card">' +
        '<h3>오류가 발생했습니다</h3>' +
        '<p>' + escapeHtml(message || '알 수 없는 오류') + '</p>' +
        '<button onclick="location.hash=\'#dashboard\'" class="btn btn-secondary">대시보드로 돌아가기</button>' +
      '</div>';
  };

  /* ----------------------------------------------------------
   *  Private fetch helpers
   *  Use XMLHttpRequest as a fallback for file:// protocol
   *  where fetch() may be blocked.
   * ---------------------------------------------------------- */
  function _fetchText(url) {
    // Prefer fetch() but fall back to XHR for file:// protocol
    if (typeof fetch === 'function' && location.protocol !== 'file:') {
      return fetch(url).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      });
    }
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onload = function () {
        if (xhr.status === 0 || (xhr.status >= 200 && xhr.status < 400)) {
          resolve(xhr.responseText);
        } else {
          reject(new Error('HTTP ' + xhr.status));
        }
      };
      xhr.onerror = function () {
        reject(new Error('네트워크 오류'));
      };
      xhr.send();
    });
  }

  function _fetchJSON(url) {
    return _fetchText(url).then(function (text) {
      return JSON.parse(text);
    });
  }

  /* ----------------------------------------------------------
   *  Export
   * ---------------------------------------------------------- */
  global.LessonLoader = LessonLoader;

})(window);
