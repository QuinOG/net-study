import aPlusMaps from '../../docs/curriculum/a.json';
import networkMaps from '../../docs/curriculum/network.json';
import securityMaps from '../../docs/curriculum/security.json';
import { orderChoices } from './orderChoices.mjs';

// The maps are small. Load the prose and answer keys only for the selected objective.
const batches = import.meta.glob('../../docs/curriculum/*-lessons/*.json', { import: 'default' });
const maps = [...aPlusMaps, ...networkMaps, ...securityMaps];
const art = ['laptop', 'network-topology', 'subnet', 'protocol', 'command', 'port', 'acronym'];
const xpReward = 25;

// Track ids, module prefixes and folders are part of saved progress and URLs. Do not rename them.
// Order here is the order learners see.
const courseConfigs = [
  {
    trackId: 'a1', code: '220-1201', title: 'A+ Core 1', modulePrefix: 'a1-', folder: '220-1201-lessons',
    summaries: [
      'Set up, connect and repair phones, tablets and laptops.',
      'Connect devices and set up small wired and wireless networks.',
      'Choose, install and replace PC parts, storage and printers.',
      'Compare cloud services and run virtual machines.',
      'Trace hardware and network symptoms to their cause.',
    ],
  },
  {
    trackId: 'a2', code: '220-1202', title: 'A+ Core 2', modulePrefix: 'a2-', folder: '220-1202-lessons',
    summaries: [
      'Install, configure and manage desktop and mobile operating systems.',
      'Protect devices, accounts and data from common threats.',
      'Fix operating system, app and malware problems.',
      'Document work, back up data and follow safe support practices.',
    ],
  },
  {
    trackId: 'network', code: 'N10-009', title: 'Network+', modulePrefix: 'net', folder: 'network-lessons',
    summaries: [
      'Follow traffic across devices, links and networks.',
      'Choose routes, configure switches and plan wireless coverage.',
      'Monitor services, document changes and recover from outages.',
      'Recognize threats and choose controls to protect network traffic.',
      'Use symptoms and test results to isolate a fault.',
    ],
  },
  {
    trackId: 'security', code: 'SY0-801', title: 'Security+', modulePrefix: 'sec', folder: 'SY0-801-lessons',
    summaries: [
      'Learn the controls and principles that other security work builds on.',
      'Recognize attackers, weak points and signs of an attack.',
      'Design systems and networks that limit damage and keep running.',
      'Monitor systems, manage access and respond to incidents.',
      'Manage risk, policy, vendors and compliance.',
    ],
  },
];

function buildCourse({ trackId, code, title: courseTitle, modulePrefix, summaries }) {
  const map = maps.find((item) => item.code === code);
  const modules = map.domains.map((domain, i) => {
    const number = i + 1;
    const moduleId = modulePrefix + number;
    const skillLevel = i === 0 ? 'Foundational' : 'Intermediate';
    const lessons = domain.items.flatMap((objective, j) => objective.lessons.map((title, networkIndex) => {
      const id = objective.id + '-' + (networkIndex + 1);
      return {
        id, moduleId, title, xpReward, networkIndex, trackId, courseTitle,
        courseCode: code,
        key: code + ':' + id,
        networkObjective: objective.id,
        objectiveTitle: objective.title,
        description: objective.title,
        difficulty: skillLevel,
        duration: '3–5 min',
        art: art[(i + j + networkIndex) % art.length],
        path: '/dashboard/learning/module/' + moduleId + '/lesson/' + id,
      };
    }));
    return {
      id: moduleId, number, title: domain.name, description: summaries[i],
      skillLevel, lessons, xpReward: lessons.length * xpReward,
    };
  });
  return {
    id: trackId, code, shortTitle: courseTitle, title: courseTitle + ' ' + code,
    path: '/dashboard/learning-paths?track=' + trackId,
    modules, lessons: modules.flatMap((mod) => mod.lessons),
  };
}

export const COURSES = courseConfigs.map(buildCourse);
export const LESSON_MODULES = COURSES.find((course) => course.id === 'network').modules;

export async function loadNetworkLesson(lesson) {
  const { folder } = courseConfigs.find((course) => course.trackId === lesson.trackId);
  const load = batches['../../docs/curriculum/' + folder + '/' + lesson.networkObjective + '.json'];
  if (!load) throw new Error('No lesson file for ' + lesson.key);
  const entry = (await load())[lesson.networkIndex];
  if (entry?.title !== lesson.title) throw new Error('Lesson content does not match the ' + lesson.courseTitle + ' catalog');
  return orderChoices(entry);
}
