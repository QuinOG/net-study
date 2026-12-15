/* C · Study desk: evergreen rail with XP and goals, ivory workspace, waving Pip, ruled drill directory */
function cProgress(where){
  const t=today(),p=getLevelProgress(S.data.totalXP),s=S.data.streak;
  return `<div class="c-prog">
    <div class="c-lv"><p><b>Level ${p.level}</b><span>${getRankTitle(p.level)}</span></p>${levelBar(p,'c-bar')}<p class="c-lfoot"><span class="mono">${p.current} / ${p.required} XP</span><span class="c-streak">${icon('flame')}<span class="mono">${s}</span> day streak</span></p></div>
    <div class="c-today"><h2 id="${where}-goals" ${where==='band'?'tabindex="-1"':''}>Today <span class="mono">${t.done}/${t.total}</span></h2>
      <ol>${t.q.map(x=>`<li class="${x.done?'done':''}"><span class="tick">${icon('check')}</span><span>${x.title}</span><span class="mono">${x.done?'+'+x.xp:x.current+'/'+x.target}</span></li>`).join('')}</ol>
      ${weekHTML('c-week')}</div>
  </div>`;
}
renderRail=function(){
  const p=getLevelProgress(S.data.totalXP),rail=document.getElementById('rail');
  rail.innerHTML=`
    <button class="brand" data-a="nav" data-v="dashboard" data-key="brand" aria-label="NetQuest dashboard">${LOGO}NetQuest</button>
    <nav class="nav" aria-label="Main">${NAV.map(([k,l,i])=>`<button data-a="nav" data-v="${k}" data-key="nav-${k}" ${navActive(k)?'aria-current="page"':''}>${icon(i)}${l}</button>`).join('')}</nav>
    <section class="c-railprog" aria-labelledby="rail-goals">${cProgress('rail')}</section>
    <div class="rail-foot">
      <button data-a="nav" data-v="settings" data-key="foot-settings" ${S.view==='settings'?'aria-current="page"':''}>${icon('gear')}Settings</button>
      <button data-a="menu" data-key="foot-profile" aria-haspopup="true" aria-expanded="${S.menuOpen==='rail'}"><span class="avatar" aria-hidden="true">M</span><span class="who"><b>${S.data.name}</b><small>Profile and preview</small></span></button>
    </div>`;
  rail.classList.toggle('open',S.drawer);
  document.getElementById('backdrop').classList.toggle('open',S.drawer);
};
renderMobilebar=function(){
  const t=today();
  document.getElementById('mobilebar').innerHTML=`
    <button class="iconbtn" data-a="drawer" data-key="m-menu" aria-label="Open navigation" aria-expanded="${S.drawer}" aria-controls="rail">${icon('menu')}</button>
    <button class="brand" data-a="nav" data-v="dashboard" data-key="m-brand" aria-label="NetQuest dashboard">${LOGO}NetQuest</button>
    <div class="end"><a class="c-mtoday" href="#band-goals" aria-label="${t.done} of ${t.total} goals done today. Jump to today's goals"><b class="mono">${t.done}/${t.total}</b> today</a><button class="avatar-btn" data-a="menu" data-key="m-avatar" aria-haspopup="true" aria-label="Profile and preview options" aria-expanded="${S.menuOpen==='top'}"><span class="avatar" style="width:34px;height:34px">M</span></button></div>`;
};
const C_SCRIBBLE='<svg class="c-scribble" viewBox="0 0 220 22" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M4 14C42 8 92 6 140 8s58 2 76 4"/><path pathLength="1" class="c-s2" d="M28 19c40-5 92-6 150-3"/></svg>';
function cRow(m,i){
  const b=best(m.slug),g=goal().focusSlugs.includes(m.slug);
  return `<li><button class="c-row" data-a="activity" data-m="${m.slug}" data-key="card-${m.slug}" style="animation-delay:${i*25}ms" aria-label="${activityLabel(m)}">
    <span class="c-dev">${device(m.slug)}</span>
    <span class="c-txt"><span class="c-title">${m.title}</span><span class="c-sub">${m.category}${m.preview?' · Preview':''} · ${m.duration}</span></span>
    <span class="c-best ${b?'':'none'}">${g?'<i class="c-g" title="Matches your goal" aria-hidden="true"></i>':''}${b?`<span class="mono">${fmt(b)}</span>`:'<span>New</span>'}</span>
  </button></li>`;
}
VIEWS.dashboard=function(){
  const n=nextLesson(),list=visibleMissions();
  return `<header class="c-head" aria-labelledby="page-title">
    <div class="c-copy">
      <p class="c-hello">${hello()}</p>
      <p class="c-eyebrow">Module ${n.moduleId}, lesson ${n.index} of ${n.count}<span aria-hidden="true"> · </span><span class="mono">${n.duration}</span><span aria-hidden="true"> · </span><span class="mono c-xp">+${n.xpReward} XP</span></p>
      <h1 id="page-title" tabindex="-1">${keyedTitle(n.title,w=>`<span class="c-key">${w}${C_SCRIBBLE}</span>`)}</h1>
      <p class="c-context">${heroContext()}</p>
      <div class="c-actions"><button class="cta" data-a="lesson" data-l="${n.key}" data-key="hero-cta">${ctaLabel()}${icon('arrow')}</button><button class="quiet" data-a="nav" data-v="paths" data-key="hero-path">View path</button></div>
    </div>
    <div class="c-pip"><img src="${PIP}pip.webp" alt="Pip, a smiling router, waving and holding a network cable"><button class="talk" data-a="pip" data-key="pip">${pipLine()}</button></div>
  </header>
  <section class="c-band" aria-labelledby="band-goals">${cProgress('band')}</section>
  <section class="c-dir" aria-labelledby="lib-title">
    <div class="c-dhead"><h2 id="lib-title">Drill directory</h2>${tabsHTML('c-tabs')}</div>
    <ul class="c-rows" aria-live="polite">${list.length?list.map(cRow).join(''):'<li class="empty">No activities match.</li>'}</ul>
    <p class="c-note"><i class="c-g" aria-hidden="true"></i>Gold marks drills for your ${goal().label} goal. Scores show your best run.</p>
  </section>`;
};
