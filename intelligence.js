/**
 * Task Intelligence Engine
 * Hybrid Learning: Historical Excel Dataset (5,000 tasks) + Live User Activity
 * 
 * Features:
 * 1. Checks user's personal activity: If you created a task in this category previously
 *    and didn't finish it before the deadline (it became overdue, incomplete, or shifted),
 *    the engine learns from this live history and warns you next time you create a task.
 * 2. Checks historical Excel dataset baseline for enterprise & development tasks.
 * 3. Suggests realistic deadlines with a 1-click apply button.
 * 4. Stays completely silent (gives nothing) on trivial day-to-day tasks (e.g. "Buy milk").
 */

(() => {
  const CATEGORY_BENCHMARKS = {
    "Studies": {
      avgActual: 9.5,
      medianActual: 7.0,
      minActual: 3.0,
      delayRate: 45.0,
      commonReason: "Topic depth & practical exercises needed"
    },
    "Work": {
      avgActual: 8.5,
      medianActual: 7.0,
      minActual: 2.0,
      delayRate: 38.0,
      commonReason: "Scope Expansion & unexpected blockers"
    },
    "Software Engineering": {
      avgActual: 10.7,
      medianActual: 9.0,
      minActual: 2.0,
      delayRate: 38.6,
      commonReason: "Technical Roadblock"
    },
    "DevOps & Infrastructure": {
      avgActual: 10.7,
      medianActual: 9.0,
      minActual: 2.0,
      delayRate: 37.2,
      commonReason: "Dependency Block"
    },
    "Data Engineering & AI": {
      avgActual: 10.5,
      medianActual: 9.0,
      minActual: 2.0,
      delayRate: 31.7,
      commonReason: "Data pipeline dependencies"
    },
    "Quality Assurance": {
      avgActual: 10.8,
      medianActual: 9.0,
      minActual: 2.0,
      delayRate: 36.4,
      commonReason: "Uncovered edge cases"
    },
    "Product Design": {
      avgActual: 10.7,
      medianActual: 8.0,
      minActual: 2.0,
      delayRate: 37.9,
      commonReason: "Design feedback & iterations"
    },
    "Operations": {
      avgActual: 10.6,
      medianActual: 9.0,
      minActual: 2.0,
      delayRate: 36.7,
      commonReason: "Client Feedback Delay"
    },
    "Finance & Compliance": {
      avgActual: 10.9,
      medianActual: 9.0,
      minActual: 2.0,
      delayRate: 36.6,
      commonReason: "Documentation verification delay"
    },
    "Exercise": {
      avgActual: 5.0,
      medianActual: 4.0,
      minActual: 2.0,
      delayRate: 25.0,
      commonReason: "Physical recovery & routine pacing"
    },
    "Health": {
      avgActual: 5.0,
      medianActual: 4.0,
      minActual: 2.0,
      delayRate: 25.0,
      commonReason: "Routine consistency"
    }
  };

  const STUDY_KEYWORDS = ["study", "learn", "course", "read", "exam", "revise", "practice", "tutorial", "homework", "syllabus", "python", "javascript", "coding", "algorithm"];

  const BENCHMARKS = {
    tasks: {
      "review database indexing": { count: 46, avgActual: 11.9, medianActual: 8.5, minActual: 2.0, maxActual: 30.0, delayRate: 37.0, commonReason: "Scope Expansion" },
      "deploy dashboard ui": { count: 41, avgActual: 11.9, medianActual: 12.0, minActual: 1.0, maxActual: 35.0, delayRate: 39.0, commonReason: "Scope Expansion" },
      "analyze api gateway": { count: 55, avgActual: 9.3, medianActual: 7.0, minActual: 1.0, maxActual: 25.0, delayRate: 30.9, commonReason: "Scope Expansion" },
      "deploy database indexing": { count: 52, avgActual: 12.2, medianActual: 11.0, minActual: 2.0, maxActual: 36.0, delayRate: 36.5, commonReason: "Client Feedback Delay" },
      "design performance profiling": { count: 49, avgActual: 7.8, medianActual: 7.0, minActual: 1.0, maxActual: 20.0, delayRate: 36.7, commonReason: "Client Feedback Delay" },
      "deploy billing pipeline": { count: 58, avgActual: 11.1, medianActual: 9.5, minActual: 1.0, maxActual: 36.0, delayRate: 41.4, commonReason: "Dependency Block" },
      "review user onboarding flow": { count: 49, avgActual: 11.9, medianActual: 11.0, minActual: 1.0, maxActual: 29.0, delayRate: 51.0, commonReason: "Client Feedback Delay" },
      "design user onboarding flow": { count: 50, avgActual: 10.9, medianActual: 9.0, minActual: 1.0, maxActual: 29.0, delayRate: 40.0, commonReason: "Scope Expansion" },
      "migrate cloud storage cluster": { count: 44, avgActual: 10.3, medianActual: 8.5, minActual: 1.0, maxActual: 33.0, delayRate: 45.5, commonReason: "Client Feedback Delay" },
      "automate quarterly audit report": { count: 50, avgActual: 10.0, medianActual: 8.5, minActual: 2.0, maxActual: 30.0, delayRate: 44.0, commonReason: "Scope Expansion" },
      "automate cloud storage cluster": { count: 52, avgActual: 12.3, medianActual: 12.0, minActual: 1.0, maxActual: 36.0, delayRate: 53.8, commonReason: "Technical Roadblock" },
      "optimize database indexing": { count: 46, avgActual: 10.7, medianActual: 8.0, minActual: 2.0, maxActual: 30.0, delayRate: 39.1, commonReason: "Client Feedback Delay" },
      "audit billing pipeline": { count: 48, avgActual: 11.0, medianActual: 10.0, minActual: 1.0, maxActual: 33.0, delayRate: 37.5, commonReason: "Technical Roadblock" },
      "refactor database indexing": { count: 58, avgActual: 12.0, medianActual: 9.0, minActual: 1.0, maxActual: 38.0, delayRate: 32.8, commonReason: "Resource Reallocation" },
      "automate user onboarding flow": { count: 62, avgActual: 9.1, medianActual: 8.0, minActual: 1.0, maxActual: 27.0, delayRate: 32.3, commonReason: "Client Feedback Delay" },
      "refactor user onboarding flow": { count: 61, avgActual: 10.4, medianActual: 9.0, minActual: 1.0, maxActual: 34.0, delayRate: 37.7, commonReason: "Client Feedback Delay" },
      "design auth service": { count: 44, avgActual: 11.1, medianActual: 9.0, minActual: 1.0, maxActual: 26.0, delayRate: 29.5, commonReason: "Scope Expansion" },
      "migrate database indexing": { count: 47, avgActual: 11.4, medianActual: 10.0, minActual: 1.0, maxActual: 35.0, delayRate: 40.4, commonReason: "Scope Expansion" },
      "refactor security patch": { count: 46, avgActual: 11.2, medianActual: 9.0, minActual: 2.0, maxActual: 29.0, delayRate: 37.0, commonReason: "Scope Expansion" },
      "refactor performance profiling": { count: 46, avgActual: 12.7, medianActual: 12.0, minActual: 1.0, maxActual: 32.0, delayRate: 47.8, commonReason: "Scope Expansion" },
      "deploy performance profiling": { count: 51, avgActual: 10.4, medianActual: 9.0, minActual: 1.0, maxActual: 30.0, delayRate: 41.2, commonReason: "Resource Reallocation" },
      "audit auth service": { count: 45, avgActual: 11.0, medianActual: 8.0, minActual: 1.0, maxActual: 37.0, delayRate: 31.1, commonReason: "Client Feedback Delay" },
      "review performance profiling": { count: 52, avgActual: 12.8, medianActual: 10.5, minActual: 2.0, maxActual: 35.0, delayRate: 48.1, commonReason: "Resource Reallocation" },
      "audit user onboarding flow": { count: 39, avgActual: 10.6, medianActual: 9.0, minActual: 1.0, maxActual: 34.0, delayRate: 43.6, commonReason: "Resource Reallocation" },
      "analyze cloud storage cluster": { count: 56, avgActual: 9.4, medianActual: 8.5, minActual: 1.0, maxActual: 24.0, delayRate: 26.8, commonReason: "Scope Expansion" },
      "analyze dashboard ui": { count: 45, avgActual: 10.9, medianActual: 9.0, minActual: 1.0, maxActual: 24.0, delayRate: 31.1, commonReason: "Client Feedback Delay" },
      "implement user onboarding flow": { count: 50, avgActual: 10.1, medianActual: 9.0, minActual: 1.0, maxActual: 24.0, delayRate: 32.0, commonReason: "Resource Reallocation" },
      "migrate api gateway": { count: 53, avgActual: 10.9, medianActual: 8.0, minActual: 1.0, maxActual: 33.0, delayRate: 35.8, commonReason: "Scope Expansion" },
      "audit api gateway": { count: 48, avgActual: 11.0, medianActual: 9.0, minActual: 1.0, maxActual: 25.0, delayRate: 41.7, commonReason: "Dependency Block" },
      "migrate auth service": { count: 53, avgActual: 10.5, medianActual: 8.0, minActual: 1.0, maxActual: 29.0, delayRate: 37.7, commonReason: "Client Feedback Delay" },
      "implement quarterly audit report": { count: 50, avgActual: 10.7, medianActual: 10.0, minActual: 1.0, maxActual: 32.0, delayRate: 40.0, commonReason: "Scope Expansion" },
      "refactor quarterly audit report": { count: 48, avgActual: 9.1, medianActual: 8.0, minActual: 1.0, maxActual: 35.0, delayRate: 35.4, commonReason: "Technical Roadblock" },
      "deploy api gateway": { count: 44, avgActual: 11.9, medianActual: 11.0, minActual: 1.0, maxActual: 27.0, delayRate: 40.9, commonReason: "Scope Expansion" },
      "automate performance profiling": { count: 55, avgActual: 11.6, medianActual: 10.0, minActual: 1.0, maxActual: 30.0, delayRate: 40.0, commonReason: "Resource Reallocation" },
      "review security patch": { count: 49, avgActual: 10.0, medianActual: 7.0, minActual: 1.0, maxActual: 28.0, delayRate: 30.6, commonReason: "Technical Roadblock" },
      "audit quarterly audit report": { count: 49, avgActual: 10.5, medianActual: 8.0, minActual: 1.0, maxActual: 31.0, delayRate: 32.7, commonReason: "Client Feedback Delay" },
      "deploy security patch": { count: 53, avgActual: 9.2, medianActual: 8.0, minActual: 1.0, maxActual: 26.0, delayRate: 28.3, commonReason: "Scope Expansion" },
      "refactor dashboard ui": { count: 46, avgActual: 9.8, medianActual: 9.0, minActual: 1.0, maxActual: 27.0, delayRate: 28.3, commonReason: "Client Feedback Delay" },
      "optimize performance profiling": { count: 60, avgActual: 11.9, medianActual: 9.0, minActual: 2.0, maxActual: 33.0, delayRate: 41.7, commonReason: "Scope Expansion" },
      "implement billing pipeline": { count: 50, avgActual: 9.9, medianActual: 8.0, minActual: 1.0, maxActual: 36.0, delayRate: 24.0, commonReason: "Client Feedback Delay" },
      "implement dashboard ui": { count: 53, avgActual: 11.1, medianActual: 8.0, minActual: 1.0, maxActual: 33.0, delayRate: 35.8, commonReason: "Technical Roadblock" },
      "refactor api gateway": { count: 47, avgActual: 9.8, medianActual: 9.0, minActual: 1.0, maxActual: 29.0, delayRate: 36.2, commonReason: "Technical Roadblock" },
      "implement security patch": { count: 49, avgActual: 10.8, medianActual: 8.0, minActual: 1.0, maxActual: 33.0, delayRate: 42.9, commonReason: "Dependency Block" },
      "refactor auth service": { count: 48, avgActual: 11.4, medianActual: 10.5, minActual: 2.0, maxActual: 31.0, delayRate: 43.8, commonReason: "Scope Expansion" },
      "migrate quarterly audit report": { count: 56, avgActual: 10.9, medianActual: 9.5, minActual: 1.0, maxActual: 25.0, delayRate: 37.5, commonReason: "Client Feedback Delay" },
      "refactor billing pipeline": { count: 55, avgActual: 12.0, medianActual: 10.0, minActual: 1.0, maxActual: 33.0, delayRate: 40.0, commonReason: "Dependency Block" },
      "design cloud storage cluster": { count: 41, avgActual: 11.3, medianActual: 10.0, minActual: 1.0, maxActual: 36.0, delayRate: 36.6, commonReason: "Scope Expansion" },
      "refactor cloud storage cluster": { count: 50, avgActual: 9.8, medianActual: 8.0, minActual: 1.0, maxActual: 32.0, delayRate: 38.0, commonReason: "Dependency Block" },
      "analyze user onboarding flow": { count: 38, avgActual: 8.8, medianActual: 7.0, minActual: 1.0, maxActual: 26.0, delayRate: 28.9, commonReason: "Client Feedback Delay" },
      "implement performance profiling": { count: 44, avgActual: 12.3, medianActual: 12.0, minActual: 2.0, maxActual: 32.0, delayRate: 47.7, commonReason: "Client Feedback Delay" },
      "analyze security patch": { count: 46, avgActual: 11.1, medianActual: 10.0, minActual: 1.0, maxActual: 25.0, delayRate: 28.3, commonReason: "Dependency Block" },
      "analyze database indexing": { count: 48, avgActual: 9.5, medianActual: 8.0, minActual: 1.0, maxActual: 23.0, delayRate: 31.2, commonReason: "Resource Reallocation" },
      "design database indexing": { count: 50, avgActual: 9.9, medianActual: 8.0, minActual: 1.0, maxActual: 31.0, delayRate: 30.0, commonReason: "Scope Expansion" },
      "implement database indexing": { count: 46, avgActual: 11.7, medianActual: 10.0, minActual: 1.0, maxActual: 35.0, delayRate: 47.8, commonReason: "Resource Reallocation" },
      "implement cloud storage cluster": { count: 51, avgActual: 11.3, medianActual: 8.0, minActual: 2.0, maxActual: 35.0, delayRate: 35.3, commonReason: "Resource Reallocation" },
      "optimize quarterly audit report": { count: 64, avgActual: 11.4, medianActual: 9.0, minActual: 1.0, maxActual: 34.0, delayRate: 34.4, commonReason: "Resource Reallocation" },
      "deploy cloud storage cluster": { count: 52, avgActual: 9.8, medianActual: 9.0, minActual: 1.0, maxActual: 28.0, delayRate: 36.5, commonReason: "Resource Reallocation" },
      "design quarterly audit report": { count: 44, avgActual: 10.7, medianActual: 9.0, minActual: 1.0, maxActual: 31.0, delayRate: 45.5, commonReason: "Technical Roadblock" },
      "review billing pipeline": { count: 59, avgActual: 10.3, medianActual: 8.0, minActual: 1.0, maxActual: 34.0, delayRate: 39.0, commonReason: "Dependency Block" },
      "deploy user onboarding flow": { count: 56, avgActual: 12.1, medianActual: 9.0, minActual: 1.0, maxActual: 34.0, delayRate: 39.3, commonReason: "Client Feedback Delay" },
      "automate dashboard ui": { count: 53, avgActual: 10.4, medianActual: 8.0, minActual: 1.0, maxActual: 33.0, delayRate: 34.0, commonReason: "Client Feedback Delay" },
      "design billing pipeline": { count: 51, avgActual: 11.0, medianActual: 10.0, minActual: 1.0, maxActual: 23.0, delayRate: 31.4, commonReason: "Resource Reallocation" },
      "review api gateway": { count: 70, avgActual: 11.2, medianActual: 10.0, minActual: 1.0, maxActual: 31.0, delayRate: 35.7, commonReason: "Resource Reallocation" },
      "audit database indexing": { count: 56, avgActual: 11.9, medianActual: 9.5, minActual: 1.0, maxActual: 33.0, delayRate: 46.4, commonReason: "Technical Roadblock" },
      "optimize cloud storage cluster": { count: 49, avgActual: 10.9, medianActual: 8.0, minActual: 1.0, maxActual: 32.0, delayRate: 26.5, commonReason: "Scope Expansion" },
      "review quarterly audit report": { count: 50, avgActual: 11.2, medianActual: 8.5, minActual: 1.0, maxActual: 32.0, delayRate: 46.0, commonReason: "Resource Reallocation" },
      "review cloud storage cluster": { count: 53, avgActual: 11.0, medianActual: 9.0, minActual: 1.0, maxActual: 27.0, delayRate: 32.1, commonReason: "Scope Expansion" },
      "optimize user onboarding flow": { count: 46, avgActual: 11.0, medianActual: 8.5, minActual: 1.0, maxActual: 29.0, delayRate: 28.3, commonReason: "Scope Expansion" },
      "deploy quarterly audit report": { count: 58, avgActual: 10.1, medianActual: 10.0, minActual: 1.0, maxActual: 25.0, delayRate: 41.4, commonReason: "Scope Expansion" },
      "migrate user onboarding flow": { count: 54, avgActual: 9.6, medianActual: 7.5, minActual: 1.0, maxActual: 34.0, delayRate: 29.6, commonReason: "Resource Reallocation" },
      "optimize security patch": { count: 51, avgActual: 11.7, medianActual: 10.0, minActual: 1.0, maxActual: 29.0, delayRate: 47.1, commonReason: "Technical Roadblock" },
      "design security patch": { count: 57, avgActual: 10.8, medianActual: 9.0, minActual: 1.0, maxActual: 26.0, delayRate: 35.1, commonReason: "Dependency Block" },
      "review dashboard ui": { count: 44, avgActual: 11.2, medianActual: 9.5, minActual: 1.0, maxActual: 33.0, delayRate: 52.3, commonReason: "Resource Reallocation" },
      "design dashboard ui": { count: 55, avgActual: 12.5, medianActual: 9.0, minActual: 1.0, maxActual: 29.0, delayRate: 40.0, commonReason: "Client Feedback Delay" },
      "analyze performance profiling": { count: 53, avgActual: 10.8, medianActual: 11.0, minActual: 1.0, maxActual: 29.0, delayRate: 35.8, commonReason: "Technical Roadblock" },
      "review auth service": { count: 55, avgActual: 9.8, medianActual: 9.0, minActual: 1.0, maxActual: 31.0, delayRate: 32.7, commonReason: "Client Feedback Delay" },
      "automate billing pipeline": { count: 61, avgActual: 11.4, medianActual: 11.0, minActual: 1.0, maxActual: 26.0, delayRate: 27.9, commonReason: "Client Feedback Delay" },
      "automate api gateway": { count: 67, avgActual: 10.0, medianActual: 9.0, minActual: 1.0, maxActual: 26.0, delayRate: 26.9, commonReason: "Scope Expansion" },
      "migrate security patch": { count: 49, avgActual: 10.2, medianActual: 8.0, minActual: 1.0, maxActual: 29.0, delayRate: 38.8, commonReason: "Client Feedback Delay" },
      "audit performance profiling": { count: 43, avgActual: 10.0, medianActual: 8.0, minActual: 1.0, maxActual: 28.0, delayRate: 32.6, commonReason: "Scope Expansion" },
      "implement api gateway": { count: 51, avgActual: 10.7, medianActual: 9.0, minActual: 1.0, maxActual: 27.0, delayRate: 41.2, commonReason: "Technical Roadblock" },
      "optimize api gateway": { count: 53, avgActual: 11.4, medianActual: 9.0, minActual: 1.0, maxActual: 31.0, delayRate: 39.6, commonReason: "Dependency Block" },
      "optimize billing pipeline": { count: 46, avgActual: 9.8, medianActual: 8.0, minActual: 1.0, maxActual: 28.0, delayRate: 30.4, commonReason: "Dependency Block" },
      "migrate billing pipeline": { count: 54, avgActual: 9.0, medianActual: 7.0, minActual: 1.0, maxActual: 29.0, delayRate: 29.6, commonReason: "Resource Reallocation" },
      "automate security patch": { count: 46, avgActual: 10.8, medianActual: 8.5, minActual: 1.0, maxActual: 30.0, delayRate: 41.3, commonReason: "Client Feedback Delay" },
      "deploy auth service": { count: 42, avgActual: 10.9, medianActual: 9.0, minActual: 1.0, maxActual: 28.0, delayRate: 38.1, commonReason: "Resource Reallocation" },
      "optimize auth service": { count: 54, avgActual: 10.8, medianActual: 8.0, minActual: 1.0, maxActual: 36.0, delayRate: 29.6, commonReason: "Scope Expansion" },
      "design api gateway": { count: 49, avgActual: 11.8, medianActual: 8.0, minActual: 1.0, maxActual: 34.0, delayRate: 42.9, commonReason: "Resource Reallocation" },
      "audit dashboard ui": { count: 51, avgActual: 10.5, medianActual: 9.0, minActual: 1.0, maxActual: 27.0, delayRate: 33.3, commonReason: "Dependency Block" },
      "automate auth service": { count: 49, avgActual: 9.4, medianActual: 9.0, minActual: 2.0, maxActual: 23.0, delayRate: 28.6, commonReason: "Client Feedback Delay" },
      "audit security patch": { count: 35, avgActual: 9.4, medianActual: 8.0, minActual: 1.0, maxActual: 24.0, delayRate: 31.4, commonReason: "Scope Expansion" },
      "optimize dashboard ui": { count: 45, avgActual: 10.2, medianActual: 8.0, minActual: 2.0, maxActual: 33.0, delayRate: 33.3, commonReason: "Dependency Block" },
      "analyze auth service": { count: 43, avgActual: 8.7, medianActual: 8.0, minActual: 1.0, maxActual: 25.0, delayRate: 18.6, commonReason: "Resource Reallocation" },
      "implement auth service": { count: 42, avgActual: 12.6, medianActual: 11.0, minActual: 1.0, maxActual: 35.0, delayRate: 40.5, commonReason: "Dependency Block" },
      "migrate performance profiling": { count: 48, avgActual: 9.6, medianActual: 9.0, minActual: 1.0, maxActual: 28.0, delayRate: 29.2, commonReason: "Client Feedback Delay" },
      "analyze quarterly audit report": { count: 37, avgActual: 11.3, medianActual: 9.0, minActual: 3.0, maxActual: 35.0, delayRate: 43.2, commonReason: "Scope Expansion" },
      "analyze billing pipeline": { count: 57, avgActual: 10.5, medianActual: 9.0, minActual: 1.0, maxActual: 33.0, delayRate: 35.1, commonReason: "Client Feedback Delay" },
      "automate database indexing": { count: 37, avgActual: 9.3, medianActual: 8.0, minActual: 1.0, maxActual: 22.0, delayRate: 32.4, commonReason: "Technical Roadblock" },
      "migrate dashboard ui": { count: 37, avgActual: 10.8, medianActual: 8.0, minActual: 2.0, maxActual: 32.0, delayRate: 24.3, commonReason: "Dependency Block" },
      "audit cloud storage cluster": { count: 52, avgActual: 11.7, medianActual: 10.0, minActual: 2.0, maxActual: 30.0, delayRate: 30.8, commonReason: "Scope Expansion" }
    }
  };

  function normalize(str) {
    return String(str || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
  }

  function toISODate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function calculateTargetDate(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return toISODate(d);
  }

  /**
   * Hybrid Analyzer:
   * 1. Personal History (Highest Priority):
   *    - Checks if the user previously created a task in this category (or with this title)
   *      and did NOT finish it before the deadline (overdue, incomplete, or shifted).
   * 2. Historical Dataset Benchmarks (Baseline):
   *    - Checks against the 5,000 tasks dataset.
   * 3. Category & Study Benchmarks:
   *    - Checks general category pacing.
   */
  function findPreviousTaskHistory(title, categoryName = "", userTasks = [], editingId = null) {
    const cleanTitle = normalize(title);
    if (!cleanTitle || cleanTitle.length < 2) return null;
    const words = cleanTitle.split(/\s+/).filter(w => w.length > 2);

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const todayStr = toISODate(now);

    // =========================================================================
    // PRIORITY 1: USER'S LIVE PERSONAL HISTORY
    // =========================================================================
    if (Array.isArray(userTasks) && userTasks.length) {
      // 1A. Check if this exact / similar task title was created by user previously
      for (const t of userTasks) {
        if (editingId && t.id === editingId) continue;
        const pastClean = normalize(t.title);
        if (pastClean && (cleanTitle === pastClean || (cleanTitle.length >= 4 && (cleanTitle.includes(pastClean) || pastClean.includes(cleanTitle))))) {
          const isOverdue = !t.achieved && t.deadline < todayStr;
          const wasShifted = (t.shiftCount || 0) > 0;
          const completionTime = t.completedAt || t.updatedAt;
          const completedLate = t.achieved && completionTime && (toISODate(new Date(completionTime)) > t.deadline);
          const completedOnTime = t.achieved && !completedLate && !wasShifted;

          // IF PREVIOUSLY ALREADY COMPLETED ON TIME: LEAVE IT!
          if (completedOnTime) {
            return {
              source: "already_completed_on_time",
              leaveIt: true
            };
          }

          const daysElapsed = t.createdAt
            ? Math.max(2, Math.round((Date.now() - t.createdAt) / 86400000))
            : 7;

          if (isOverdue || wasShifted || completedLate) {
            return {
              source: "user_personal_task_missed",
              taskName: t.title,
              stat: {
                avgActual: daysElapsed,
                medianActual: daysElapsed,
                minActual: Math.max(2, Math.round(daysElapsed * 0.7)),
                delayRate: 100.0,
                commonReason: isOverdue ? "Deadline missed (currently overdue)" : "Previous deadline was postponed"
              },
              personalContext: {
                previousTaskTitle: t.title,
                previousDeadline: t.deadline,
                isOverdue,
                wasShifted
              }
            };
          }
        }
      }

      // 1B. Check if the user previously created ANY task in this CATEGORY and didn't finish it before deadline
      if (categoryName && categoryName !== "Other") {
        const catTasks = userTasks.filter(t => t.category === categoryName && (!editingId || t.id !== editingId));
        const missedCatTasks = catTasks.filter(t => {
          const isOverdue = !t.achieved && t.deadline < todayStr;
          const wasShifted = (t.shiftCount || 0) > 0;
          const completionTime = t.completedAt || t.updatedAt;
          const completedLate = t.achieved && completionTime && (toISODate(new Date(completionTime)) > t.deadline);
          return isOverdue || wasShifted || completedLate;
        });

        if (missedCatTasks.length > 0) {
          const latestMissed = missedCatTasks[missedCatTasks.length - 1];
          const daysTaken = latestMissed.createdAt
            ? Math.max(3, Math.round((Date.now() - latestMissed.createdAt) / 86400000))
            : 7;

          return {
            source: "user_personal_category_missed",
            taskName: `${categoryName} (${latestMissed.title})`,
            stat: {
              avgActual: Math.max(daysTaken, CATEGORY_BENCHMARKS[categoryName]?.avgActual || 7),
              medianActual: Math.max(daysTaken, CATEGORY_BENCHMARKS[categoryName]?.medianActual || 7),
              minActual: Math.max(3, CATEGORY_BENCHMARKS[categoryName]?.minActual || 3),
              delayRate: Math.round((missedCatTasks.length / catTasks.length) * 100),
              commonReason: `Previous ${categoryName} task "${latestMissed.title}" was not completed before its deadline`
            },
            personalContext: {
              categoryName,
              previousTaskTitle: latestMissed.title,
              previousDeadline: latestMissed.deadline,
              missedCount: missedCatTasks.length,
              totalInCat: catTasks.length
            }
          };
        }
      }
    }

    // =========================================================================
    // PRIORITY 2: HISTORICAL EXCEL DATASET (5,000 TASKS BASELINE)
    // =========================================================================
    for (const [key, stat] of Object.entries(BENCHMARKS.tasks)) {
      if (cleanTitle === key || cleanTitle.includes(key) || key.includes(cleanTitle)) {
        return {
          source: "dataset_task",
          taskName: key,
          stat
        };
      }
    }

    // Significant token match against known enterprise tasks
    for (const [key, stat] of Object.entries(BENCHMARKS.tasks)) {
      const keyWords = key.split(/\s+/);
      const overlap = words.filter(w => keyWords.includes(w)).length;
      if (overlap >= 2) {
        return {
          source: "dataset_task",
          taskName: key,
          stat
        };
      }
    }

    // =========================================================================
    // PRIORITY 3: STUDIES & CATEGORY BENCHMARKS
    // =========================================================================
    const isStudyTask = categoryName === "Studies" || words.some(w => STUDY_KEYWORDS.includes(w));
    if (isStudyTask) {
      const topic = words.filter(w => !["study", "learn", "course", "read"].includes(w)).join(" ") || "study topic";
      return {
        source: "study_intelligence",
        taskName: topic ? `study ${topic}` : "Studies",
        stat: CATEGORY_BENCHMARKS["Studies"]
      };
    }

    if (categoryName && CATEGORY_BENCHMARKS[categoryName] && categoryName !== "Other") {
      return {
        source: "category_intelligence",
        taskName: `${categoryName} task`,
        stat: CATEGORY_BENCHMARKS[categoryName]
      };
    }

    // Simple day-to-day task with no missed history -> return null (give nothing)
    return null;
  }

  function evaluateFeasibility(title, deadlineStr, categoryName = "Other", userTasks = [], editingId = null) {
    if (!title || !deadlineStr) return null;

    const [y, m, d] = String(deadlineStr).split("-").map(Number);
    const deadlineDate = new Date(y, (m || 1) - 1, d || 1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const leadDays = Math.round((deadlineDate - today) / 86400000);
    if (isNaN(leadDays) || leadDays < 0) return null;

    const prevHistory = findPreviousTaskHistory(title, categoryName, userTasks, editingId);
    if (!prevHistory || prevHistory.leaveIt) {
      // If new task (not yet created) OR already completed on time: LEAVE IT (give nothing)!
      return null;
    }

    const escapeText = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const stat = prevHistory.stat;
    const taskDisplayName = prevHistory.taskName;
    const suggestedDays = Math.max(3, Math.ceil(stat.medianActual || stat.avgActual || 7));
    const suggestedDate = calculateTargetDate(suggestedDays);

    const isOneDayDeadline = leadDays <= 1;
    const isUnrealistic = leadDays < stat.minActual || leadDays < (stat.medianActual * 0.5);

    if (isOneDayDeadline || isUnrealistic) {
      let warningTitle = isOneDayDeadline ? "Previous Task History: 1-Day Deadline Warning" : "Feasibility Warning: Unrealistic Deadline";
      let message = "";

      // Dynamic message based on whether it came from live user activity or Excel baseline:
      if (prevHistory.source === "user_personal_task_missed") {
        warningTitle = "Personal History: You Missed This Deadline Previously";
        message = `In your recent tasks, you created <strong>"${escapeText(prevHistory.personalContext.previousTaskTitle)}"</strong>, but <strong>did not complete it before the deadline</strong>. It took over <strong>${stat.avgActual} days</strong>. This short deadline may likely result in another missed deadline.`;
      } else if (prevHistory.source === "user_personal_category_missed") {
        warningTitle = `Personal History: Missed Deadlines in ${prevHistory.personalContext.categoryName}`;
        message = `In your <strong>${prevHistory.personalContext.categoryName}</strong> tasks, you previously created <strong>"${escapeText(prevHistory.personalContext.previousTaskTitle)}"</strong> with a tight deadline, but <strong>did not complete it before the deadline</strong>. Based on your personal pattern, tasks in ${prevHistory.personalContext.categoryName} take at least <strong>${suggestedDays} days</strong>.`;
      } else {
        message = `Last time this kind of task (<strong>"${escapeText(taskDisplayName)}"</strong>) was scheduled, it took an average of <strong>${stat.avgActual} days</strong> to finish. With this short deadline, such tasks were not completed in time and got delayed (roadblock: <em>${stat.commonReason}</em>). Please change this deadline.`;
      }

      return {
        isRisky: true,
        riskLevel: isOneDayDeadline ? "critical" : "warning",
        isNewTask: false,
        source: prevHistory.source,
        leadDays,
        taskName: taskDisplayName,
        stat,
        suggestedDays,
        suggestedDate,
        title: warningTitle,
        message,
        recommendation: `Suggested realistic deadline: <strong>${suggestedDays} days</strong> (${suggestedDate}).`
      };
    }

    return {
      isRisky: false,
      riskLevel: "safe",
      isNewTask: false,
      leadDays,
      taskName: taskDisplayName,
      stat,
      suggestedDays,
      suggestedDate,
      title: "Deadline Aligns with Previous History",
      message: `Past tasks for "${escapeText(taskDisplayName)}" took ~${stat.avgActual} days. Your ${leadDays}-day deadline looks realistic.`
    };
  }

  window.TaskIntelligence = {
    evaluateFeasibility,
    findPreviousTaskHistory,
    BENCHMARKS,
    CATEGORY_BENCHMARKS
  };
})();
