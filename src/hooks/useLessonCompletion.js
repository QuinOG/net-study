import { useContext, useState } from 'react';
import { UserContext } from '../context/UserContext';
import { getCompletedLessonKeys, markLessonCompleted } from '../data/lessonCatalog';

/** Reads progress from this device and the account, and awards a lesson's XP only once. */
export default function useLessonCompletion(lessonKey, xpReward) {
  const { user, userStats, addXP } = useContext(UserContext);
  const [, refresh] = useState(0);

  // Read storage each time so a completion from another tab also counts.
  const isDone = () =>
    getCompletedLessonKeys(user?.id).includes(lessonKey)
    || (Array.isArray(userStats?.completedLessons) && userStats.completedLessons.includes(lessonKey));

  const complete = () => {
    if (isDone()) return;
    markLessonCompleted(user?.id, lessonKey);
    refresh((count) => count + 1);
    addXP?.(xpReward);
  };

  return [isDone(), complete];
}
