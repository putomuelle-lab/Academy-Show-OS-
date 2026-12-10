/**
 * Validates per-course lesson progress before persisting it in D1.
 * Accepted values are arrays of "moduleIndex-lessonIndex" keys.
 */
export function sanitizeCourseProgress(input) {
  const clean = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return clean;
  for (const [courseId, value] of Object.entries(input).slice(0, 100)) {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(courseId) || !Array.isArray(value)) continue;
    clean[courseId] = [...new Set(value.filter(key =>
      typeof key === "string" && /^\d{1,2}-\d{1,2}$/.test(key)
    ))].slice(0, 200);
  }
  return clean;
}
