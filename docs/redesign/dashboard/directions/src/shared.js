/* Shared helpers for the three directions. Original data and behavior stay intact. */
const PIP='../../../../public/pip/';
const baseRender=render;
render=function(o){document.body.dataset.view=S.view;baseRender(o)};
const today=()=>{const q=computeDailyQuests(S.data);return{q,done:q.filter(x=>x.done).length,total:q.length,xp:q.reduce((t,x)=>t+x.xp,0)}};
const hello=()=>first()?`Welcome to NetQuest, ${S.data.name}`:`Welcome back, ${S.data.name}`;
const heroContext=()=>first()?'Find out what makes a network and how two devices share data.':`You finished ${prevLesson().title} ${S.data.lastLesson||'today'}. Next, connect VLAN 10 to VLAN 20.`;
const pipLine=()=>first()?'Hi, I’m Pip! Start here.':'Try router-on-a-stick!';
const ctaLabel=()=>first()?'Start first lesson':'Continue lesson';
const filterTabs=()=>{const g=goal();return[['all','All',MISSIONS.length],['goal','Goal match',g.focusSlugs.length],['core','Core drills',MISSIONS.filter(m=>m.group==='core').length],['preview','Preview labs',MISSIONS.filter(m=>m.preview).length]]};
const tabsHTML=cls=>`<div class="${cls}" role="group" aria-label="Filter activities">${filterTabs().map(([k,l,c])=>`<button data-a="filter" data-f="${k}" data-key="filter-${k}" aria-pressed="${S.filter===k}">${l} <span class="mono">${c}</span></button>`).join('')}</div>`;
const scoreLabel=m=>{const b=best(m.slug);return b?`Best score ${fmt(b)}`:'Not played yet'};
const activityLabel=m=>`${m.title}. ${m.category}${m.preview?', preview lab':''}${goal().focusSlugs.includes(m.slug)?', matches your goal':''}. ${scoreLabel(m)}. ${m.duration}. Open quick check`;
const questBar=(x,cls='')=>`<div class="bar ${cls}" role="progressbar" aria-label="${x.title}" aria-valuemin="0" aria-valuemax="${x.target}" aria-valuenow="${x.current}"><span data-w="${Math.round(x.current/x.target*100)}" data-bar="q-${x.id}"></span></div>`;
const levelBar=(p,cls='')=>`<div class="bar ${cls}" role="progressbar" aria-label="XP toward level ${p.level+1}" aria-valuemin="0" aria-valuemax="${p.required}" aria-valuenow="${p.current}"><span data-w="${p.percent}" data-bar="level"></span></div>`;
const weekHTML=cls=>`<div class="${cls}" aria-label="Last 7 days">${getWeeklyActivityStrip(S.data).map(d=>`<span class="${d.active?'on':''} ${d.isToday?'today':''}" title="${d.name}${d.active?', active':''}"><i aria-hidden="true"></i><b aria-hidden="true">${d.label}</b><span class="sr">${d.name}${d.isToday?' (today)':''}: ${d.active?'active':'no activity'}</span></span>`).join('')}</div>`;
/* Five consecutive lessons around the next one, across modules */
function routeWindow(){const n=nextLesson(),i=ALL_LESSONS.findIndex(l=>l.key===n.key),s=Math.max(0,Math.min(i-1,ALL_LESSONS.length-5));return ALL_LESSONS.slice(s,s+5)}
const LESSON_ART={module1_lesson1:'laptop',module1_lesson2:'acronym',module2_lesson1:'subnet',module2_lesson2:'protocol',module2_lesson3:'network-topology',module2_lesson4:'command',module2_lesson5:'port'};
const art=(k,cls='device')=>`<svg aria-hidden="true" class="${cls}" viewBox="0 0 80 68">${k==='laptop'?LAPTOP:DEVICE[k]}</svg>`;
/* Lesson title with its last word wrapped, for accent treatments */
function keyedTitle(t,mark){const i=t.lastIndexOf(' ');return i<0?mark(t):t.slice(0,i+1)+mark(t.slice(i+1))}
