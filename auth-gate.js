/* ====================================================================
   auth-gate.js — shared login / approval / progress-sync logic.
   Loaded by every page. Each page sets window.AG_PAGE before this
   script runs (id, title, optional storage spec, optional admin flag).
   ==================================================================== */
(function(){

  var ICON_POWER = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v8"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>';
  var ICON_USER = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>';
  var ICON_SHIELD = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5l8-3z"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  var ICON_HOME = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-6h5v6"/></svg>';

  // Resolve the site root from this script's own src, so the home link works
  // at any folder depth without each page having to declare it.
  var HOME_URL = (function(){
    try{
      var list = document.getElementsByTagName('script');
      for(var i=list.length-1; i>=0; i--){
        var src = list[i].getAttribute('src') || '';
        if(src.indexOf('auth-gate.js') !== -1){
          return new URL(src.split('?')[0].replace(/auth-gate\.js$/, 'index.html'), location.href).href;
        }
      }
    }catch(e){}
    return null;
  })();

  function isHomePage(){
    if(!HOME_URL) return false;
    try{
      var home = new URL(HOME_URL).pathname.replace(/index\.html$/, '');
      var here = location.pathname.replace(/index\.html$/, '');
      return home === here;
    }catch(e){ return false; }
  }
  var ICON_CLOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>';

  function buildOverlay(){
    var css = document.createElement('style');
    css.textContent = [
      /* ---- edge tab + sidebar (replaces the old floating badge) ---- */
      '#ag-tab{position:fixed;top:50%;right:0;transform:translateY(-50%);z-index:99997;',
      'background:#182430;color:#cfe0ea;border:1px solid #2c3b48;border-right:none;',
      'border-radius:10px 0 0 10px;width:34px;height:52px;display:flex;align-items:center;',
      'justify-content:center;cursor:grab;box-shadow:-4px 0 14px rgba(0,0,0,.18);touch-action:none;',
      'user-select:none;}',
      '#ag-tab:active{cursor:grabbing;}',
      '#ag-tab svg{width:18px;height:18px;}',
      '#ag-sidebar{position:fixed;top:0;right:0;bottom:0;width:270px;max-width:82vw;z-index:99998;',
      'background:#182430;color:#cfe0ea;border-left:1px solid #2c3b48;box-shadow:-8px 0 30px rgba(0,0,0,.25);',
      "font-family:'Segoe UI',system-ui,sans-serif;transform:translateX(100%);transition:transform .2s ease;",
      'display:flex;flex-direction:column;}',
      '#ag-sidebar.open{transform:translateX(0);}',
      '#ag-sb-head{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 12px;',
      'border-bottom:1px solid #2c3b48;}',
      '#ag-sb-head b{font-size:13px;}',
      '#ag-sb-close{background:none;border:none;color:#9fb0bd;cursor:pointer;padding:4px;}',
      '#ag-sb-body{padding:16px;overflow-y:auto;flex:1;}',
      '.ag-acct{display:flex;align-items:center;gap:10px;padding:10px;background:#101820;border-radius:10px;margin-bottom:14px;}',
      '.ag-acct svg{flex-shrink:0;color:#a9702f;}',
      '.ag-acct .em{font-size:12px;word-break:break-all;line-height:1.4;}',
      '.ag-acct .role{font-size:10px;color:#a9702f;text-transform:uppercase;letter-spacing:.06em;}',
      '.sync-status{font-size:10.5px;line-height:1.5;margin:-4px 0 14px;padding:0 2px;color:#9fb0bd;}',
      '#ag-home-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;',
      'background:#1d3340;color:#8fc8e6;border:1px solid #2c4d61;border-radius:9px;padding:10px;',
      'font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;text-decoration:none;',
      'box-sizing:border-box;margin-bottom:10px;}',
      '#ag-signout-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;',
      'background:#3a2420;color:#e8a37c;border:1px solid #5a332c;border-radius:9px;padding:10px;',
      'font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;}',
      '#ag-admin-section{margin-top:20px;padding-top:16px;border-top:1px solid #2c3b48;}',
      '#ag-admin-section h4{display:flex;align-items:center;gap:6px;font-size:12.5px;margin:0 0 10px;color:#cfe0ea;}',
      '.ag-req-row{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-bottom:1px solid #22303c;font-size:12px;}',
      '.ag-req-row .em{word-break:break-all;font-weight:600;}',
      '.ag-req-row .tm{font-size:10.5px;color:#9fb0bd;display:flex;align-items:center;gap:4px;}',
      '.ag-req-row .st{font-size:10px;text-transform:uppercase;letter-spacing:.05em;}',
      '.ag-req-actions{display:flex;gap:6px;flex-wrap:wrap;}',
      '.ag-req-actions button{flex:1;min-width:56px;border:none;border-radius:6px;padding:6px;font-size:11px;',
      'font-weight:700;color:#fff;cursor:pointer;}'
    ].join('');
    css.textContent += [
      '#ag-sidebar{width:360px;max-width:100vw;background:var(--ui-surface,#fff);color:var(--ui-text,#192f3b);border-color:var(--ui-border,#dbe4e9);box-shadow:-10px 0 60px #132b4026;font-family:Inter,"Noto Sans Bengali","Nirmala UI",sans-serif;}',
      '#ag-sb-head{padding:22px;border-color:var(--ui-border,#dbe4e9);}#ag-sb-head b{font-size:18px;}#ag-sb-close{min-height:42px;min-width:42px;color:var(--ui-muted,#526875);}',
      '#ag-sb-head{flex-shrink:0;}#ag-sb-body{padding:22px;min-height:0;}.ag-acct{padding:16px;background:var(--ui-surface-2,#eef3f6);margin-bottom:18px;}.ag-acct .em{font-size:14px;line-height:1.6;}.ag-acct .role{font-size:12px;color:var(--ui-accent,#17665d);}.ag-acct svg{color:var(--ui-accent,#17665d);}',
      '.sync-status{font-size:13px;line-height:1.8;color:var(--ui-muted,#526875);margin:0 0 18px;}#ag-home-btn{min-height:46px;font-size:14px;color:var(--ui-accent,#17665d);background:var(--ui-accent-soft,#e5f2ed);border-color:var(--ui-border,#dbe4e9);}',
      '#ag-signout-btn{min-height:46px;font-size:14px;color:#a03535;background:#faeaea;border-color:#edcaca;}#ag-admin-section{border-color:var(--ui-border,#dbe4e9);}#ag-admin-section h4{font-size:15px;color:var(--ui-text,#192f3b);}',
      '.ag-req-row{font-size:14px;border-color:var(--ui-border,#dbe4e9);}.ag-req-row .tm,.ag-req-row .st{font-size:12px;color:var(--ui-muted,#526875);}.ag-req-actions button{min-height:42px;font-size:13px;}',
      '.ag-register{display:flex;align-items:center;justify-content:center;min-height:46px;margin:0 0 6px;border-radius:9px;background:#7a2331;color:#fdeecb;font-weight:700;font-size:14px;text-decoration:none;}',
      '.ag-mine{display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin:14px 0 0;font-size:13px;}.ag-mine a{color:inherit;}.ag-mine button{min-height:40px;padding:0;border:0;background:none;color:#a03535;font:inherit;text-decoration:underline;cursor:pointer;}',
      '#ag-sidebar :focus-visible{outline:3px solid #315f92;outline-offset:3px;}'
    ].join('');
    document.head.appendChild(css);
    var ov = document.getElementById('ag-overlay');
    if(!ov){ ov = document.createElement('div'); ov.id='ag-overlay'; document.body.insertBefore(ov, document.body.firstChild); }
    // The two main pages carry the front door in their own HTML, so it shows before any script; other pages get it here.
    if(!document.querySelector('link[href*="gate.css"]')){
      var link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = new URL('gate.css?v=2', HOME_URL || location.href).href;
      document.head.appendChild(link);
      ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0a1519';
      link.onload = link.onerror = function(){ ov.style.background = ''; };
    }
    if(!ov.querySelector('.gate-door')) ov.innerHTML = '<span class="gate-door l"></span><span class="gate-door r"></span><div id="ag-box"></div>';
    ov.className = 'gate';
    return ov;
  }

  var LOCK = '<svg class="gate-lock" viewBox="0 0 62 78" aria-hidden="true"><path d="M17 38V22a14 14 0 0 1 28 0v16" fill="none" stroke="#c9ced0" stroke-width="7"/><rect x="6" y="34" width="50" height="40" rx="8" fill="#d6ac52"/><rect x="6" y="34" width="50" height="40" rx="8" fill="none" stroke="#8d6b2c" stroke-width="2"/><path d="M31 47a5 5 0 0 1 3 9l2 9H26l2-9a5 5 0 0 1 3-9z" fill="#3b2a0e"/></svg>';
  var GOOGLE = '<svg class="gate-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.900 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600l8-6.200z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';

  // Every state of the front door is drawn in the middle box; the bookcase doors stay as they are.
  function render(overlay, html){
    overlay.removeAttribute('data-state');
    overlay.style.display = 'flex';
    overlay.querySelector('#ag-box').innerHTML = html;
  }
  function card(overlay, html){ render(overlay, '<div class="gate-card">'+LOCK+'<small>MathMinistration পাঠাগার · সদস্য কার্ড</small>'+html+'</div>'); }

  function showLoading(overlay, msg){
    var line = overlay.querySelector('.gate-load p');
    if(line){ if(msg) line.textContent = msg; return; }
    render(overlay, '<div class="gate-load" role="status"><span class="obook" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><p>'+(msg||'পাঠাগারের দরজা খোলা হচ্ছে…')+'</p></div>');
  }

  function openDoors(overlay){
    overlay.setAttribute('data-state','open');
    setTimeout(function(){ if(overlay.getAttribute('data-state') === 'open') overlay.style.display = 'none'; },
      matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 960);
  }

  var $id = function(id){ return document.getElementById(id); };
  var esc = function(t){ return String(t == null ? '' : t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  // Which ways of signing in are shown is set in firebase-config.js. Each one must first be switched on in the Firebase console.
  var WAYS = window.AG_SIGN_IN_WAYS || (typeof SIGN_IN_WAYS === 'undefined' ? ['google'] : SIGN_IN_WAYS);
  var EXAMS = ['বিসিএস','ব্যাংক','শিক্ষক নিয়োগ ও নিবন্ধন','অন্যান্য সরকারি চাকরি','এখনো ঠিক করিনি'];
  // Owner rights need an address Google or a confirmation mail has proved, not only one that was typed.
  function isOwner(user){ return !!user && user.email === OWNER_EMAIL && user.emailVerified === true; }
  function proved(user){ return user.emailVerified || !!user.phoneNumber; }

  function why(e){
    return {
      'auth/invalid-email':'ইমেইল ঠিকানাটি ঠিক নয়। আবার দেখে লিখুন।',
      'auth/email-already-in-use':'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। সাইন ইন করুন, অথবা Google দিয়ে চেষ্টা করুন।',
      'auth/weak-password':'পাসওয়ার্ড আরও বড় দিন, অন্তত ৮ অক্ষর।',
      'auth/wrong-password':'ইমেইল বা পাসওয়ার্ড মেলেনি।','auth/user-not-found':'ইমেইল বা পাসওয়ার্ড মেলেনি।',
      'auth/invalid-credential':'ইমেইল বা পাসওয়ার্ড মেলেনি।','auth/invalid-login-credentials':'ইমেইল বা পাসওয়ার্ড মেলেনি।',
      'auth/too-many-requests':'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
      'auth/network-request-failed':'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।',
      'auth/operation-not-allowed':'এই উপায়টি এখনো চালু হয়নি। Google দিয়ে সাইন ইন করুন।',
      'auth/invalid-phone-number':'মোবাইল নম্বরটি ঠিক নয়। ০১ দিয়ে ১১ সংখ্যা লিখুন।',
      'auth/invalid-verification-code':'কোড মেলেনি। এসএমএসের ৬ সংখ্যার কোডটি লিখুন।',
      'auth/code-expired':'কোডের মেয়াদ শেষ। নতুন কোড নিন।',
      'auth/popup-blocked':'ব্রাউজার Google-এর জানালা আটকে দিয়েছে। পপ-আপ চালু করে আবার চাপুন।'
    }[e && e.code] || 'কাজটি হয়নি: '+(e && e.message || '');
  }
  function say(text, good){ var el = $id('ag-say'); if(el){ el.textContent = text || ''; el.className = 'gate-say'+(good ? ' good' : ''); } }
  // Runs one form action: the button waits, a problem is written on the card.
  function doing(button, work){
    if(button.disabled) return; button.disabled = true; say('');
    Promise.resolve().then(work).catch(function(e){
      if(e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
      say(why(e));
    }).then(function(){ if(button.isConnected) button.disabled = false; });
  }
  // Bangla or English digits, with or without +88, become +8801XXXXXXXXX. Anything else gives ''.
  function mobile(text){
    var d = String(text).replace(/[০-৯]/g,function(c){ return '০১২৩৪৫৬৭৮৯'.indexOf(c); }).replace(/[^\d]/g,'').replace(/^(00)?88(?=01)/,'');
    return /^01[3-9]\d{8}$/.test(d) ? '+88'+d : '';
  }
  var FIELD = function(id, label, attrs){ return '<label class="gate-field" for="'+id+'">'+label+'<input id="'+id+'" '+attrs+'></label>'; };
  var SAY = '<p id="ag-say" class="gate-say" role="alert"></p>';

  // Reading before sign-in (library/visitor.js), on the two main pages only. False: show the usual card.
  function visit(overlay, auth, provider, waiting){
    var page = window.AG_PAGE || {}, home = page.id === 'index', more = WAYS.length > 1;
    if(!window.Visitor || (home && !waiting && location.hash.length > 1)) return false;
    if(Visitor.on) return true;
    Visitor.open({
      home: home, waiting: waiting, google: more ? '' : GOOGLE,
      signIn: function(){
        if(more){ showLogin(overlay, auth, provider); return; }
        auth.signInWithPopup(provider).catch(function(e){ if(!/popup-closed|cancelled-popup/.test(e && e.code)) Lib.toast(why(e)); });
      },
      open: function(){ openDoors(overlay); },
      fail: function(){ if(waiting) showPending(overlay, auth); else showLogin(overlay, auth, provider); }
    });
    return true;
  }

  function showLogin(overlay, auth, provider){
    var more = WAYS.indexOf('email') > -1 || WAYS.indexOf('phone') > -1;
    card(overlay,
      '<h2>নাম লিখিয়ে ভেতরে আসুন</h2>'+
      '<p>সদস্য হলে সাইন ইন করলেই ঢুকবেন। নতুন হলে কার্ড জমা দিন, অনুমোদনের পর ঢুকতে পারবেন।</p>'+
      (more ? '' : '<div class="gate-row" aria-hidden="true">নাম <span><svg viewBox="0 0 150 30"><path pathLength="1" d="M4 21c6-14 12-15 11-8s-8 11-6 11 7-9 12-9-3 10 2 9 6-10 10-10-4 11 1 10 7-14 11-19-8 20-3 19 8-9 12-9-5 10 0 9 9-10 14-9-4 10 1 9c9-2 20-12 40-13"/></svg></span></div>')+
      '<button class="ag-primary" id="ag-signin">'+GOOGLE+'Google দিয়ে সাইন ইন</button>'+
      (more ? '<div class="gate-or">অথবা</div><div class="gate-ways">'+
        (WAYS.indexOf('email') > -1 ? '<button class="ag-ghost" id="ag-by-email">ইমেইল দিয়ে</button>' : '')+
        (WAYS.indexOf('phone') > -1 ? '<button class="ag-ghost" id="ag-by-phone">মোবাইল দিয়ে</button>' : '')+'</div>' : '')+SAY+
      (window.Visitor && Visitor.on ? '<div class="gate-links"><button type="button" id="ag-free">ফ্রি অধ্যায়ে ফিরে যান</button></div>' : ''));
    if($id('ag-free')) $id('ag-free').onclick = function(){ openDoors(overlay); };
    $id('ag-signin').onclick = function(){ doing(this, function(){ return auth.signInWithPopup(provider); }); };
    if($id('ag-by-email')) $id('ag-by-email').onclick = function(){ showEmail(overlay, auth, provider, false); };
    if($id('ag-by-phone')) $id('ag-by-phone').onclick = function(){ showPhone(overlay, auth, provider); };
  }

  function showEmail(overlay, auth, provider, fresh, typed){
    card(overlay,
      '<h2>'+(fresh ? 'নতুন অ্যাকাউন্ট' : 'ইমেইল দিয়ে সাইন ইন')+'</h2><form id="ag-form" novalidate>'+
      FIELD('ag-email','ইমেইল','type="email" autocomplete="email" inputmode="email" required')+
      FIELD('ag-pass','পাসওয়ার্ড'+(fresh ? ' (অন্তত ৮ অক্ষর)' : ''),'type="password" autocomplete="'+(fresh ? 'new-password' : 'current-password')+'" required')+
      SAY+'<button class="ag-primary" type="submit">'+(fresh ? 'অ্যাকাউন্ট খুলুন' : 'সাইন ইন')+'</button></form>'+
      '<div class="gate-links"><button type="button" id="ag-swap">'+(fresh ? 'আগের অ্যাকাউন্ট আছে' : 'নতুন অ্যাকাউন্ট খুলুন')+'</button>'+
      (fresh ? '' : '<button type="button" id="ag-forgot">পাসওয়ার্ড ভুলে গেছি</button>')+'<button type="button" id="ag-back">ফিরে যান</button></div>');
    var email = $id('ag-email'), pass = $id('ag-pass'); email.value = typed || ''; email.focus();
    $id('ag-form').onsubmit = function(e){
      e.preventDefault();
      doing(e.target.querySelector('[type=submit]'), function(){
        var address = email.value.trim();
        if(!/^\S+@\S+\.\S+$/.test(address)){ email.focus(); throw {code:'auth/invalid-email'}; }
        if(fresh && pass.value.length < 8){ pass.focus(); throw {code:'auth/weak-password'}; }
        if(!pass.value){ pass.focus(); throw {code:'auth/wrong-password'}; }
        return fresh ? auth.createUserWithEmailAndPassword(address, pass.value).then(function(r){ return r.user.sendEmailVerification(); }) : auth.signInWithEmailAndPassword(address, pass.value);
      });
    };
    $id('ag-swap').onclick = function(){ showEmail(overlay, auth, provider, !fresh, email.value); };
    $id('ag-back').onclick = function(){ showLogin(overlay, auth, provider); };
    if($id('ag-forgot')) $id('ag-forgot').onclick = function(){
      doing(this, function(){
        if(!/^\S+@\S+\.\S+$/.test(email.value.trim())){ email.focus(); throw {code:'auth/invalid-email'}; }
        var told = function(){ say('এই ইমেইলে অ্যাকাউন্ট থাকলে নতুন পাসওয়ার্ডের লিংক পাঠানো হয়েছে।', true); };
        return auth.sendPasswordResetEmail(email.value.trim()).then(told, function(e){ if(e.code === 'auth/user-not-found') told(); else throw e; });
      });
    };
  }

  function showPhone(overlay, auth, provider){
    var sent = null, robot = null;
    card(overlay,
      '<h2>মোবাইল দিয়ে সাইন ইন</h2><form id="ag-form" novalidate>'+
      FIELD('ag-phone','মোবাইল নম্বর','type="tel" autocomplete="tel" inputmode="tel" placeholder="01XXXXXXXXX" required')+
      '<div id="ag-code-row" hidden>'+FIELD('ag-code','এসএমএসের ৬ সংখ্যার কোড','type="text" autocomplete="one-time-code" inputmode="numeric" maxlength="6"')+'</div><div id="ag-robot"></div>'+
      SAY+'<button class="ag-primary" type="submit">কোড পাঠান</button></form><div class="gate-links"><button type="button" id="ag-back">ফিরে যান</button></div>');
    var phone = $id('ag-phone'); phone.focus();
    $id('ag-back').onclick = function(){ if(robot) robot.clear(); showLogin(overlay, auth, provider); };
    $id('ag-form').onsubmit = function(e){
      e.preventDefault(); var button = e.target.querySelector('[type=submit]');
      doing(button, function(){
        if(sent) return sent.confirm($id('ag-code').value.replace(/[০-৯]/g,function(c){ return '০১২৩৪৫৬৭৮৯'.indexOf(c); }).trim());
        var number = mobile(phone.value); if(!number){ phone.focus(); throw {code:'auth/invalid-phone-number'}; }
        robot = robot || new firebase.auth.RecaptchaVerifier('ag-robot', {size:'invisible'});
        return auth.signInWithPhoneNumber(number, robot).then(function(r){
          sent = r; phone.readOnly = true; $id('ag-code-row').hidden = false; $id('ag-code').focus(); button.textContent = 'যাচাই করুন'; say('কোড পাঠানো হয়েছে।', true);
        });
      });
    };
  }

  // A typed address counts only after its owner has opened the mail.
  function showVerify(overlay, auth, user, next){
    card(overlay,
      '<h2>ইমেইল যাচাই করুন</h2><p><b>'+esc(user.email)+'</b> ঠিকানায় একটি লিংক গেছে। লিংকটি খুলে এখানে ফিরে আসুন। না পেলে স্প্যাম ফোল্ডার দেখুন।</p>'+SAY+
      '<button class="ag-primary" id="ag-checked">লিংক খুলেছি</button><div class="gate-links"><button type="button" id="ag-again">আবার পাঠান</button><button type="button" id="ag-signout">সাইন আউট</button></div>');
    $id('ag-checked').onclick = function(){ doing(this, function(){
      return user.reload().then(function(){ user = auth.currentUser || user; if(!user.emailVerified){ say('এখনো যাচাই হয়নি। ইমেইলের লিংকটি আগে খুলুন।'); return; } return user.getIdToken(true).then(function(){ next(user); }); });
    }); };
    $id('ag-again').onclick = function(){ doing(this, function(){ return user.sendEmailVerification().then(function(){ say('আবার পাঠানো হয়েছে।', true); }); }); };
    $id('ag-signout').onclick = function(){ auth.signOut(); };
  }

  // Everyone new fills in the same card, whichever way they came.
  function showDetails(overlay, auth, user, ref, done){
    card(overlay,
      '<h2>আপনার পরিচয় দিন</h2><form id="ag-form" novalidate>'+
      FIELD('ag-name','আপনার নাম','type="text" autocomplete="name" maxlength="80" required')+
      (user.phoneNumber ? '' : FIELD('ag-phone','মোবাইল নম্বর <i>(না দিলেও চলবে)</i>','type="tel" autocomplete="tel" inputmode="tel" placeholder="01XXXXXXXXX"'))+
      '<label class="gate-field" for="ag-exam">কোন পরীক্ষার প্রস্তুতি<select id="ag-exam">'+EXAMS.map(function(x){ return '<option>'+x+'</option>'; }).join('')+'</select></label>'+
      '<label class="gate-tick"><input type="checkbox" id="ag-agree"><span>আমার তথ্য <a href="'+new URL('privacy.html', HOME_URL || location.href).href+'" target="_blank" rel="noopener">যেভাবে রাখা হয়</a> তাতে আমি রাজি</span></label>'+
      SAY+'<button class="ag-primary" type="submit">কার্ড জমা দিন</button></form><div class="gate-links"><button type="button" id="ag-signout">সাইন আউট</button></div>');
    $id('ag-name').value = user.displayName || ''; $id('ag-name').focus();
    $id('ag-signout').onclick = function(){ auth.signOut(); };
    $id('ag-form').onsubmit = function(e){
      e.preventDefault();
      doing(e.target.querySelector('[type=submit]'), function(){
        var name = $id('ag-name').value.trim(), typed = $id('ag-phone') ? $id('ag-phone').value.trim() : '', phone = user.phoneNumber || (typed ? mobile(typed) : '');
        if(name.length < 2){ $id('ag-name').focus(); say('আপনার নাম লিখুন।'); return; }
        if(typed && !phone){ $id('ag-phone').focus(); throw {code:'auth/invalid-phone-number'}; }
        if(!$id('ag-agree').checked){ $id('ag-agree').focus(); say('তথ্য রাখার নিয়মে টিক দিন।'); return; }
        var now = firebase.firestore.FieldValue.serverTimestamp(), from = (user.providerData && user.providerData[0] || {}).providerId || '';
        return ref.set({email:user.email || '', phone:phone, name:name, exam:$id('ag-exam').value,
          method:from === 'phone' ? 'phone' : from === 'password' ? 'email' : 'google', status:'pending', requestedAt:now, consentAt:now}).then(done);
      });
    };
  }

  function showPending(overlay, auth, read){
    card(overlay,
      '<h2>কার্ড তৈরি হচ্ছে</h2><span class="gate-stamp wait">অনুমোদনের অপেক্ষায়</span>'+
      '<p>আপনার আবেদন জমা হয়েছে। অনুমোদন হলে এই অ্যাকাউন্ট দিয়েই ভেতরে আসতে পারবেন।</p>'+
      (read && window.Visitor ? '<button class="ag-primary" id="ag-read" style="margin-bottom:10px">ফ্রি অধ্যায় পড়ুন</button>' : '')+
      '<button class="ag-ghost" id="ag-signout">সাইন আউট</button>');
    document.getElementById('ag-signout').onclick = function(){ auth.signOut(); };
    if($id('ag-read')) $id('ag-read').onclick = read;
  }

  function showDenied(overlay, auth){
    card(overlay,
      '<h2>প্রবেশ করা গেল না</h2><span class="gate-stamp no">অনুমোদিত নয়</span>'+
      '<p>এই অ্যাকাউন্ট দিয়ে এখন ভেতরে আসা যাবে না।</p>'+
      '<button class="ag-ghost" id="ag-signout">সাইন আউট</button>');
    document.getElementById('ag-signout').onclick = function(){ auth.signOut(); };
  }

  // ---------- sidebar: account + admin, tucked behind a small edge tab ----------
  function buildSidebar(user, role, auth, db, page, confirmed){
    var oldTab = document.getElementById('ag-tab'); if(oldTab) oldTab.remove();
    var oldSb = document.getElementById('ag-sidebar'); if(oldSb) oldSb.remove();

    var tab = document.createElement('div');
    tab.id = 'ag-tab';
    tab.innerHTML = ICON_USER;
    document.body.appendChild(tab);

    var sb = document.createElement('div');
    sb.id = 'ag-sidebar';
    sb.setAttribute('role','dialog');
    sb.setAttribute('aria-label','Account and access');
    sb.setAttribute('aria-modal','true');
    sb.setAttribute('aria-hidden','true');
    sb.inert = true;
    sb.innerHTML =
      '<div id="ag-sb-head"><b>অ্যাকাউন্ট</b><button id="ag-sb-close">'+ICON_CLOSE+'</button></div>'+
      '<div id="ag-sb-body">'+
        '<div class="ag-acct">'+ICON_USER+
          '<div><div class="em">'+esc(user.email || user.phoneNumber)+'</div>'+
          '<div class="role">'+(role==='owner'?'Owner':'Guest')+'</div></div>'+
        '</div>'+
        '<div id="ag-sync-status" class="sync-status">সিঙ্ক করার অপেক্ষায়…</div>'+
        (HOME_URL && !isHomePage() ? '<a id="ag-home-btn" href="'+HOME_URL+'">'+ICON_HOME+' হোমপেজ</a>' : '')+
        '<button id="ag-signout-btn">'+ICON_POWER+' Sign out</button>'+
        (role==='guest' ? '<p class="ag-mine"><a href="'+new URL('privacy.html', HOME_URL || location.href).href+'">আপনার তথ্য যেভাবে রাখা হয়</a><button type="button" id="ag-erase">আমার তথ্য মুছতে বলুন</button></p>' : '')+
        (page.admin && role==='owner' ? '<div id="ag-admin-section"><h4 id="ag-requests-title" tabindex="-1">'+ICON_SHIELD+' Access approvals</h4>'+(window.self===window.top ? '<a class="ag-register" href="'+new URL('members.html', HOME_URL || location.href).href+'">সদস্য খাতা খুলুন</a>' : '')+'<div id="ag-admin-list">Loading...</div></div>' : '')+
      '</div>';
    document.body.appendChild(sb);
    if(window.self !== window.top){ tab.style.display = 'none'; }

    var returnFocus = null;
    function openSidebar(section){
      returnFocus = document.activeElement;
      sb.inert = false; sb.setAttribute('aria-hidden','false'); sb.classList.add('open');
      var body = document.getElementById('ag-sb-body');
      body.scrollTop = section === 'approvals' ? document.getElementById('ag-admin-section').offsetTop - body.offsetTop : 0;
      (section === 'approvals' ? document.getElementById('ag-requests-title') : document.getElementById('ag-sb-close')).focus({preventScroll:true});
    }
    function closeSidebar(){
      sb.classList.remove('open');sb.inert = true;sb.setAttribute('aria-hidden','true');
      if(returnFocus && returnFocus.isConnected) returnFocus.focus();
    }
    window.AG_OPEN_ACCOUNT = openSidebar;
    window.AG_OPEN_APPROVALS = page.admin && role === 'owner' ? function(){ openSidebar('approvals'); } : null;
    tab.onclick = function(){ if(!tabWasDragged()) openSidebar(); };
    document.getElementById('ag-sb-close').setAttribute('aria-label','Close account panel');
    document.getElementById('ag-sb-close').onclick = closeSidebar;
    sb.addEventListener('keydown',function(e){
      if(e.key === 'Escape'){e.preventDefault();closeSidebar();}
      if(e.key !== 'Tab') return;
      var items = Array.prototype.filter.call(sb.querySelectorAll('button,a[href],input,select,textarea,[tabindex="0"]'),function(el){return !el.disabled && el.getClientRects().length;});
      if(!items.length) return;
      if(e.shiftKey && document.activeElement === items[0]){e.preventDefault();items[items.length-1].focus();}
      else if(!e.shiftKey && document.activeElement === items[items.length-1]){e.preventDefault();items[0].focus();}
    });
    document.getElementById('ag-signout-btn').onclick = async function(){ await StudyStore.flush(); localStorage.removeItem('ag_owner'); await auth.signOut(); location.reload(); };

    if($id('ag-erase')) $id('ag-erase').onclick = function(){
      var b = this;
      if(!confirm('আপনার নাম, যোগাযোগের তথ্য ও পড়ার রেকর্ড মুছতে মালিকের কাছে অনুরোধ যাবে। পাঠাবেন?')) return;
      b.disabled = true;
      db.collection('accessRequests').doc(user.uid).set({deleteAskedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true})
        .then(function(){ b.textContent = 'অনুরোধ পাঠানো হয়েছে'; }, function(){ b.disabled = false; b.textContent = 'পাঠানো যায়নি, আবার চাপুন'; });
    };

    var tabWasDragged = makeTabDraggable(tab);

    if(page.admin && role==='owner') Promise.resolve(confirmed).then(function(){ renderAdminList(db); });
  }

  // ---------- drag the edge tab up/down, remember position per device ----------
  function makeTabDraggable(tab){
    var saved = localStorage.getItem('ag_tab_top');
    if(saved){ tab.style.top = saved; tab.style.transform = 'translateY(-50%)'; }

    var dragging = false, moved = false, startY = 0, startCenter = 0, justDragged = false;

    function pointY(e){ return e.touches ? e.touches[0].clientY : e.clientY; }

    function onDown(e){
      dragging = true; moved = false;
      startY = pointY(e);
      var rect = tab.getBoundingClientRect();
      startCenter = rect.top + rect.height/2;
    }
    function onMove(e){
      if(!dragging) return;
      var y = pointY(e);
      if(Math.abs(y - startY) > 6) moved = true;
      if(!moved) return;
      e.preventDefault();
      var newCenter = startCenter + (y - startY);
      var min = 36, max = window.innerHeight - 36;
      newCenter = Math.max(min, Math.min(max, newCenter));
      tab.style.top = newCenter + 'px';
    }
    function onUp(){
      if(dragging && moved){
        localStorage.setItem('ag_tab_top', tab.style.top);
        justDragged = true;
        setTimeout(function(){ justDragged = false; }, 50);
      }
      dragging = false;
    }

    tab.addEventListener('mousedown', onDown);
    tab.addEventListener('touchstart', onDown, {passive:true});
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, {passive:false});
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);

    return function(){ return justDragged; };
  }

  function formatDuration(totalSeconds){
    var s = Math.max(0, Math.round(totalSeconds||0));
    var h = Math.floor(s/3600), m = Math.floor((s%3600)/60);
    if(h>0) return h+'h '+m+'m';
    if(m>0) return m+'m';
    return s+'s';
  }

  function renderAdminList(db){
    var list = document.getElementById('ag-admin-list');
    if(!list) return;
    db.collection('accessRequests').onSnapshot(function(qs){
      if(!document.getElementById('ag-admin-list')) return; // sidebar rebuilt/closed
      if(qs.empty){ list.textContent = 'No requests yet.'; return; }
      list.innerHTML = '';
      qs.forEach(function(doc){
        var d = doc.data(), row = document.createElement('div');
        row.className = 'ag-req-row';
        var statusColor = d.status==='approved' ? '#7fbf9e' : d.status==='denied' ? '#e08a8a' : '#e0b27a';
        row.innerHTML = '<div class="em">'+esc((d.name ? d.name+' · ' : '')+(d.email||d.phone||doc.id))+'</div>'+
          '<div class="tm">'+ICON_CLOCK+' '+formatDuration(d.totalTimeSpent)+' on site</div>'+
          '<div class="st" style="color:'+statusColor+';">'+esc(d.status)+'</div>'+
          '<div class="ag-req-actions"></div>';
        var actions = row.querySelector('.ag-req-actions');
        var mkBtn = function(label, status, bg){
          var b = document.createElement('button');
          b.textContent = label;
          b.style.background = bg;
          b.onclick = function(){ db.collection('accessRequests').doc(doc.id).update({status:status}); };
          return b;
        };
        if(d.status !== 'approved') actions.appendChild(mkBtn('Approve','approved','#3c6e52'));
        if(d.status !== 'denied') actions.appendChild(mkBtn('Deny','denied','#a33'));
        var rm = document.createElement('button');
        rm.textContent = 'Remove';
        rm.style.background = '#4a4a4a';
        rm.onclick = function(){
          if(!confirm('Remove '+(d.email||doc.id)+' from the list? They will need to request access again to come back.')) return;
          db.collection('accessRequests').doc(doc.id).delete();
        };
        actions.appendChild(rm);
        list.appendChild(row);
      });
    }, function(e){ list.textContent = 'Could not load requests: '+(e&&e.message); });
  }


  // ---------- visible sync status (so failures show on screen, not just in devtools) ----------
  function setSyncStatus(ok, label, msg){
    var el = document.getElementById('ag-sync-status');
    if(!el) return;
    el.style.color = ok ? '#6f9e83' : '#e08a8a';
    el.textContent = (ok ? '✓ ' : '⚠ ') + label + (msg ? ' — ' + msg : '');
  }

  // ---------- time-on-site tracking (guests only, shown to owner in admin list) ----------
  function setupTimeTracking(db, uid){
    var reqRef = db.collection('accessRequests').doc(uid);
    var pending = 0, lastTick = Date.now(), visible = !document.hidden;

    function tick(){
      var now = Date.now();
      if(visible) pending += (now - lastTick)/1000;
      lastTick = now;
    }

    function flush(){
      tick();
      if(pending < 1) return;
      var secs = Math.round(pending);
      pending -= secs;
      reqRef.set({
        totalTimeSpent: firebase.firestore.FieldValue.increment(secs),
        lastActiveAt: firebase.firestore.FieldValue.serverTimestamp()
      }, {merge:true}).then(function(){
        setSyncStatus(true, 'সময় ট্র্যাকিং কাজ করছে');
      }).catch(function(e){
        // Don't lose the time we failed to save — put it back so the next flush retries it.
        pending += secs;
        console.warn('[time-tracking] write failed, will retry:', e && e.message);
        setSyncStatus(false, 'সময় ট্র্যাকিং ব্যর্থ', e && e.message);
      });
    }

    document.addEventListener('visibilitychange', function(){
      tick();
      visible = !document.hidden;
      if(document.hidden) flush();
    });
    setInterval(tick, 3000);
    setInterval(flush, 10000);
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
  }

  // Shared store owns hydration, account isolation and sync for all tools.
  function watchSharedSync(){
    if(!window.StudyStore) return;
    function update(){
      var state = StudyStore.status();
      var el = document.getElementById('ag-sync-status');
      if(el){ el.textContent = state.label; el.title = state.error; }
    }
    StudyStore.onChange(update);
    update();
  }

  // ---------- main ----------
  document.addEventListener('DOMContentLoaded', function(){
    var page = window.AG_PAGE || {id:'page'};
    var overlay = buildOverlay();
    showLoading(overlay);

    if(typeof firebase === 'undefined' || typeof FIREBASE_CONFIG === 'undefined'){
      card(overlay, '<h2>Setup incomplete</h2><p>firebase-config.js has not been filled in yet.</p>');
      return;
    }

    if(!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    var auth = firebase.auth();
    var db = firebase.firestore();
    var provider = new firebase.auth.GoogleAuthProvider();

    var grantedUid = null;
    async function grant(user, role, confirmed){
      if(grantedUid === user.uid) return;
      if(grantedUid){ location.reload(); return; }
      grantedUid = user.uid;
      showLoading(overlay, 'আপনার অগ্রগতি লোড হচ্ছে…');
      try{
        await StudyStore.connect(db, user.uid, page, confirmed);
        await StudyStore.activate();
        if(window.Vault) await Vault.open(db, user.uid, role, confirmed);   // the key to the members' files
        buildSidebar(user, role, auth, db, page, confirmed);
        watchSharedSync();
        if(role === 'guest') setupTimeTracking(db, user.uid);
        openDoors(overlay);
        if(typeof window.AG_ON_GRANT === 'function') window.AG_ON_GRANT(db, user.uid, role);
        window.dispatchEvent(new CustomEvent('study-ready', {detail:{uid:user.uid}}));
      }catch(e){
        card(overlay, '<h2>Progress could not load</h2><p id="ag-load-error"></p><button class="ag-primary" id="ag-retry">Retry</button>');
        document.getElementById('ag-load-error').textContent = e.message;
        document.getElementById('ag-retry').onclick = function(){ location.reload(); };
      }
    }

    // The owner's own device: Google still checks the sign-in on every visit, but the dashboard and the
    // library open from this device while it does. If the check fails, the door closes again.
    // Guests always wait for it, because their approval can be withdrawn.
    var known = page.fast ? localStorage.getItem('ag_owner') : null, letIn = null;
    if(known) grant({uid:known, email:OWNER_EMAIL, emailVerified:true}, 'owner', new Promise(function(done){ letIn = done; }));

    auth.onAuthStateChanged(function(user){
      if(known){
        if(isOwner(user) && user.uid === known){ letIn(); return; }
        localStorage.removeItem('ag_owner'); location.reload(); return;
      }

      if(!user){
        if(window.Vault) Vault.forget();
        if(!visit(overlay, auth, provider, false)) showLogin(overlay, auth, provider);
        return;
      }
      if(window.Visitor && Visitor.on){ Visitor.leave(); return; }

      enter(user);
    });

    function enter(user){
      if(!proved(user)){ showVerify(overlay, auth, user, enter); return; }
      if(isOwner(user)){
        localStorage.setItem('ag_owner', user.uid);
        grant(user, 'owner');
        return;
      }

      function pending(){
        function read(){ visit(overlay, auth, provider, true); }
        if(window.Visitor && Visitor.wantsIn()) read(); else showPending(overlay, auth, read);
      }
      var reqRef = db.collection('accessRequests').doc(user.uid);
      reqRef.get().then(function(snap){
        if(!snap.exists){
          if(window.Vault) Vault.forget();
          showDetails(overlay, auth, user, reqRef, pending);
          return;
        }
        var status = snap.data().status;
        if(status === 'approved') grant(user, 'guest');
        else { if(window.Vault) Vault.forget(); if(status === 'denied') showDenied(overlay, auth); else pending(); }
      }).catch(function(e){
        render(overlay, '<h2>সমস্যা হয়েছে</h2><p>অ্যাক্সেস চেক করা যায়নি: '+esc(e&&e.message)+'</p>'+
          '<button class="ag-ghost" id="ag-signout">সাইন আউট</button>');
        document.getElementById('ag-signout').onclick = function(){ auth.signOut(); };
      });
    }
  });
})();
