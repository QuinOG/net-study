import { COURSES } from '../data/lessonCatalog';

export const ACTIVE_TRACK_KEY = 'nq-active-track';

export function findCourse(trackId) {
  return COURSES.find((course) => course.id === trackId) || null;
}

/** The course the learner last opened, or Network+ when there is none. */
export function getActiveCourse() {
  let saved = null;
  try { saved = localStorage.getItem(ACTIVE_TRACK_KEY); } catch { /* Storage is blocked. */ }
  return findCourse(saved) || findCourse('network');
}

export function saveActiveTrack(trackId) {
  if (!findCourse(trackId)) return;
  try { localStorage.setItem(ACTIVE_TRACK_KEY, trackId); } catch { /* Storage is blocked. */ }
}
