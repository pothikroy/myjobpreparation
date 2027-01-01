(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const modules = window.STUDY_CATALOG;
  const paths = {
    book:'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4z M13 7a3 3 0 0 1 3-3h5v14h-4a4 4 0 0 0-4 3',
    dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    library:'M4 4v16 M9 4v16 M14 4v16 M18 4l4 16',
    repeat:'M20 7a8 8 0 0 0-14-2L3 8 M3 3v5h5 M4 17a8 8 0 0 0 14 2l3-3 M16 16h5v5',
    chart:'M4 3v17h17 M8 15v-4 M13 15V7 M18 15v-6',
    layers:'m3 7 9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',
    chevron:'m9 5 7 7-7 7', arrow:'M4 12h16 M14 6l6 6-6 6', back:'M20 12H4 M10 6l-6 6 6 6',
    check:'m5 12 4 4 10-10 M21 12a9 9 0 1 1-9-9', target:'M12 3a9 9 0 1 0 9 9 M12 7a5 5 0 1 0 5 5 M12 12l9-9 M16 3h5v5',
    search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z',
    menu:'M3 6h18 M3 12h18 M3 18h18', external:'M14 3h7v7 M21 3l-9 9 M10 3H4v17h17v-6',
    close:'M6 6l12 12 M18 6 6 18', user:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2', shield:'m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z m-4 9 3 3 5-6', star:'m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1z',
    download:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5', upload:'M12 16V4 m-5 5 5-5 5 5 M4 16v5h16v-5'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.book}"/></svg>`;
  function icons() { document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); el.removeAttribute('data-icon'); }); }
  const esc = text => String(text ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format = n => Math.round(n).toLocaleString('en-US');
  const accuracy = s => s.attempted ? Math.round(s.correct/s.attempted*100) + '%' : '—';
  const day = d => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka'}).format(d);
  const shortDate = ts => ts ? new Date(ts).toLocaleDateString('en-GB',{day:'numeric',month:'short'}) : 'Not opened yet';
  let summaries = [], category = 'all', view = 'overview', currentModule = null, refreshTimer, pendingBackup;
  const mobileNavigation = matchMedia('(max-width:800px)');
  let sidebarCollapsed = true;
  try { sidebarCollapsed = localStorage.getItem('study_sidebar_collapsed') !== 'false'; } catch (_) {}
  function syncNavigation() {
    const open = mobileNavigation.matches ? $('sidebar').classList.contains('open') : !sidebarCollapsed;
    const hidden = view === 'study' || !open;
    document.documentElement.classList.toggle('sidebar-collapsed',sidebarCollapsed);
    $('sidebar').inert = hidden; $('sidebar').setAttribute('aria-hidden',String(hidden));
    $('mobile-menu').setAttribute('aria-expanded',String(!hidden));
    $('mobile-menu').setAttribute('aria-label',hidden ? 'Show navigation' : 'Hide navigation');
    $('mobile-menu').title = hidden ? 'Show navigation' : 'Hide navigation';
    $('navigation-backdrop').hidden = hidden || !mobileNavigation.matches;
  }
  function setNavigation(open, focusToggle = false) {
    if(mobileNavigation.matches) $('sidebar').classList.toggle('open',open);
    else {
      sidebarCollapsed = !open;
      try { localStorage.setItem('study_sidebar_collapsed',String(sidebarCollapsed)); } catch (_) {}
    }
    syncNavigation();
    if(focusToggle) $('mobile-menu').focus();
    else if(open && mobileNavigation.matches) $('sidebar-close').focus();
  }
  function syncAccountControls() {
    $('approvals-button').hidden = typeof window.AG_OPEN_APPROVALS !== 'function';
  }
  function metric(id) { return summaries.find(s => s.id === id) || { attempted:0,correct:0,due:0,mastered:0,hasData:false }; }
  function toast(message) { $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(toast.timer); toast.timer = setTimeout(() => $('toast').classList.remove('visible'),4500); }
  // The five volumes of the library stand first; the study tools stand on the shelves below them.
  const volumes = [
    { v:1, bn:'বাংলা ভাষা ও সাহিত্য', en:'Bangla', tone:172, deep:'#094944' }, { v:2, bn:'English', en:'Language and literature', tone:222, deep:'#102D7D' },
    { v:3, bn:'গণিত ও মানসিক দক্ষতা', en:'Math, mental ability, analytical', tone:265, deep:'#472189' }, { v:4, bn:'সাধারণ জ্ঞান, বিজ্ঞান ও আইসিটি', en:'GK, science, ICT, banking', tone:27, deep:'#763605' },
    { v:5, bn:'পরীক্ষাভিত্তিক প্লেবুক', en:'Exam playbooks and model tests', tone:345, deep:'#750B25' }
  ];
  // Books that only members see: their names and covers stand in locked files, so nothing about them is written here.
  const place = b => b.v > 5 ? 'সঙ্গী বই' : 'খণ্ড ' + bn(b.v), cover = (b,q) => b.v > 5 ? `data-vsrc="content/media/cover-${b.v}.jpg"` : `src="content/media/cover-${b.v}.jpg?v=${q}"`;
  let moreTries = 3;   // the key or the network may be late once
  async function moreBooks() {
    if (moreTries < 1 || !window.Vault) return; const left = moreTries - 1; moreTries = 0;
    try {
      const list = await Vault.json(await fetch('content/more.json').then(r => r.ok ? r : Promise.reject(new Error(r.status))),'content/more.json');
      for (const b of list) { volumes.push({ v:b.v, bn:b.t, en:b.en, tone:213, deep:'#2A3139' }); short[b.v] = b.t.split(' (')[0]; }
      caseWide = null; renderCase(true); if (view === 'library') renderLibrary();
    } catch (e) { moreTries = left; console.warn('More books:',e.message); }
  }
  const shelves = [
    { id:'tool', group:'Beside the books', name:'Study tools', tones:[172,38,352,212,266,24,146] },
    { id:'archive', group:'Earlier', name:'Earlier apps', tones:[210,24,172,352] },
    { id:'course', group:'Academic', name:'TFP Coursework', tones:[262,246,280] }
  ];
  const heights = [226,210,220,204,216,224,208];
  const look = {};
  for (const shelf of shelves) modules.filter(m => m.role === shelf.id).forEach((m,i) => { look[m.id] = { tone:shelf.tones[i % shelf.tones.length], height:heights[(i*3 + shelf.id.length) % heights.length] }; });
  const href = mod => mod.role === 'hub' ? mod.path : '#study/' + mod.id;
  const volume = b => `<article class="book volume" style="--tone:${b.tone};--deep:${b.deep};--book-h:232px"><a class="book-cover" href="learn.html#/${b.v}" title="${esc(b.bn)}"><span class="book-shelfmark">${b.v > 5 ? 'Companion' : 'Volume '+b.v}</span><span class="book-title">${esc(b.bn)}</span><span class="book-sub">${esc(b.en)}</span><img ${cover(b,2)} alt="" onerror="this.remove()"></a></article>`;
  const volumeShelf = list => list.length ? `<section class="shelf"><header class="shelf-plate"><span>Job exams</span><h2>Five-book library</h2><small><a class="text-link" href="learn.html">Open the library</a></small></header><div class="shelf-row volumes">${list.map(volume).join('')}</div></section>` : '';
  function card(mod) {
    const s = metric(mod.id), data = StudyStore.hubData(), saved = !!(data.saved || {})[mod.id], style = look[mod.id] || { tone:172, height:216 };
    const foot = s.error ? 'Records unavailable' : s.hasData ? `${format(s.attempted)} answers · ${format(s.mastered)} mastered` : 'Unread';
    return `<article class="book cat-${mod.category}" style="--tone:${style.tone};--book-h:${style.height}px"><a class="book-cover" href="${href(mod)}" title="${esc(mod.bn)} — ${esc(mod.en)}"><span class="book-shelfmark">${esc(mod.sectionName || mod.subject)}</span><span class="book-title">${esc(mod.bn)}</span><span class="book-sub">${esc(mod.en)}</span><span class="book-foot">${esc(foot)}</span></a><button class="save-module ${saved ? 'saved' : ''}" data-save="${mod.id}" aria-pressed="${saved}" aria-label="${saved?'Remove bookmark from':'Bookmark'} ${esc(mod.bn)}" title="${saved?'Bookmarked':'Bookmark'}"></button>${s.due ? `<span class="book-due">${format(s.due)} due</span>` : ''}</article>`;
  }
  // ---- the opening bookcase (case.css) ----
  const bn = n => format(n).replace(/\d/g,d => '০১২৩৪৫৬৭৮৯'[d]);
  const short = {1:'বাংলা',2:'English',3:'গণিত',4:'সাধারণ জ্ঞান',5:'প্লেবুক'};
  let caseWide = null, caseRows = '';
  function renderCase(settled) {
    const wide = !mobileNavigation.matches;
    if (caseWide !== wide) {
      caseWide = wide;
      const vol = (b,i) => `<a class="vol" href="learn.html#/${b.v}" style="--deep:${b.deep};--i:${settled ? 0 : i}${settled && b.v < 6 ? ';animation:none' : ''}" aria-label="${place(b)}: ${esc(b.bn)}"><span class="hard"></span><span class="leaves"></span><span class="page">${esc(b.bn)}</span><span class="inside"></span><span class="front"><img ${cover(b,3)} alt=""></span></a>`;
      const bay = (list,two) => `<div class="bay"><div class="lamps" aria-hidden="true">${'<b></b>'.repeat(9)}</div><div class="vols ${two ? 'two' : ''}" style="--n:${list.length}">${list.map(b => vol(b,b.v-1)).join('')}</div><div class="board">${list.map(b => `<span class="tag"><a href="learn.html#/${b.v}" tabindex="-1" aria-hidden="true">${esc(short[b.v])}</a></span>`).join('')}</div></div>`;
      $('case-volumes').innerHTML = wide ? bay(volumes) : bay(volumes.slice(0,3)) + bay(volumes.slice(3),volumes.length === 5);
    }
    const tools = modules.filter(m => m.role === 'tool' || (wide && m.role === 'archive')), per = wide ? Math.ceil(tools.length/2) : 5, rows = [];
    for (let i=0;i<tools.length;i+=per) rows.push(tools.slice(i,i+per));
    const html = rows.map(row => `<div class="bay"><div class="spines">${row.map(m => { const l = look[m.id]; return `<a class="spine" href="${href(m)}" title="${esc(m.bn)} — ${esc(m.en)}" aria-label="${esc(m.bn)}" ${metric(m.id).due ? 'data-due' : ''} style="--tone:${l.tone};--h:${Math.round(l.height*.86)}px"><span>${esc(m.bn.split(/ [—–-] |:/)[0])}</span></a>`; }).join('')}</div><div class="board"></div></div>`).join('');
    if (html !== caseRows) $('case-spines').innerHTML = caseRows = html;
  }
  // A volume opens its cover before its page arrives.
  document.addEventListener('click',e => { const v = e.target.closest?.('.vol'); if (!v || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || matchMedia('(prefers-reduced-motion:reduce)').matches) return; e.preventDefault(); if (v.classList.contains('opens')) return; v.classList.add('opens'); setTimeout(() => { location.href = v.href; },620); });
  window.addEventListener('pageshow',e => { if (e.persisted) document.querySelectorAll('.vol.opens').forEach(v => v.classList.remove('opens')); });
  const plain = list => `<section class="shelf"><div class="shelf-row">${list.map(card).join('')}</div></section>`;
  function bookcase(list) {
    return shelves.map(shelf => { const books = list.filter(m => m.role === shelf.id); if (!books.length) return '';
      const row = `<div class="shelf-row">${books.map(card).join('')}</div>`, plate = `<span>${shelf.group}</span><h2>${shelf.name}</h2><small>${books.length} ${books.length === 1 ? 'book' : 'books'}</small>`;
      // Earlier apps: every question is in the library now, so the shelf stays closed until asked for.
      return shelf.id === 'archive' && category === 'all' && !$('module-search').value.trim()
        ? `<details class="shelf"><summary class="shelf-plate">${plate}</summary><p class="shelf-note">Their questions, answers and your records are now part of the five-book library. The original pages stay here unchanged.</p>${row}</details>`
        : `<section class="shelf"><header class="shelf-plate">${plate}</header>${row}</section>`; }).join('');
  }
  function empty(title,text,link = false) { return `<div class="empty-state"><h2>${esc(title)}</h2><p>${esc(text)}</p>${link ? '<a class="button" href="#library">Explore study library '+icon('arrow')+'</a>' : ''}</div>`; }
  function renderLibrary() {
    const query = $('module-search').value.trim().toLowerCase(), type = $('section-filter').value;
    const data = StudyStore.hubData(), recent = data.recent || {};
    let result = modules.filter(m => m.role !== 'hub' && (category === 'all' ? m.role !== 'course' || !!query : category === m.role) && (type === 'all' || type === m.section)
      && (!$('saved-only').checked || (data.saved || {})[m.id])
      && [m.id,m.path,m.bn,m.en,m.subject,m.categoryName,m.sectionName].join(' ').toLowerCase().includes(query));
    if ($('sort-modules').value === 'recent') result.sort((a,b) => (recent[b.id] || 0) - (recent[a.id] || 0));
    if ($('sort-modules').value === 'due') result.sort((a,b) => metric(b.id).due - metric(a.id).due);
    if ($('sort-modules').value === 'name') result.sort((a,b) => a.bn.localeCompare(b.bn));
    const shelf = ['all','books'].includes(category) && type === 'all' && !$('saved-only').checked ? volumes.filter(b => (b.bn+' '+b.en+' '+b.v).toLowerCase().includes(query)) : [];
    $('module-grid').innerHTML = volumeShelf(shelf) + bookcase(result) || empty('No matching study tools','Try another search, module type, or preparation category.');
    $('results-caption').textContent = shelf.length ? `${shelf.length} volumes and ${result.length} tools` : result.length + ' tools';
    document.querySelectorAll('[data-category]').forEach(el => { const active = el.dataset.category === category; el.classList.toggle('active',active); el.setAttribute('aria-pressed',String(active)); });
  }
  function renderOverview() {
    const data = StudyStore.hubData(), recent = data.recent || {}, days = data.days || {};
    const total = summaries.reduce((a,s) => ({attempted:a.attempted+s.attempted,correct:a.correct+s.correct,due:a.due+s.due}),{attempted:0,correct:0,due:0});
    $('stat-active').innerHTML = `${summaries.filter(s => s.hasData || recent[s.id]).length} <small>/ ${modules.length}</small>`;
    $('stat-answers').textContent = format(total.attempted); $('stat-accuracy').textContent = accuracy(total);
    $('accuracy-detail').textContent = total.attempted ? `${bn(total.attempted)}টির মধ্যে ${bn(total.correct)}টি সঠিক` : 'প্রশ্নের উত্তর দিলে দেখাবে';
    $('stat-due').textContent = format(total.due); $('review-count').textContent = format(total.due);
    const last = [...modules].sort((a,b) => (recent[b.id] || 0)-(recent[a.id] || 0)).filter(m => recent[m.id]);
    $('continue-button').href = last.length ? href(last[0]) : 'learn.html';
    $('continue-button').innerHTML = (last.length ? 'পড়া চালিয়ে যান ' : 'বই খুলুন ') + icon('arrow');
    $('continue-detail').textContent = last.length ? last[0].bn : 'বাংলা, English, গণিত, সাধারণ জ্ঞান, প্লেবুক';
    $('recent-description').textContent = last.length ? 'যেখানে থেমেছিলেন' : 'আজ কোথা থেকে শুরু করবেন?';
    $('today-line').textContent = new Date().toLocaleDateString('bn-BD',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Dhaka'});
    $('slip-top').innerHTML = total.due ? `<b>${bn(total.due)}</b>আজ দেখার` : 'আজ কিছু বাকি নেই';
    renderCase();
    const examDays = data.examDate ? Math.ceil((new Date(data.examDate+'T23:59:59+06:00')-Date.now())/86400000) : null;
    $('exam-chip').hidden = examDays === null || examDays < 0;
    if (examDays !== null && examDays >= 0) $('exam-chip').innerHTML = `পরীক্ষার আর <b>${bn(examDays)}</b> দিন`;
    const due = [...summaries].filter(s => s.due).sort((a,b) => b.due-a.due);
    $('review-preview').innerHTML = due.length ? due.slice(0,3).map(s => `<a class="review-item" href="${href(modules.find(m => m.id === s.id))}"><span>${esc(modules.find(m => m.id === s.id).bn)}</span><strong>${format(s.due)} due</strong></a>`).join('') : '<p class="review-empty">এখন কিছু বাকি নেই। পড়তে থাকলে এখানে রিভিশনের তালিকা আসবে।</p>';
    $('review-grid').innerHTML = due.length ? plain(due.map(s => modules.find(m => m.id === s.id))) : empty('A clear review queue.','No saved review schedules are due. Study a subject to build your revision routine.',true);
    const now = new Date(), chart = [];
    for (let i=6;i>=0;i--) { const date = new Date(now.getTime()-i*86400000), key = day(date); chart.push({date,key,seconds:Object.values(days[key] || {}).reduce((a,b) => a+Number(b || 0),0)}); }
    const seconds = chart.reduce((a,b) => a+b.seconds,0), todayMinutes = Math.floor(chart[6].seconds/60), goal = data.goal || 30;
    $('today-minutes').innerHTML = bn(todayMinutes) + '<span>মিনিট</span>';
    $('daily-goal-label').textContent = 'লক্ষ্য '+bn(goal)+' মিনিট';
    $('goal-circle').style.strokeDashoffset = String(371*(1-Math.min(1,todayMinutes/goal)));
    $('week-time').textContent = bn(seconds/60)+' মিনিট'; $('week-days').textContent = bn(chart.filter(d => d.seconds>0).length)+' দিন পড়েছেন';
    const max = Math.max(goal*60,...chart.map(d => d.seconds));
    $('activity-chart').innerHTML = chart.map(d => `<div class="chart-col" title="${d.key}: ${Math.round(d.seconds/60)} min" aria-label="${d.key}: ${Math.round(d.seconds/60)} minutes"><div class="chart-bar" style="--bar:${Math.max(0,d.seconds/max*95)}%"></div><small>${d.date.toLocaleDateString('bn-BD',{weekday:'short',timeZone:'Asia/Dhaka'})}</small></div>`).join('');
    $('progress-table').innerHTML = modules.map(m => { const s = metric(m.id); return `<tr><td><a href="${href(m)}">${esc(m.bn)}</a><small>${esc(m.en)} · ${esc(m.categoryName)}</small></td><td>${s.error ? 'Unavailable' : format(s.attempted)}</td><td>${accuracy(s)}</td><td>${format(s.mastered)}</td><td>${format(s.due)}</td><td>${esc(shortDate(recent[m.id]))}</td></tr>`; }).join('');
  }
  async function refresh() {
    clearTimeout(refreshTimer);
    const state = StudyStore.status();
    $('sync-status').innerHTML = '<i></i>'+esc(state.label); $('sync-status').title = state.error;
    $('sync-status').classList.toggle('pending',!!state.error);
    $('footer-sync').textContent = state.lastSync ? 'Last cloud sync '+new Date(state.lastSync).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : state.label;
    if (!state.uid) return;
    moreBooks();
    summaries = await StudyStore.summaries();
    renderOverview(); if (view === 'library') renderLibrary();
  }
  async function route() {
    const [next,id] = location.hash.slice(1).split('/');
    const target = ['overview','library','review','progress','study'].includes(next) ? next : 'overview';
    if (currentModule && (target !== 'study' || id !== currentModule)) {
      // Allow the original tools' 120ms save debounces to commit before removing the frame.
      await new Promise(resolve => setTimeout(resolve,200));
      $('study-frame-host').replaceChildren(); currentModule = null;
    }
    view = target;
    $('sidebar').classList.remove('open'); $('mobile-menu').setAttribute('aria-expanded','false');
    syncNavigation();
    document.querySelectorAll('[data-route]').forEach(a => a.classList.toggle('active',a.dataset.route === view || (view === 'study' && a.dataset.route === 'library')));
    const studying = target === 'study', mod = studying && modules.find(m => m.id === id);
    if (mod && mod.role === 'hub') { location.replace(mod.path); return; }
    if (studying && !mod) { location.hash = '#library'; toast('That study tool was not found.'); return; }
    document.documentElement.classList.toggle('studying',studying); document.documentElement.classList.toggle('in-case',target === 'overview');
    $('dashboard-view').hidden = studying; $('study-view').hidden = !studying;
    $('breadcrumb').textContent = studying ? mod.categoryName : {overview:'Overview',library:'Study Library',review:'Review Queue',progress:'Progress Record'}[target];
    for (const v of ['overview','library','review','progress']) $(v+'-content').hidden = v !== target;
    const copy = {overview:['Preparation, all together.','এক জায়গায় সব বিষয়, প্রতিদিনের অগ্রগতি।'],library:['Five books, and the tools beside them.','পাঁচ খণ্ডের পাঠাগার, আর বাড়তি প্রস্তুতির টুল।'],review:['Keep your knowledge close.','নিয়মিত রিভিশনে শেখা হোক আরও স্থায়ী।'],progress:['See how far you’ve come.','সব বিষয়ের অগ্রগতির একত্রিত রেকর্ড।']};
    if (!studying) { $('page-title').textContent=copy[target][0]; $('page-description').textContent=copy[target][1]; }
    if (target === 'library') { category = id === 'tfp' ? 'course' : ['books','tool','archive','course'].includes(id) ? id : 'all'; renderLibrary(); }
    document.querySelectorAll('.category-nav a').forEach(link => link.classList.toggle('active',target === 'library' && link.getAttribute('href') === '#library/'+id));
    if (studying && currentModule !== id) {
      currentModule = id; $('study-title').textContent = mod.bn; $('study-subtitle').textContent = mod.en;
      $('standalone-link').href = mod.path;
      const frame = document.createElement('iframe'); frame.title = mod.bn+' — '+mod.en; frame.src = mod.path;
      $('study-frame-host').append(frame);
    }
    window.scrollTo(0,0); refresh();
  }
  function download(data,name) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a = document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  async function backup() { download(await StudyStore.exportBackup(),'myjobpreparation-'+day(new Date())+'.json'); }
  function countdown() {
    const value=$('exam-input').value;
    const days=value ? Math.ceil((new Date(value+'T23:59:59+06:00')-Date.now())/86400000) : null;
    $('exam-countdown').textContent = days === null ? '' : days < 0 ? 'Your selected exam date has passed.' : days+' days to your selected exam date.';
  }
  $('mobile-menu').onclick=() => setNavigation($('sidebar').inert);
  $('sidebar-close').onclick=() => setNavigation(false,true);
  $('navigation-backdrop').onclick=() => setNavigation(false,true);
  $('account-button').onclick=() => { if (window.AG_OPEN_ACCOUNT) window.AG_OPEN_ACCOUNT(); };
  $('header-account-button').onclick=() => { if (window.AG_OPEN_ACCOUNT) window.AG_OPEN_ACCOUNT(); };
  $('approvals-button').onclick=() => { if (window.AG_OPEN_APPROVALS) window.AG_OPEN_APPROVALS(); };
  $('goal-drawer').onclick=() => $('settings-button').click();
  mobileNavigation.addEventListener('change',() => { if (summaries.length) renderCase(); });
  $('settings-button').onclick=() => { const data=StudyStore.hubData(); $('goal-input').value=data.goal || 30; $('exam-input').value=data.examDate || ''; countdown(); $('settings-dialog').showModal(); };
  document.querySelectorAll('[data-close-dialog]').forEach(b => b.onclick=() => b.closest('dialog').close());
  $('exam-input').oninput=countdown;
  $('settings-form').onsubmit=e => { e.preventDefault(); const data=StudyStore.hubData(); data.goal=Number($('goal-input').value); data.examDate=$('exam-input').value; StudyStore.saveHub(data); $('settings-dialog').close(); toast('Study settings saved.'); StudyStore.flush(); renderOverview(); };
  $('category-filters').onclick=e => { const button=e.target.closest('[data-category]'); if (button) { category=button.dataset.category; renderLibrary(); } };
  ['module-search','section-filter','sort-modules','saved-only'].forEach(id => $(id).addEventListener(id === 'module-search' ? 'input' : 'change',renderLibrary));
  document.addEventListener('click',e => { const button=e.target.closest('[data-save]'); if (!button) return; const data=StudyStore.hubData(); data.saved ||= {}; data.saved[button.dataset.save]=!data.saved[button.dataset.save]; StudyStore.saveHub(data); renderLibrary(); renderOverview(); });
  document.addEventListener('keydown',e => { if(e.defaultPrevented || e.target.closest?.('dialog,#ag-sidebar')) return; if (e.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { e.preventDefault(); if (view !== 'library') location.hash='#library'; setTimeout(() => $('module-search').focus(),0); } if (e.key === 'Escape' && mobileNavigation.matches && $('sidebar').classList.contains('open')) setNavigation(false,true); });
  $('export-button').onclick=async () => { try { await backup(); toast('Backup downloaded for every study tool.'); } catch(e) { toast('Backup failed: '+e.message); } };
  $('import-button').onclick=() => $('import-file').click();
  $('import-file').onchange=async e => { const file=e.target.files[0]; if (!file) return; try { if (file.size>20*1024*1024) throw new Error('Backup is too large (maximum 20 MB).'); pendingBackup=StudyStore.validateBackup(JSON.parse(await file.text())); $('restore-description').textContent=Object.keys(pendingBackup.modules).length+' module records · exported '+new Date(pendingBackup.exportedAt).toLocaleString(); $('restore-dialog').showModal(); } catch(e) { toast(e.message); } finally { $('import-file').value=''; } };
  $('confirm-restore').onclick=async () => { const button=$('confirm-restore'); button.disabled=true; try { await backup(); await StudyStore.importBackup(pendingBackup); $('restore-dialog').close(); toast('Progress restored.'); await refresh(); } catch(e) { toast('Restore failed: '+e.message); } finally { button.disabled=false; } };
  $('sync-button').onclick=async () => { $('sync-button').disabled=true; await StudyStore.syncNow(); $('sync-button').disabled=false; toast(StudyStore.status().label); };
  StudyStore.onChange(() => { clearTimeout(refreshTimer); refreshTimer=setTimeout(refresh,250); });
  window.addEventListener('study-ready',refresh); window.addEventListener('hashchange',route);
  window.addEventListener('study-ready',syncAccountControls);
  syncAccountControls();
  window.addEventListener('resize',syncNavigation);
  $('today').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Dhaka'});
  // Category counts come from the catalog so the navigation never drifts from it.
  document.querySelectorAll('[data-count]').forEach(el => { const key = el.dataset.count; el.textContent = key === 'all' ? modules.filter(m => m.role !== 'hub' && m.role !== 'course').length + volumes.length : key === 'books' ? volumes.length : modules.filter(m => m.role === key).length; });
  icons(); route();
})();
