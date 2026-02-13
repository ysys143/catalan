# Barcelona Language Learning - React + Tailwind Modernization Spec

## Tech Stack
- Vite 5.x + React 18 + TypeScript
- Tailwind CSS 3.x (dark mode via class)
- React Router 6.x (HashRouter for file:// compat)
- No additional runtime dependencies

## Architecture
- Component-based SPA with 3 pages: Dashboard, LessonView, QuizView
- State: React Context + useReducer for progress (localStorage persistence)
- Data: Vite import.meta.glob for MD/JSON at build time (no runtime fetch)
- Scoring: Pure function port of existing 5-tier fuzzy scoring

## Key Decisions
1. Port parseMarkdown as-is (130 lines, no library needed)
2. Keep localStorage key 'catalan-progress' for backward compat
3. base: './' in Vite for file:// protocol support
4. Dark mode via Tailwind 'class' strategy with system preference default
5. All Korean UI strings preserved exactly
6. Exercise normalization: question->prompt, context->sentence at import time
7. All content files (20 MD + 20 JSON) kept in place, imported at build time

## File Structure
src/main.tsx, App.tsx, index.css
src/pages/ - Dashboard, LessonView, QuizView
src/components/ - AppHeader, StatsBar, FilterTabs, LessonCard, CategorySection, Badge, QuizProgress, TranslationExercise, MultipleChoiceExercise, FillBlankExercise, SpecialCharPalette, FeedbackCard, QuizSummary, LessonNav, LessonContent
src/context/ - ProgressContext
src/hooks/ - useProgress, useQuiz
src/lib/ - scoring, textUtils, markdown, normalizeExercise
src/data/ - catalog, lessons, exercises
src/types/ - lesson, exercise, progress
