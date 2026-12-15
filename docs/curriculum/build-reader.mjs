import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {orderChoices} from '../../src/data/orderChoices.mjs';
const path=f=>new URL(f,import.meta.url);
const read=f=>readFileSync(path(f),'utf8').replace(/^\uFEFF/,'');
const [exam]=JSON.parse(read('network.json'));
const questions=new Set(), lessons=[];
const sentence=s=>typeof s==='string'&&s.trim().length>0;
for(const domain of exam.domains) for(const unit of domain.items){
  const batch=JSON.parse(read('network-lessons/'+unit.id+'.json'));
  assert.deepEqual(batch.map(l=>l.title),unit.lessons,unit.id);
  for(const l of batch){
    assert.ok([l.opening,l.example,l.question].every(sentence),l.title);
    for(const key of ['paragraphs','choices','feedback']){
      assert.ok(Array.isArray(l[key])&&l[key].every(sentence),l.title);
      assert.ok(key==='paragraphs'?l[key].length>=3:l[key].length===3,l.title);
    }
    assert.ok(new Set(l.choices).size===3&&[0,1,2].includes(l.answer),l.title);
    assert.ok(!questions.has(l.question),l.question);
    questions.add(l.question);
    lessons.push({...orderChoices(l),id:unit.id,topic:unit.title,domain:domain.name});
  }
}
const data=JSON.stringify(lessons).replaceAll('<','\\u003c');
writeFileSync(path('../network-plus.html'),read('reader.template.html').replace('/*LESSONS*/',()=>data).replace('PIPDATA',()=>readFileSync(path('../../public/pip/pip-reading.webp')).toString('base64')));
console.log(lessons.length,'lessons and unique questions. Answer counts:',[0,1,2].map(n=>lessons.filter(l=>l.answer===n).length));
