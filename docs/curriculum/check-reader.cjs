const fs=require('fs'),{JSDOM}=require('jsdom'),assert=require('assert/strict');
const test=process.argv.includes('--sample');
const html=test?fs.readFileSync('docs/curriculum/reader.template.html','utf8').replace('/*LESSONS*/',()=>JSON.stringify(require('./network.json')[0].domains.flatMap(d=>d.items.map(o=>o.id)).filter(id=>fs.existsSync(__dirname+'/network-lessons/'+id+'.json')).flatMap(id=>require('./network-lessons/'+id+'.json').map(l=>({...l,id}))))):fs.readFileSync('docs/network-plus.html','utf8');
const {document:d}=new JSDOM(html,{runScripts:'dangerously',beforeParse(w){w.scrollTo=()=>{}}}).window;
const $=s=>d.querySelector(s);let n=0;
for(const opt of [...$('#unit').options]){
 $('#unit').value=opt.value;$('#unit').dispatchEvent(new d.defaultView.Event('change'));
 for(const item of [...$('#lesson').options]){
 $('#lesson').value=item.value;$('#lesson').dispatchEvent(new d.defaultView.Event('change'));
 assert.equal($('h1').textContent,item.text);let ok=0;
 const id=opt.text.split(' ')[0];
 const source=require('./network-lessons/'+id+'.json').find(l=>l.title===item.text);
 for(const b of $('#answers').children){
   const k=source.choices.indexOf(b.textContent.slice(1));
   assert.notEqual(k,-1);
   b.click();
   const feedback=source.feedback[k].replace(/^(Correct|Incorrect|Not quite|Try again)[.!,:]?\s+/i,'');
   assert.equal($('#result').textContent,(k===source.answer?'Correct. ':'Try again. ')+feedback);
   if($('#result').className==='good')ok++;
 }
 assert.equal(ok,1);n++;
 }}
$('#next').click();assert.equal($('#lesson').value,'0');assert.ok($('#prev').disabled);assert.ok($('#result').textContent);console.log(n,'reader lessons verified');

