import React from 'react';
import TraceLab from './TraceLab';
import TimelineLab from './TimelineLab';
import VlanLab from './VlanLab';
import InterVlanLab from './InterVlanLab';
import StpLab from './StpLab';
import RouteCostLab from './RouteCostLab';
import RipOspfLab from './RipOspfLab';
import '../../../styles/ui/LessonLab.css';

export const LESSON_LABS = {
  module1_lesson1: TraceLab,
  module1_lesson2: TimelineLab,
  module2_lesson1: VlanLab,
  module2_lesson2: InterVlanLab,
  module2_lesson3: StpLab,
  module2_lesson4: RouteCostLab,
  module2_lesson5: RipOspfLab,
};

export default function LessonLab({ lessonKey, headingLevel = 2 }) {
  const Lab = LESSON_LABS[lessonKey];
  return Lab ? <Lab headingLevel={headingLevel} /> : null;
}
