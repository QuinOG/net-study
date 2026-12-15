/* A · Open page: horizontal header, edge-to-edge mint masthead, editorial library, marginal goals */
renderRail=function(){
  const t=today();
  const rail=document.getElementById('rail');
  rail.innerHTML=`
    <button class="brand" data-a="nav" data-v="dashboard" data-key="brand" aria-label="NetQuest dashboard">${LOGO}NetQuest</button>
    <nav class="nav" aria-label="Main">${NAV.map(([k,l,i])=>`<button data-a="nav" data-v="${k}" data-key="nav-${k}" ${navActive(k)?'aria-current="page"':''}>${icon(i)}${l}</button>`).join('')}</nav>
    <div class="rail-foot">
      <a class="a-today" href="#goals-title" aria-label="${t.done} of ${t.total} goals done today. Jump to today's goals">${ring(t.done,t.total)}<span><b class="mono">${t.done}/${t.total}</b> today</span></a>
      ${streakPill('r-streak')}
      <button data-a="nav" data-v="settings" data-key="foot-settings" class="a-set" aria-label="Settings" ${S.view==='settings'?'aria-current="page"':''}>${icon('gear')}<span>Settings</span></button>
      <button class="avatar-btn a-prof" data-a="menu" data-key="t-avatar" aria-haspopup="true" aria-label="Profile and preview options" aria-expanded="${S.menuOpen==='top'}"><span class="avatar">M</span></button>
    </div>`;
  rail.classList.toggle('open',S.drawer);
  document.getElementById('backdrop').classList.toggle('open',S.drawer);
};
function ring(d,t){const c=2*Math.PI*9,f=d/t*c;return`<svg class="a-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="var(--line-2)" stroke-width="3"/><circle cx="12" cy="12" r="9" fill="none" stroke="var(--gold)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${f} ${c}" transform="rotate(-90 12 12)"/></svg>`}
const A_TRACES=`<svg class="a-traces" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMin slice" fill="none" aria-hidden="true"><g stroke="var(--trace)" stroke-width="2.2"><path d="M0 132h214q24 0 24 24v86q0 24 24 24h96"/><path d="M0 352h92q22 0 22-22v-40"/><path d="M1440 96h-170q-24 0-24 24v138q0 24-24 24h-64"/><path d="M1440 404h-92q-24 0-24-24v-58q0-24-24-24h-44"/><path d="M1180 0v40q0 24-24 24h-70"/></g><g fill="var(--node-fill)" stroke="var(--node-line)" stroke-width="2"><circle cx="358" cy="266" r="5.5"/><circle cx="114" cy="290" r="5.5"/><circle cx="1158" cy="282" r="5.5"/><circle cx="1256" cy="298" r="5.5"/><circle cx="1086" cy="64" r="5.5"/></g></svg>`;
function aMast(){
  const n=nextLesson(),f=first();
  const segs=Array.from({length:n.count},(_,i)=>`<i class="${i<n.index-1?'done':i===n.index-1?'now':''}"></i>`).join('');
  return `<section class="a-mast" aria-labelledby="page-title">${A_TRACES}
    <div class="a-in a-mast-in">
      <div class="a-copy">
        <p class="a-hello">${hello()}</p>
        <p class="a-eyebrow"><span>Module ${n.moduleId} · Lesson ${n.index} of ${n.count}</span><span class="a-segs" role="img" aria-label="${n.index-1} of ${n.count} lessons done in this module">${segs}</span></p>
        <h1 id="page-title" tabindex="-1">${n.title}</h1>
        <p class="a-context">${heroContext()}</p>
        <div class="a-actions"><button class="cta" data-a="lesson" data-l="${n.key}" data-key="hero-cta">${ctaLabel()}${icon('arrow')}</button>
          <p class="a-meta"><span class="mono">${n.duration}</span> · <span class="mono a-xp">+${n.xpReward} XP</span></p></div>
      </div>
      <div class="a-art"><img src="${PIP}pip-reading.webp" alt="Pip, a smiling router, reading a networking textbook"><button class="talk" data-a="pip" data-key="pip">${pipLine()}</button></div>
    </div>
  </section>`;
}
function aRow(m,i){
  const b=best(m.slug),g=goal().focusSlugs.includes(m.slug);
  return `<li><button class="a-row" data-a="activity" data-m="${m.slug}" data-key="card-${m.slug}" style="animation-delay:${i*30}ms" aria-label="${activityLabel(m)}">
    <span class="a-dev">${device(m.slug)}</span>
    <span class="a-txt"><span class="a-cat">${g?'<i class="a-dot" aria-hidden="true"></i>':''}${m.category}${m.preview?' · Preview':''}</span><span class="a-title">${m.title}</span><span class="a-desc">${m.description}</span></span>
    <span class="a-score ${b?'':'none'}">${b?`<b class="mono">${fmt(b)}</b><small>best</small>`:'<small>New</small>'}</span>
    <span class="a-dur mono">${m.duration}</span>
  </button></li>`;
}
function aGoals(){
  const t=today(),p=getLevelProgress(S.data.totalXP);
  return `<aside class="a-goals" aria-labelledby="goals-title">
    <h2 id="goals-title" tabindex="-1">Today</h2>
    <p class="a-sum"><b>${t.done} of ${t.total}</b> goals done<span class="mono">+${t.xp} XP</span></p>
    <ol class="a-quests">${t.q.map(x=>`<li class="${x.done?'done':''}"><span class="tick">${icon('check')}</span><span class="a-q"><span>${x.title}</span>${questBar(x,'a-bar')}</span><span class="mono a-qn">${x.current}/${x.target}</span></li>`).join('')}</ol>
    <div class="a-level"><p><b>Level ${p.level}</b> ${getRankTitle(p.level)}</p>${levelBar(p,'a-bar')}<p class="a-lfoot"><span class="mono">${p.current} / ${p.required} XP</span><span>${p.required-p.current} to level ${p.level+1}</span></p></div>
    ${weekHTML('a-week')}
    <button class="quiet" data-a="nav" data-v="achievements" data-key="a-ach">View achievements${icon('arrow')}</button>
  </aside>`;
}
VIEWS.dashboard=function(){
  const list=visibleMissions();
  return aMast()+`<div class="a-in a-body">
    <section class="a-lib" aria-labelledby="lib-title">
      <div class="a-lib-head"><h2 id="lib-title">Study library</h2>${tabsHTML('a-tabs')}</div>
      <ul class="a-rows" aria-live="polite">${list.length?list.map(aRow).join(''):'<li class="empty">No activities match.</li>'}</ul>
    </section>${aGoals()}</div>`;
};
