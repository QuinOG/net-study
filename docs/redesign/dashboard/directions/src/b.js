/* B · Learning path: slim icon rail, airy workspace, cable route, practice shelf */
const B_SHORT={dashboard:'Home',paths:'Paths',leaderboard:'Ranks',achievements:'Awards'};
renderRail=function(){
  const p=getLevelProgress(S.data.totalXP);
  document.getElementById('rail').innerHTML=`
    <button class="brand" data-a="nav" data-v="dashboard" data-key="brand" aria-label="NetQuest dashboard">${LOGO}<span class="b-bname">NetQuest</span></button>
    <nav class="nav" aria-label="Main">${NAV.map(([k,l,i])=>`<button data-a="nav" data-v="${k}" data-key="nav-${k}" aria-label="${l}" ${navActive(k)?'aria-current="page"':''}>${icon(i)}<span>${B_SHORT[k]}</span></button>`).join('')}</nav>
    <div class="rail-foot">
      <button class="b-set" data-a="nav" data-v="settings" data-key="foot-settings" aria-label="Settings" ${S.view==='settings'?'aria-current="page"':''}>${icon('gear')}<span>Settings</span></button>
      <button data-a="menu" data-key="foot-profile" aria-haspopup="true" aria-label="${S.data.name}, level ${p.level}. Profile and preview options" aria-expanded="${S.menuOpen==='rail'}"><span class="avatar" aria-hidden="true">M</span><span>You</span></button>
    </div>`;
};
function bToday(key){const t=today();return`<a class="b-today" href="#b-goals" data-key="${key}" aria-label="${t.done} of ${t.total} goals done today. Jump to today's goals"><span class="b-ticks" aria-hidden="true">${t.q.map(x=>`<i class="${x.done?'on':''}"></i>`).join('')}</span><span><b class="mono">${t.done}/${t.total}</b> today</span></a>`}
renderMobilebar=function(){
  document.getElementById('mobilebar').innerHTML=`<button class="brand" data-a="nav" data-v="dashboard" data-key="m-brand" aria-label="NetQuest dashboard">${LOGO}NetQuest</button><div class="end">${bToday('m-today')}${streakPill('m-streak')}</div>`;
};
function bRoute(){
  const n=nextLesson(),done=new Set(S.data.completed),stops=routeWindow(),ni=stops.findIndex(l=>l.key===n.key);
  const segs=['C150 18 250 18 300 50','S450 82 500 50','S650 18 700 50','S850 82 900 50'];
  const path='M100 50'+segs.join(''),donePath='M100 50'+segs.slice(0,Math.max(0,ni)).join('');
  return `<nav class="b-route" aria-label="Your route">
    <svg class="b-cable" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" class="b-cable-rest"/>${ni>0?`<path d="${donePath}" class="b-cable-done"/>`:''}</svg>
    <ol style="--p:${Math.max(0,ni)*25}%">${stops.map(l=>{const st=done.has(l.key)?'done':l.key===n.key?'now':'locked';
      const lbl=`Module ${l.moduleId}, lesson ${l.index}: ${l.title}. ${st==='done'?'Completed, review':st==='now'?'Up next':'Locked'}`;
      return `<li class="${st}"><button class="b-stop" data-a="${st==='locked'?'locked':'lesson'}" data-l="${l.key}" data-key="route-${l.key}" aria-label="${lbl}" ${st==='now'?'aria-current="step"':''}>
        <span class="b-node">${art(LESSON_ART[l.key])}${st==='done'?`<span class="b-check">${icon('check')}</span>`:''}${st==='locked'?`<span class="b-check b-lock">${icon('lock')}</span>`:''}</span>
        <span class="b-stop-n mono">${l.moduleId}.${l.index}</span><span class="b-stop-t">${l.title}</span></button></li>`}).join('')}</ol>
  </nav>`;
}
function bShelfItem(m,i){
  const b=best(m.slug),g=goal().focusSlugs.includes(m.slug);
  return `<li><button class="b-item" data-a="activity" data-m="${m.slug}" data-key="card-${m.slug}" style="animation-delay:${i*30}ms" aria-label="${activityLabel(m)}">
    <span class="b-art" style="--tint:${m.tint}">${device(m.slug)}</span>
    <span class="b-title">${m.title}</span>
    <span class="b-sub">${m.category}${g?' <i class="b-goal" aria-hidden="true">· Goal</i>':''}${m.preview?' · Preview':''}</span>
    <span class="b-best">${b?`<span class="b-meter" aria-hidden="true"><i style="width:${Math.min(100,b/10)}%"></i></span><b class="mono">${fmt(b)}</b>`:`<span class="b-new">Not played</span>`}</span>
  </button></li>`;
}
function bGoals(){
  const t=today(),p=getLevelProgress(S.data.totalXP);
  return `<section class="b-goals" id="b-goals" aria-labelledby="goals-title">
    <div class="b-ghead"><h2 id="goals-title" tabindex="-1">Today’s goals</h2><p>${t.done} of ${t.total} done · <span class="mono">+${t.xp} XP</span> available</p></div>
    <ol class="b-quests">${t.q.map(x=>`<li class="${x.done?'done':''}"><span class="tick">${icon('check')}</span><span class="b-q"><b>${x.title}</b>${questBar(x,'b-bar')}<span class="mono">${x.current}/${x.target} · +${x.xp} XP</span></span></li>`).join('')}
      <li class="b-lv"><span class="b-lvn mono" aria-hidden="true">${p.level}</span><span class="b-q"><b>Level ${p.level} · ${getRankTitle(p.level)}</b>${levelBar(p,'b-bar b-bar-g')}<span class="mono">${p.current} / ${p.required} XP · ${S.data.streak} day streak</span></span></li></ol>
  </section>`;
}
VIEWS.dashboard=function(){
  const n=nextLesson(),list=visibleMissions();
  return `<div class="b-top"><p class="b-hello">${hello()} <span>· ${goal().label} goal</span></p><div class="b-top-end">${bToday('t-today')}${streakPill('t-streak')}</div></div>
  <section class="b-hero" aria-labelledby="page-title">
    <div class="b-copy">
      <p class="b-eyebrow">Module ${n.moduleId} · ${n.moduleTitle}</p>
      <h1 id="page-title" tabindex="-1">${n.title}</h1>
      <p class="b-context">${heroContext()}</p>
      <div class="b-actions"><button class="cta" data-a="lesson" data-l="${n.key}" data-key="hero-cta">${ctaLabel()}${icon('arrow')}</button><span class="b-meta"><span class="mono">${n.duration}</span> · <span class="mono b-xp">+${n.xpReward} XP</span></span></div>
    </div>
    <div class="b-pip"><span class="b-glow" aria-hidden="true"></span><img src="${PIP}pip-reading.webp" alt="Pip, a smiling router, reading a networking textbook"><button class="talk" data-a="pip" data-key="pip">${pipLine()}</button></div>
  </section>
  ${bRoute()}
  <section class="b-practice" aria-labelledby="lib-title">
    <div class="b-phead"><h2 id="lib-title">Quick practice</h2><p>One question per drill. About a minute.</p>${tabsHTML('b-tabs')}</div>
    <ul class="b-shelf" aria-live="polite">${list.length?list.map(bShelfItem).join(''):'<li class="empty">No activities match.</li>'}</ul>
  </section>
  ${bGoals()}`;
};
