import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { orderChoices } from '../../src/data/orderChoices.mjs';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
const exams = ['a', 'network', 'security'].flatMap(name => read(name + '.json'));
const unique = new Set();
const hasText = value => typeof value === 'string' && value.trim().length > 0;
function verifyStem(item, where) {
  assert.ok(hasText(item.question) && hasText(item.title), where);
  const key = item.question.toLowerCase().replace(/\s+/g, ' ').trim();
  for (const other of unique) {
    const reused = key === other || (Math.min(key.length, other.length) >= 50 &&
      (key.includes(other) || other.includes(key)));
    assert.ok(!reused, 'Reused question in ' + where + ' ' + key);
  }
  unique.add(key);
}
function verifyQuestion(item, count, where) {
  verifyStem(item, where);
  for (const list of [item.choices, item.feedback]) {
    assert.equal(list.length, count, where);
    assert.ok(list.every(hasText), where);
  }
  assert.equal(new Set(item.choices.map(c => c.trim().toLowerCase())).size, count, where);
  assert.equal(new Set(item.feedback.map(c => c.trim().toLowerCase())).size, count, where + ' repeated feedback');
  assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < count, where);
  item.feedback.forEach((reason, index) => {
    assert.doesNotMatch(reason, /^(?:Not correct\. )?undefined\b|does not fit the stated constraints/i, where);
    if (/^Correct[.!]/i.test(reason)) assert.equal(index, item.answer, where);
    if (/^(Incorrect|Not correct|Not quite|Try again)[.!]/i.test(reason)) assert.notEqual(index, item.answer, where);
  });
  const shown = orderChoices(item);
  assert.equal(shown.choices[shown.answer], item.choices[item.answer], where);
  shown.choices.forEach((choice, i) => assert.equal(shown.feedback[i], item.feedback[item.choices.indexOf(choice)], where));
}

for (const exam of exams) {
  const mock = read('mocks/' + exam.code + '.json');
  assert.equal(mock.length, 50, exam.code);
  for (const item of mock) verifyQuestion(item, 4, exam.code + ' mock ' + item.title);
  const ids = exam.domains.flatMap(domain => domain.items.map(o => o.id));
  const recall = read('recall/' + exam.code + '.json');
  const inventory = read('subtopics/' + exam.code + '.json');
  assert.deepEqual(new Set(Object.keys(recall)), new Set(ids), exam.code + ' recall objectives');
  const prompts = new Set();
  for (const id of ids) {
    const expected = inventory.filter(t => t.id === id).map(t => t.topic);
    const where = exam.code + ' recall ' + id;
    assert.ok(expected.length && new Set(expected).size === expected.length, where);
    assert.deepEqual(recall[id].map(card => card.topic), expected, where);
    for (const card of recall[id]) {
      assert.ok(hasText(card.question) && card.question.endsWith('?') && hasText(card.answer), where);
      const key = card.question.trim().toLowerCase();
      assert.ok(!prompts.has(key), where + ' duplicate ' + key);
      prompts.add(key);
    }
  }
  console.log(exam.code, prompts.size, 'subtopic cards verified');
  assert.deepEqual(new Set(mock.map(q => q.id)), new Set(ids), exam.code + ' mock coverage');
  for (const domain of exam.domains) {
    const count = mock.filter(q => domain.items.some(o => o.id === q.id)).length;
    assert.ok(Math.abs(count * 2 - domain.weight) <= 1, exam.code + ' ' + domain.name);
  }
  const network = exam.code === 'N10-009';
  const folder = (network ? 'network' : exam.code) + '-lessons';
  const objectives = exam.domains.flatMap(d => d.items);
  const checks = read('checks/' + exam.code + '.json');
  assert.deepEqual(checks.map(q => q.id), objectives.map(o => o.id), exam.code);
  for (const q of checks) verifyQuestion(q, 4, exam.code + ' check ' + q.id);
  for (const objective of objectives) {
    const path = folder + '/' + objective.id + '.json';
    const batch = read(path);
    assert.deepEqual(batch.map(l => l.title), objective.lessons, path);
    for (const lesson of batch) {
      const where = path + ' ' + lesson.title;
      assert.equal(new Set(lesson.paragraphs.map(p => p.trim())).size, lesson.paragraphs.length, where + ' repeated paragraph');
      verifyQuestion(lesson, network ? 3 : 4, where);
      assert.ok(lesson.paragraphs.length >= 2 && [lesson.opening, ...lesson.paragraphs, lesson.example].every(hasText), where);
      assert.ok(!lesson.example.includes(lesson.question) && lesson.question !== lesson.opening, where);
      assert.ok(!lesson.paragraphs.includes(lesson.example), where);
      assert.doesNotMatch(lesson.paragraphs.join(' '), /Additional objective coverage:|Further study should distinguish|audit gap/i, where);
      const v = lesson.visual;
      assert.ok(v?.items.every(i => i.detail.trim().split(/\s+/).length <= 12), where);
      assert.equal(new Set(v.items.map(i => i.detail)).size, v.items.length, where);
      assert.ok(v && ['flow', 'compare', 'parts'].includes(v.kind) && hasText(v.title), where);
      assert.ok(v.items.length >= 2 && v.items.length <= 4 && v.items.every(i => hasText(i.label) && hasText(i.detail)), where);
    }
  }
  const practice = read('practice/' + exam.code + '.json');
  const graded = read('graded/' + exam.code + '.json');
  const mapped = new Set();
  for (const q of graded) {
    const where = exam.code + ' graded ' + q.title;
    verifyStem(q, where);
    assert.ok(q.question.endsWith('?') && hasText(q.rationale), where);
    assert.ok(q.choices.length === 4 && q.choices.every(hasText), where);
    assert.equal(new Set(q.choices.map(c => c.trim().toLowerCase())).size, 4, where);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, where);
    assert.ok(!mapped.has(q.title) && !prompts.has(q.question.toLowerCase()), where);
    mapped.add(q.title);
    assert.ok(inventory.some(t => t.id === q.id && t.question === q.title &&
      q.title === t.id + ' ' + t.topic), where);
  }
  for (const t of inventory) {
    const where = exam.code + ' missing direct graded match ' + t.id + ' ' + t.topic;
    if (mapped.has(t.question)) {
      assert.equal(t.question, t.id + ' ' + t.topic, where);
    } else {
      assert.ok(hasText(t.question) && t.matchReview?.direct === true && hasText(t.matchReview.reason), where);
    }
  }
  console.log(exam.code, graded.length, 'targeted questions verified');
  for (const q of practice) {
    const where = exam.code + ' practice ' + q.id + ' ' + q.title;
    assert.ok(objectives.some(o => o.id === q.id), where);
    verifyQuestion(q, 4, where);
    assert.equal(new Set(q.feedback.map(f => f.trim().toLowerCase())).size, 4, where);
  }
  for (const { id } of objectives) {
    assert.ok(practice.filter(q => q.id === id).length >= 2, exam.code + ' needs practice for ' + id);
  }
  console.log(exam.code, objectives.flatMap(o => o.lessons).length, 'lessons,', checks.length, 'independent questions,', practice.length, 'practice scenarios,', mock.length, 'mock questions');
}
console.log(unique.size, 'unique questions');
