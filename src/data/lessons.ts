/**
 * Lesson content loader.
 * Uses Vite's import.meta.glob to eagerly import all lesson markdown files
 * as raw strings.
 */

const modules = import.meta.glob<string>(
  '../../lessons/**/*.md',
  { eager: true, query: '?raw', import: 'default' },
)

/**
 * Get the raw markdown content for a lesson by its contentPath.
 * The contentPath is relative to the project root, e.g.
 * "lessons/grammar/01-basics-catalan.md"
 */
export function getLessonContent(contentPath: string): string | undefined {
  // import.meta.glob keys are relative to this file's directory,
  // e.g. "../../lessons/grammar/01-basics-catalan.md"
  const key = `../../${contentPath}`
  return modules[key]
}
