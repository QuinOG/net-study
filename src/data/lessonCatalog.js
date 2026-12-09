export const LESSON_MODULES = [
  {
    id: '1',
    slug: 'module1',
    title: 'Introduction to Networking Concepts',
    description: 'Learn the core concepts and history behind modern computer networks.',
    skillLevel: 'Foundational',
    xpReward: 200,
    tags: ['Basics', 'Theory', 'History'],
    completionBadge: 'Network Pioneer',
    lessons: [
      {
        id: '1',
        moduleId: '1',
        key: 'module1_lesson1',
        file: '/modules/module1_lesson1.md',
        title: 'Foundation of Computer Networks',
        description: 'Understand what computer networks are and why they are essential in modern computing.',
        duration: '20-25 min',
        difficulty: 'Beginner',
        xpReward: 100,
        relatedGame: { slug: 'acronym', label: 'Tech Acronym Quiz' },
        path: '/dashboard/learning/module/1/lesson/1',
      },
      {
        id: '2',
        moduleId: '1',
        key: 'module1_lesson2',
        file: '/modules/module1_lesson2.md',
        title: 'Brief History of Computer Networks',
        description: 'Trace how computer networks evolved from early research links to the modern internet.',
        duration: '25-30 min',
        difficulty: 'Beginner',
        xpReward: 100,
        relatedGame: { slug: 'protocol', label: 'Protocol Matcher' },
        path: '/dashboard/learning/module/1/lesson/2',
      },
    ],
  },
  {
    id: '2',
    slug: 'module2',
    title: 'Routing and Switching Essentials',
    description: 'Master VLANs, inter-VLAN routing, Spanning Tree Protocol, and dynamic routing fundamentals.',
    skillLevel: 'Intermediate',
    xpReward: 750,
    tags: ['VLANs', 'Switching', 'Routing', 'OSPF'],
    completionBadge: 'Routing Specialist',
    lessons: [
      {
        id: '1',
        moduleId: '2',
        key: 'module2_lesson1',
        file: '/modules/module2_lesson1.md',
        title: 'VLANs Fundamentals',
        description: 'Understand the purpose, implementation, and benefits of Virtual Local Area Networks in switched networks.',
        duration: '30-35 min',
        difficulty: 'Intermediate',
        xpReward: 150,
        relatedGame: { slug: 'port', label: 'Port Number Game' },
        path: '/dashboard/learning/module/2/lesson/1',
      },
      {
        id: '2',
        moduleId: '2',
        key: 'module2_lesson2',
        file: '/modules/module2_lesson2.md',
        title: 'Inter-VLAN Routing',
        description: 'Compare methods and best practices for enabling communication between different VLANs.',
        duration: '30-35 min',
        difficulty: 'Intermediate',
        xpReward: 150,
        relatedGame: { slug: 'subnet', label: 'Subnetting Challenge' },
        path: '/dashboard/learning/module/2/lesson/2',
      },
      {
        id: '3',
        moduleId: '2',
        key: 'module2_lesson3',
        file: '/modules/module2_lesson3.md',
        title: 'Spanning Tree Protocol',
        description: 'Prevent Layer 2 loops while preserving redundant switched paths using STP.',
        duration: '35-40 min',
        difficulty: 'Intermediate',
        xpReward: 150,
        relatedGame: { slug: 'protocol', label: 'Protocol Matcher' },
        path: '/dashboard/learning/module/2/lesson/3',
      },
      {
        id: '4',
        moduleId: '2',
        key: 'module2_lesson4',
        file: '/modules/module2_lesson4.md',
        title: 'Routing Protocols Introduction',
        description: 'Explore how routers learn routes and choose optimal paths across network segments.',
        duration: '35-40 min',
        difficulty: 'Intermediate',
        xpReward: 150,
        relatedGame: { slug: 'command', label: 'Command Line Challenge' },
        path: '/dashboard/learning/module/2/lesson/4',
      },
      {
        id: '5',
        moduleId: '2',
        key: 'module2_lesson5',
        file: '/modules/module2_lesson5.md',
        title: 'RIP and OSPF Basics',
        description: 'Compare distance-vector and link-state routing with hands-on RIP and OSPF concepts.',
        duration: '40-45 min',
        difficulty: 'Intermediate',
        xpReward: 150,
        relatedGame: { slug: 'subnet', label: 'Subnetting Challenge' },
        path: '/dashboard/learning/module/2/lesson/5',
      },
    ],
  },
];

export const ALL_LESSONS = LESSON_MODULES.flatMap((mod) => mod.lessons);

export function findLesson(moduleId, lessonId) {
  return ALL_LESSONS.find(
    (lesson) => lesson.moduleId === String(moduleId) && lesson.id === String(lessonId)
  ) || null;
}

export function getNextLesson(moduleId, lessonId) {
  const index = ALL_LESSONS.findIndex(
    (lesson) => lesson.moduleId === String(moduleId) && lesson.id === String(lessonId)
  );
  if (index === -1 || index + 1 >= ALL_LESSONS.length) return null;
  return ALL_LESSONS[index + 1];
}

export function getCompletedLessonKeys(userId) {
  const scopedKey = `completedLessons_${userId || 'guest'}`;
  try {
    const scoped = JSON.parse(localStorage.getItem(scopedKey) || 'null');
    if (Array.isArray(scoped)) return scoped;
    const legacy = JSON.parse(localStorage.getItem('completedLessons') || '[]');
    return Array.isArray(legacy) ? legacy : [];
  } catch {
    return [];
  }
}

export function markLessonCompleted(userId, lessonKey) {
  const scopedKey = `completedLessons_${userId || 'guest'}`;
  const existing = getCompletedLessonKeys(userId);
  if (!existing.includes(lessonKey)) {
    const updated = [...existing, lessonKey];
    localStorage.setItem(scopedKey, JSON.stringify(updated));
    return updated;
  }
  return existing;
}
