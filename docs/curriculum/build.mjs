import './check-courses.mjs';
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const local = path => new URL(path, import.meta.url);
const read = path => readFileSync(local(path), 'utf8').replace(/^\uFEFF/, '');
const exams = ['a','network','security'].flatMap(file => JSON.parse(read(file+'.json')));
const weights = {'220-1201':[13,23,25,11,28],'220-1202':[28,28,23,21],'N10-009':[23,20,19,14,24],'SY0-801':[16,24,19,27,14]};
const counts = {'220-1201':[3,8,8,2,6],'220-1202':[11,11,4,10],'N10-009':[8,4,5,3,5],'SY0-801':[3,6,4,8,6]};
const assets = {
  L1:'Network foundations', L2:'Network history', L3:'VLANs', L4:'Inter-VLAN routing',
  L5:'Spanning tree', L6:'Routing protocols', L7:'RIP and OSPF', port:'Port numbers',
  protocol:'Protocol decisions', acronym:'Tech acronyms', command:'Command line',
  subnet:'Subnetting', topology:'Network topology', encryption:'Encryption', firewall:'Firewall rules'
};
assert.deepEqual(exams.map(e=>e.code), Object.keys(weights));
for (const exam of exams) {
  const practice = JSON.parse(read('practice/' + exam.code + '.json'));
  const graded = JSON.parse(read('graded/' + exam.code + '.json'));
  const checks = JSON.parse(read('checks/' + exam.code + '.json'));
  const subtopics = JSON.parse(read('subtopics/' + exam.code + '.json'));
  const recall = JSON.parse(read('recall/' + exam.code + '.json'));
  const objectives = exam.domains.flatMap(d => d.items);
  assert.deepEqual(new Set(subtopics.map(t => t.id)), new Set(objectives.map(o => o.id)), exam.code);
  for (const o of objectives) {
    o.subtopics = subtopics.filter(t => t.id === o.id);
    const folder = exam.code === 'N10-009' ? 'network' : exam.code;
    const lessons = JSON.parse(read(folder + '-lessons/' + o.id + '.json'));
    const questions = [...practice, ...checks, ...graded].filter(q => q.id === o.id).concat(lessons);
    const topics = new Set();
    for (const [index, row] of o.subtopics.entries()) {
      const { question, answer } = recall[o.id][index];
      row.recall = { question, answer };
      const where = [exam.code, o.id, row.topic].join(' ');
      assert.ok(row.topic?.trim() && row.note?.trim() && Number.isInteger(row.page) && row.page > 0, where);
      assert.ok(['covered', 'partial', 'missing'].includes(row.teaching), where);
      assert.ok(row.lesson === null || o.lessons.includes(row.lesson), where + ' lesson ' + row.lesson);
      assert.ok(row.teaching !== 'covered' || row.lesson, where);
      assert.ok(!topics.has(row.topic), where + ' repeated topic');
      topics.add(row.topic);
      if (row.lesson) {
        const lesson = lessons.find(l => l.title === row.lesson);
        assert.ok([lesson.opening, ...lesson.paragraphs, lesson.example].some(text => text.includes(row.note)), where + ' stale excerpt');
      }
      if (row.question !== null) {
        const question = questions.find(q => q.title === row.question);
        assert.ok(question, where + ' question ' + row.question);
        row.prompt = question.question;
        if (question.rationale) {
          row.targeted = { answer: question.choices[question.answer], rationale: question.rationale };
        }
      }
    }
  }
  const reviews = readdirSync(local('audits/'))
    .filter(name => name.startsWith(exam.code) && name.endsWith('.json'))
    .flatMap(name => JSON.parse(read('audits/' + name)));
  assert.equal(new Set(reviews.map(r => r.id)).size, reviews.length, exam.code);
  for (const entry of reviews) {
    const item = exam.domains.flatMap(d => d.items).find(o => o.id === entry.id);
    assert.ok(item, exam.code + ' ' + entry.id);
    for (const field of ['taught', 'instructionGaps', 'practiceGaps', 'evidence']) {
      assert.ok(Array.isArray(entry[field]), exam.code + ' ' + entry.id + ' ' + field);
    }
    assert.ok(entry.evidence.length && entry.evidence.every(title => item.lessons.includes(title)), exam.code + ' evidence ' + entry.id);
    const {previousReview, practiceEvidence, ...review} = entry;
    if (previousReview) {
      const titles = practice.filter(q => q.id === entry.id).map(q => q.title);
      assert.ok(practiceEvidence.length && practiceEvidence.every(t => titles.includes(t)), exam.code + ' practice evidence ' + entry.id);
    }
    if (previousReview) review.reviewTopics = [...new Set([...previousReview.instruction, ...previousReview.practice])];
    item.review = review;
  }
  assert.deepEqual(exam.domains.map(d=>d.weight), weights[exam.code]);
  assert.deepEqual(exam.domains.map(d=>d.items.length), counts[exam.code]);
  assert.ok(exam.source.startsWith('https://'));
  exam.domains.forEach((d,i)=>{
    assert.ok(d.items.length && d.name);
    d.items.forEach((o,j)=>{
      assert.equal(o.id, (i+1)+'.'+(j+1));
      assert.ok(o.review, exam.code + ' missing review ' + o.id);
      o.practice = practice.filter(q => q.id === o.id).map(q => q.question);
      assert.ok(o.practice.length >= 2, exam.code + ' missing practice ' + o.id);
      assert.ok(o.title && o.check && o.lessons.length >= 2 && o.lessons.every(Boolean),o.id);
      assert.ok(o.assets.every(a=>Object.hasOwn(assets,a)),o.id);
    });
  });
  console.log(exam.code,exam.domains.map(d=>d.items.length),exam.domains.flatMap(d=>d.items).flatMap(o=>o.lessons).length);
}
const data = JSON.stringify({exams,assets}).replaceAll('<','\\u003c');
const page = read('map.template.html').replace('/*DATA*/',()=>data)
  .replace('PIPDATA',()=>readFileSync(local('../../public/pip/pip-reading.webp')).toString('base64'));
writeFileSync(local('../curriculum.html'),page);
