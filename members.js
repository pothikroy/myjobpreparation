// The register of members, for the owner only. The page hides nothing by itself: Firestore's rules decide who may read the list.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const ms = t => !t ? 0 : typeof t === 'number' ? t : t.toMillis ? t.toMillis() : t.seconds ? t.seconds * 1000 : 0;
  const day = t => t ? new Date(t).toLocaleDateString('bn-BD', { day:'numeric', month:'short', year:'numeric', timeZone:'Asia/Dhaka' }) : '—';
  const span = s => { const m = Math.floor((+s || 0) / 60), h = Math.floor(m / 60); return h ? bn(h) + ' ঘণ্টা ' + bn(m % 60) + ' মিনিট' : bn(m) + ' মিনিট'; };
  const STATUS = { pending:'অপেক্ষায়', approved:'সদস্য', denied:'বন্ধ' }, WAY = { google:'Google', email:'ইমেইল', phone:'মোবাইল' }, DAY = 86400000;
  let db, people = [], tab = 'all';

  function shown() {
    const q = $('find').value.trim().toLowerCase(), exam = $('exam').value, sort = $('sort').value;
    const list = people.filter(p => (tab === 'all' || (tab === 'erase' ? p.erase : p.status === tab)) && (!exam || p.exam === exam) && [p.name, p.email, p.phone].join(' ').toLowerCase().includes(q));
    const by = { joined:(a, b) => b.joined - a.joined, seen:(a, b) => b.seen - a.seen, time:(a, b) => b.time - a.time, name:(a, b) => a.name.localeCompare(b.name, 'bn') };
    return list.sort(by[sort]);
  }
  function row(p) {
    const does = [];
    if (p.status !== 'approved') does.push(`<button class="yes" data-do="approved">${p.status === 'denied' ? 'আবার চালু করুন' : 'অনুমোদন দিন'}</button>`);
    if (p.status !== 'denied') does.push(`<button data-do="denied">${p.status === 'approved' ? 'বন্ধ করুন' : 'ফিরিয়ে দিন'}</button>`);
    does.push('<button class="no" data-do="remove">মুছুন</button>');
    return `<tr data-id="${esc(p.id)}"><td><b>${esc(p.name || 'নাম নেই')}</b><small>${esc([p.email, p.phone].filter(Boolean).join(' · '))}</small>${p.erase ? '<small class="ask">তথ্য মুছতে বলেছেন</small>' : ''}</td><td data-t="পরীক্ষা">${esc(p.exam || '—')}</td><td data-t="যেভাবে এসেছেন">${WAY[p.method] || '—'}</td><td data-t="যোগ দিয়েছেন">${day(p.joined)}</td><td data-t="শেষ এসেছেন">${day(p.seen)}</td><td data-t="মোট সময়">${span(p.time)}</td><td><span class="st ${STATUS[p.status] ? p.status : ''}">${STATUS[p.status] || esc(p.status)}</span></td><td><div class="does">${does.join('')}</div></td></tr>`;
  }
  function draw() {
    const now = Date.now(), members = people.filter(p => p.status === 'approved'), count = k => people.filter(p => k === 'erase' ? p.erase : p.status === k).length;
    $('figures').innerHTML = [[members.length, 'সদস্য'], [count('pending'), 'অনুমোদনের অপেক্ষায়'], [people.filter(p => now - p.joined < 30 * DAY).length, '৩০ দিনে নতুন'], [members.filter(p => now - p.seen < 7 * DAY).length, '৭ দিনে এসেছেন']].map(([n, t]) => `<div><b>${bn(n)}</b>${t}</div>`).join('');
    const wants = {}; people.forEach(p => { const k = p.exam || 'জানা নেই'; wants[k] = (wants[k] || 0) + 1; });
    const top = Object.entries(wants).sort((a, b) => b[1] - a[1]);
    $('wants').innerHTML = people.length ? '<h2>কে কোন পরীক্ষার জন্য পড়ছেন</h2>' + top.map(([k, n]) => `<div><span>${esc(k)}</span><i style="--w:${n / top[0][1] * 100}%"></i><b>${bn(n)}</b></div>`).join('') : '';
    const keep = $('exam').value; $('exam').innerHTML = '<option value="">সব পরীক্ষা</option>' + top.filter(([k]) => k !== 'জানা নেই').map(([k]) => `<option>${esc(k)}</option>`).join(''); $('exam').value = keep; if ($('exam').selectedIndex < 0) $('exam').value = '';
    $('tabs').innerHTML = [['all', 'সবাই', people.length], ['pending', 'অপেক্ষায়', count('pending')], ['approved', 'সদস্য', members.length], ['denied', 'বন্ধ', count('denied')], ['erase', 'মুছতে বলেছেন', count('erase')]].filter(t => t[0] !== 'erase' || t[2]).map(([k, t, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${t} ${bn(n)}</button>`).join('');
    const list = shown();
    $('rows').innerHTML = list.map(row).join('');
    $('none').hidden = !!list.length; $('none').textContent = people.length ? 'এই বাছাইয়ে কেউ নেই।' : 'এখনো কেউ আবেদন করেননি।';
    $('csv').disabled = !list.length;
  }
  function say(text, bad) { $('said').textContent = text; $('said').className = bad ? 'bad' : ''; }
  async function act(button) {
    const p = people.find(x => x.id === button.closest('tr').dataset.id), ref = db.collection('accessRequests').doc(p.id), who = p.name || p.email || p.phone, to = button.dataset.do;
    if (to === 'remove' && !confirm(who + '-কে খাতা থেকে মুছবেন? ফেরানো যাবে না। আবার আসতে হলে নতুন করে আবেদন করতে হবে। সাইন ইন ও পড়ার রেকর্ড এতে মোছে না, সেগুলো Firebase থেকে আলাদা মুছতে হয়।')) return;
    if (to === 'denied' && p.status === 'approved' && !confirm(who + '-এর প্রবেশ বন্ধ করবেন? পরে আবার চালু করা যাবে।')) return;
    button.disabled = true;
    try { await (to === 'remove' ? ref.delete() : ref.update({ status:to })); say(who + ': ' + (to === 'remove' ? 'মোছা হয়েছে।' : to === 'approved' ? 'অনুমোদন দেওয়া হয়েছে।' : 'প্রবেশ বন্ধ করা হয়েছে।')); }
    catch (e) { button.disabled = false; say('কাজটি হয়নি: ' + e.message, true); }
  }
  // A cell that starts like a formula is written as text, so a spreadsheet never runs what a stranger typed.
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  function csv() {
    const iso = t => t ? new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Dhaka' }).format(t) : '';
    const lines = [['Name', 'Email', 'Mobile', 'Exam', 'Joined with', 'Status', 'Joined', 'Last seen', 'Minutes on site'], ...shown().map(p => [p.name, p.email, p.phone, p.exam, p.method, p.status, iso(p.joined), iso(p.seen), Math.round(p.time / 60)])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.map(l => l.map(cell).join(',')).join('\r\n')], { type:'text/csv' })), a = document.createElement('a');
    a.href = url; a.download = 'members-' + iso(Date.now()) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // The key to the members' files is made on the owner's computer (tools/lock.mjs) and kept in Firestore, where the rules show it to members only.
  async function setKey(e) {
    try {
      const k = JSON.parse(await e.target.files[0].text()).k; if (typeof k !== 'string' || atob(k).length !== 32) throw new Error('এটি চাবির ফাইল নয়।');
      const old = await db.collection('vault').doc('key').get();
      if (old.exists && old.data().k !== k && !confirm('অন্য একটি চাবি আগে থেকেই আছে। বদলালে আগের চাবিতে বন্ধ করা ফাইল আর খুলবে না। বদলাবেন?')) return;
      await db.collection('vault').doc('key').set({ k, at:firebase.firestore.FieldValue.serverTimestamp() });
      say('চাবি জমা হয়েছে। অনুমোদিত সদস্যরাই শুধু এটি পাবেন।');
    } catch (x) { say('চাবি জমা হয়নি: ' + x.message, true); } finally { e.target.value = ''; }
  }
  window.AG_ON_GRANT = function (database, uid, role) {
    const page = $('register');
    if (role !== 'owner') { page.innerHTML = '<h1>এই খাতা শুধু মালিকের জন্য</h1><p><a href="index.html">পাঠাগারে ফিরে যান</a></p>'; return; }
    db = database;
    page.innerHTML = `<header class="mhead"><h1>সদস্য খাতা</h1><a href="index.html">পাঠাগারে ফিরে যান</a></header><section class="figures" id="figures"></section><section class="wants" id="wants"></section>
<div class="bar"><input id="find" type="search" placeholder="নাম, ইমেইল বা মোবাইল দিয়ে খুঁজুন" aria-label="সদস্য খুঁজুন"><select id="exam" aria-label="পরীক্ষা"></select><select id="sort" aria-label="সাজানো"><option value="joined">নতুন আগে</option><option value="seen">শেষ যিনি এসেছেন</option><option value="time">বেশি সময় আগে</option><option value="name">নাম অনুযায়ী</option></select><button id="csv">এক্সেলের জন্য নামান</button><label class="keyfile">পাঠাগারের চাবি বসান<input id="key" type="file" accept=".json"></label></div>
<div class="tabs" id="tabs"></div><table><thead><tr><th>নাম ও যোগাযোগ</th><th>পরীক্ষা</th><th>যেভাবে এসেছেন</th><th>যোগ দিয়েছেন</th><th>শেষ এসেছেন</th><th>মোট সময়</th><th>অবস্থা</th><th></th></tr></thead><tbody id="rows"></tbody></table><p class="none" id="none" hidden></p><p id="said" role="status"></p>`;
    $('find').oninput = $('exam').onchange = $('sort').onchange = draw; $('csv').onclick = csv;
    $('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; draw(); $('tabs').querySelector('[aria-pressed=true]').focus(); } };
    $('rows').onclick = e => { const b = e.target.closest('[data-do]'); if (b) act(b); };
    $('key').onchange = setKey;
    draw();
    db.collection('accessRequests').onSnapshot(qs => {
      people = []; qs.forEach(doc => { const d = doc.data(); people.push({ id:doc.id, name:d.name || '', email:d.email || '', phone:d.phone || '', exam:d.exam || '', method:d.method || '', status:d.status || 'pending', joined:ms(d.requestedAt), seen:ms(d.lastActiveAt), time:+d.totalTimeSpent || 0, erase:!!d.deleteAskedAt }); });
      draw();
    }, e => say('তালিকা আনা যায়নি: ' + e.message, true));
  };
})();
