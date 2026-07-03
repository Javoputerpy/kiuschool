// /* ===== KIS Admin Panel + Public Enhancements (v2) =====
//  * Password: karakulinternationalschool2026web
//  * Draft → Publish workflow. Public site reads PUBLISHED snapshot only.
//  * Tabs: Yangiliklar | O'qituvchilar | Dars jadvali | Sertifikatlar | Sharhlar | Ma'lumotlar
//  */
// (function(){
//   'use strict';

//   var PASSWORD = 'karakulinternationalschool2026web';
//   var LS_AUTH  = 'kis_admin_session_v1';

//   // Keys: each entity has DRAFT and PUB
//   var K = {
//     news:      { draft:'kis_news_draft_v2',    pub:'kis_news_v1' },
//     teachers:  { draft:'kis_teachers_draft_v2',pub:'kis_teachers_v1' },
//     teachersList:{ draft:'kis_teachers_list_draft_v1', pub:'kis_teachers_list_v1' },
//     timetable: { draft:'kis_timetable_draft_v2',pub:'kis_timetable_v1' },
//     certs:     { draft:'kis_certs_draft_v1',   pub:'kis_certs_v1' },
//     reviews:   { draft:'kis_reviews_draft_v1', pub:'kis_reviews_v1' } // local hide list
//   };
//   var LS_LAST_PUBLISH = 'kis_last_publish_v1';
//   var LS_CERT_AUTO    = 'kis_cert_autopublish_v1';

//   /* ---------- helpers ---------- */
//   function $(s, r){ return (r||document).querySelector(s); }
//   function $all(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
//   function el(tag, attrs, html){
//     var e = document.createElement(tag);
//     if(attrs) for(var k in attrs){
//       if(k === 'class') e.className = attrs[k];
//       else if(k === 'style') e.style.cssText = attrs[k];
//       else if(k.indexOf('on') === 0 && typeof attrs[k] === 'function') e.addEventListener(k.slice(2), attrs[k]);
//       else e.setAttribute(k, attrs[k]);
//     }
//     if(html != null) e.innerHTML = html;
//     return e;
//   }
//   function readRaw(key, fb){ try{ var v=localStorage.getItem(key); return v?JSON.parse(v):fb; }catch(e){ return fb; } }
//   function writeRaw(key, v){ try{ localStorage.setItem(key, JSON.stringify(v)); return true; }catch(e){ toast('Saqlash xatosi: '+e.message,'err'); return false; } }
//   function readDraft(entity, fb){
//     var v = readRaw(K[entity].draft, undefined);
//     if(v !== undefined) return v;
//     return readRaw(K[entity].pub, fb);
//   }
//   function readPub(entity, fb){ return readRaw(K[entity].pub, fb); }
//   function writeDraft(entity, v){ return writeRaw(K[entity].draft, v); }
//   function hasUnpublished(){
//     return Object.keys(K).some(function(e){
//       var d = localStorage.getItem(K[e].draft);
//       if(d == null) return false;
//       var p = localStorage.getItem(K[e].pub) || '';
//       return d !== p;
//     });
//   }
//   function publishAll(){
//     Object.keys(K).forEach(function(e){
//       var d = localStorage.getItem(K[e].draft);
//       if(d != null) localStorage.setItem(K[e].pub, d);
//     });
//     writeRaw(LS_LAST_PUBLISH, Date.now());
//     applyAllPublic();
//   }
//   function esc(s){ return (s==null?'':String(s)).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
//   function isAuthed(){ try{ return sessionStorage.getItem(LS_AUTH) === '1'; }catch(e){ return false; } }
//   function setAuthed(v){ try{ v ? sessionStorage.setItem(LS_AUTH,'1') : sessionStorage.removeItem(LS_AUTH); }catch(e){} }
//   function hashStr(s){ var h=0; s=String(s||''); for(var i=0;i<s.length;i++){h=(h<<5)-h+s.charCodeAt(i); h|=0;} return 'h'+(h>>>0).toString(36); }
//   function uid(){ return 'c'+Math.random().toString(36).slice(2,9)+Date.now().toString(36); }

//   /* ---------- toast ---------- */
//   var _toastEl=null,_toastTimer=null;
//   function toast(msg,kind){
//     if(!_toastEl){ _toastEl = el('div',{class:'kis-toast'}); document.body.appendChild(_toastEl); }
//     _toastEl.className = 'kis-toast '+(kind||'');
//     _toastEl.textContent = msg;
//     requestAnimationFrame(function(){ _toastEl.classList.add('show'); });
//     clearTimeout(_toastTimer);
//     _toastTimer = setTimeout(function(){ _toastEl.classList.remove('show'); }, 2400);
//   }

//   /* ---------- file → dataURL ---------- */
//   function fileToDataURL(file,maxSide,cb){
//     var reader = new FileReader();
//     reader.onload = function(ev){
//       if(!maxSide){ cb(ev.target.result); return; }
//       var img = new Image();
//       img.onload = function(){
//         var w=img.width,h=img.height,scale=Math.min(1,maxSide/Math.max(w,h));
//         var cw=Math.round(w*scale),ch=Math.round(h*scale);
//         var c=document.createElement('canvas'); c.width=cw; c.height=ch;
//         c.getContext('2d').drawImage(img,0,0,cw,ch);
//         try{ cb(c.toDataURL('image/jpeg',.88)); }catch(e){ cb(ev.target.result); }
//       };
//       img.onerror=function(){ cb(ev.target.result); };
//       img.src = ev.target.result;
//     };
//     reader.onerror=function(){ toast('Faylni o\u02BBqib bo\u02BBlmadi','err'); };
//     reader.readAsDataURL(file);
//   }

//   /* ===========================================================
//    *  PUBLIC: apply PUBLISHED content to current page
//    * =========================================================== */
//   function applyNewsOverrides(){
//     var section = $('.news-section'); if(!section) return;
//     var state = readPub('news', {removed:[], edits:{}, added:[]});
//     state.removed = state.removed||[]; state.edits = state.edits||{}; state.added = state.added||[];

//     // Restore previously hidden ones
//     $all('.news-item-small, .news-right-column > div', section).forEach(function(node){
//       var titleEl = node.querySelector('.news-title');
//       var hash = hashStr((titleEl && titleEl.textContent) || node.textContent.trim().slice(0,80));
//       node.setAttribute('data-kis-hash', hash);
//       node.style.display = state.removed.indexOf(hash) !== -1 ? 'none' : '';
//       var e = state.edits[hash];
//       if(e){
//         if(e.title && titleEl) titleEl.textContent = e.title;
//         var descEl = node.querySelector('.news-description');
//         if(e.desc != null && descEl) descEl.textContent = e.desc;
//         var dateEl = node.querySelector('.news-date');
//         if(e.date && dateEl) dateEl.textContent = e.date;
//         var imgEl = node.querySelector('img');
//         if(e.img && imgEl) imgEl.src = e.img;
//       }
//     });

//     var leftCol = section.querySelector('.news-left-column');
//     if(leftCol){
//       $all('[data-kis-added]',leftCol).forEach(function(n){ n.remove(); });
//       state.added.forEach(function(a, idx){
//         var node = el('div', {class:'news-item-small', 'data-kis-added': String(idx)},
//           '<a href="javascript:void(0)" style="display:flex;gap:14px;text-decoration:none;color:inherit;align-items:flex-start">'+
//           (a.img ? '<img src="'+esc(a.img)+'" alt="" style="width:90px;height:90px;object-fit:cover;border-radius:10px;flex-shrink:0">' : '')+
//           '<div><span class="news-date">'+esc(a.date||'')+'</span>'+
//           '<h3 class="news-title">'+esc(a.title||'')+'</h3>'+
//           '<p class="news-description">'+esc(a.desc||'')+'</p></div></a>'
//         );
//         leftCol.appendChild(node);
//       });
//     }
//   }

//   function setupTeachers(){
//     var cards = $all('.teacher-card'); if(!cards.length) return;
//     cards.forEach(function(card){
//       if(card.__kisBound) return; card.__kisBound = true;
//       var nameEl = card.querySelector('.teacher-name');
//       var imgEl  = card.querySelector('img');
//       var name = (nameEl && nameEl.textContent.trim()) || 'Ustoz';
//       card.setAttribute('role','button'); card.setAttribute('tabindex','0'); card.setAttribute('aria-label', name);
//       function open(){
//         var tid = card.getAttribute('data-kis-tid') || '';
//         openTeacherModal(name, imgEl ? imgEl.src : '', tid);
//       }
//       card.addEventListener('click', open);
//       card.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); open(); } });
//     });
//   }
//   var _tmOverlay=null;
//   function openTeacherModal(name,imgSrc,tid){
//     var data = (readPub('teachers',{})||{})[name] || {};
//     if(tid){
//       var list = readPub('teachersList', []);
//       for(var i=0;i<list.length;i++){
//         if(list[i].id === tid){
//           data = { experience: list[i].experience||data.experience||'', about: list[i].about||data.about||'', role: list[i].role||'' };
//           break;
//         }
//       }
//     }
//     if(!_tmOverlay){
//       _tmOverlay = el('div',{class:'kis-tm-overlay','aria-hidden':'true'},
//         '<div class="kis-tm-modal" role="dialog" aria-modal="true">'+
//           '<div class="kis-tm-cover"><img alt=""><button class="kis-tm-x" type="button" aria-label="Yopish">\u2715</button></div>'+
//           '<div class="kis-tm-body"><h3 class="kis-tm-name"></h3><div class="kis-tm-role"></div><div class="kis-tm-exp"></div><div class="kis-tm-about"></div></div>'+
//         '</div>');
//       document.body.appendChild(_tmOverlay);
//       _tmOverlay.addEventListener('click', function(ev){ if(ev.target===_tmOverlay||ev.target.classList.contains('kis-tm-x')) closeTeacherModal(); });
//       document.addEventListener('keydown', function(ev){ if(ev.key==='Escape') closeTeacherModal(); });
//     }
//     _tmOverlay.querySelector('.kis-tm-cover img').src = imgSrc||'';
//     _tmOverlay.querySelector('.kis-tm-name').textContent = name;
//     var roleEl = _tmOverlay.querySelector('.kis-tm-role');
//     if(roleEl){ roleEl.textContent = data.role||''; roleEl.style.display = data.role?'':'none'; }
//     var expEl = _tmOverlay.querySelector('.kis-tm-exp');
//     expEl.textContent = data.experience ? ('Tajriba: '+data.experience) : '';
//     expEl.style.display = data.experience ? '' : 'none';
//     var aboutEl = _tmOverlay.querySelector('.kis-tm-about');
//     if(data.about){ aboutEl.className='kis-tm-about'; aboutEl.textContent = data.about; }
//     else { aboutEl.className='kis-tm-about kis-tm-empty'; aboutEl.textContent = 'Ustoz haqida qo\u02BBshimcha ma\u02BClumotlar tez orada qo\u02BBshiladi.'; }
//     _tmOverlay.classList.add('open'); document.body.style.overflow='hidden';
//   }
//   function closeTeacherModal(){ if(_tmOverlay){ _tmOverlay.classList.remove('open'); document.body.style.overflow=''; } }

//   /* Rebuild .teachers-grid from published list if any */
//   function applyTeachersList(){
//     var grid = $('.teachers-grid'); if(!grid) return;
//     var list = readPub('teachersList', []);
//     if(!list || !list.length) return;
//     grid.innerHTML = '';
//     list.forEach(function(t){
//       var card = el('div',{class:'teacher-card','data-kis-tid':t.id||''},
//         '<div class="teacher-image"><img src="'+esc(t.img||'')+'" alt="'+esc(t.name||'')+'"></div>'+
//         '<div class="teacher-content"><span class="teacher-name">'+esc(t.name||'')+'</span>'+
//         (t.role?'<span class="teacher-role">'+esc(t.role)+'</span>':'')+'</div>');
//       grid.appendChild(card);
//     });
//   }

//   function setupTimetable(){
//     var anchor = $('.teachers-section'); if(!anchor) return;
//     if(!$('.kis-tt-section')){
//       var sec = el('section',{class:'kis-tt-section',id:'timetable'},
//         '<div class="kis-tt-wrap"><span class="kis-tt-label">Dars jadvali</span>'+
//         '<h2>Hafta davomidagi dars jadvali</h2>'+
//         '<p class="kis-tt-sub">Eng so\u02BBnggi rasmiy jadval quyida.</p>'+
//         '<div class="kis-tt-holder"></div></div>');
//       anchor.parentNode.insertBefore(sec, anchor.nextSibling);
//     }
//     renderTimetable();
//   }
//   function renderTimetable(){
//     var holder = $('.kis-tt-section .kis-tt-holder'); if(!holder) return;
//     var data = readPub('timetable', null);
//     holder.innerHTML = '';
//     if(data && data.image) holder.appendChild(el('img',{class:'kis-tt-image',src:data.image,alt:'Dars jadvali'}));
//     else holder.appendChild(el('div',{class:'kis-tt-placeholder'},'Jadval hali yuklanmagan. Admin panel orqali rasm yuklang.'));
//   }

//   /* Certificates: apply published list to blog page if present, run monthly autopublish */
//   function maybeAutoPublishCerts(){
//     var list = readPub('certs', []);
//     if(!list || !list.length) return list;
//     var auto = readRaw(LS_CERT_AUTO, {enabled:false, lastRotateMs:0, intervalDays:30});
//     if(!auto.enabled) return list;
//     var now = Date.now();
//     var interval = (auto.intervalDays||30) * 86400000;
//     if(now - (auto.lastRotateMs||0) >= interval){
//       // Rotate: move first to end
//       list = list.slice();
//       var first = list.shift(); if(first) list.push(first);
//       writeRaw(K.certs.pub, list);
//       writeRaw(LS_CERT_AUTO, Object.assign(auto, {lastRotateMs: now}));
//     }
//     return list;
//   }
//   function applyCerts(){
//     if(typeof window.__kisRebuildCerts !== 'function') return;
//     var list = maybeAutoPublishCerts();
//     if(list && list.length){ window.__kisRebuildCerts(list); }
//   }

//   function applyAllPublic(){
//     applyNewsOverrides();
//     applyTeachersList();
//     setupTeachers();
//     renderTimetable();
//     applyCerts();
//   }

//   /* Reveal-on-scroll */
//   function setupReveal(){
//     if(!('IntersectionObserver' in window)) return;
//     var targets = $all('.f-card, .news-item-small, .news-right-column > div, .teacher-card, .subject-card, .kis-tt-section, .course-card, .cert-slide');
//     targets.forEach(function(t){ t.classList.add('kis-reveal'); });
//     var io = new IntersectionObserver(function(entries){
//       entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('kis-in'); io.unobserve(en.target); } });
//     }, {threshold:.08, rootMargin:'0px 0px -40px 0px'});
//     targets.forEach(function(t){ io.observe(t); });
//   }
//   function fixLinks(){
//     $all('a[href]').forEach(function(a){
//       var h = a.getAttribute('href')||'';
//       if(/^\+?\d[\d\s\-()]{6,}$/.test(h.trim())) a.setAttribute('href','tel:'+h.replace(/\s+/g,''));
//       if(/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(h.trim())) a.setAttribute('href','mailto:'+h.trim());
//     });
//   }

//   /* ===========================================================
//    *  ADMIN UI
//    * =========================================================== */
//   var overlay=null, currentTab='news';

//   function buildOverlay(){
//     overlay = el('div',{class:'kis-admin-overlay','aria-hidden':'true'});
//     overlay.appendChild(el('div',{class:'kis-admin-modal'}));
//     document.body.appendChild(overlay);
//     overlay.addEventListener('click', function(ev){ if(ev.target===overlay) closeAdmin(); });
//     document.addEventListener('keydown', function(ev){ if(ev.key==='Escape' && overlay && overlay.classList.contains('open')) closeAdmin(); });
//   }
//   function openAdmin(){ if(!overlay) buildOverlay(); renderAdmin(); overlay.classList.add('open'); document.body.style.overflow='hidden'; }
//   function closeAdmin(){ if(overlay){ overlay.classList.remove('open'); document.body.style.overflow=''; } }

//   function renderAdmin(){
//     var modal = overlay.querySelector('.kis-admin-modal');
//     if(!isAuthed()){
//       modal.innerHTML =
//         '<div class="kis-admin-head"><h3>Admin panel</h3><button class="kis-admin-close" type="button" aria-label="Yopish">\u2715</button></div>'+
//         '<div class="kis-admin-body"><div class="kis-login">'+
//           '<h2>Kirish</h2><p>Karakul International School \u2014 boshqaruv paneli</p>'+
//           '<div class="kis-pw-wrap"><input id="kisPw" class="kis-input" type="password" placeholder="Parolni kiriting" autocomplete="current-password" />'+
//           '<button type="button" class="kis-eye" id="kisEye" aria-label="Ko\u02BBrsatish">'+
//           '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div>'+
//           '<div class="kis-error" id="kisErr"></div><div style="height:14px"></div>'+
//           '<button type="button" class="kis-btn full" id="kisLogin">Kirish</button>'+
//         '</div></div>';
//       modal.querySelector('.kis-admin-close').onclick = closeAdmin;
//       var pw=modal.querySelector('#kisPw'), eye=modal.querySelector('#kisEye'), err=modal.querySelector('#kisErr');
//       eye.onclick = function(){ pw.type = pw.type==='password' ? 'text' : 'password'; pw.focus(); };
//       function doLogin(){
//         if(pw.value === PASSWORD){ setAuthed(true); err.textContent=''; renderAdmin(); toast('Xush kelibsiz!','ok'); }
//         else{ err.textContent='Parol noto\u02BBg\u02BBri'; pw.value=''; pw.focus(); }
//       }
//       modal.querySelector('#kisLogin').onclick = doLogin;
//       pw.addEventListener('keydown', function(e){ if(e.key==='Enter') doLogin(); });
//       setTimeout(function(){ pw.focus(); }, 60);
//       return;
//     }

//     var dirty = hasUnpublished();
//     var lastPub = readRaw(LS_LAST_PUBLISH, 0);
//     modal.innerHTML =
//       '<div class="kis-admin-head">'+
//         '<h3>Admin panel <span class="kis-pub-status '+(dirty?'dirty':'clean')+'">'+(dirty?'\u25CF Nashr etilmagan o\u02BBzgarishlar':'\u2713 Hammasi nashr etilgan')+'</span></h3>'+
//         '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+
//           '<button class="kis-btn '+(dirty?'':'ghost')+' kis-publish-btn" type="button" id="kisPublish" '+(dirty?'':'disabled')+'>\u2191 PUBLISH</button>'+
//           '<button class="kis-btn ghost" type="button" id="kisLogout" style="padding:8px 12px;font-size:12px">Chiqish</button>'+
//           '<button class="kis-admin-close" type="button" aria-label="Yopish">\u2715</button>'+
//         '</div>'+
//       '</div>'+
//       '<div class="kis-tabs" role="tablist">'+
//         '<button class="kis-tab" data-tab="news">Yangiliklar</button>'+
//         '<button class="kis-tab" data-tab="teachers">O\u02BBqituvchilar</button>'+
//         '<button class="kis-tab" data-tab="timetable">Dars jadvali</button>'+
//         '<button class="kis-tab" data-tab="certs">Sertifikatlar</button>'+
//         '<button class="kis-tab" data-tab="reviews">Sharhlar</button>'+
//         '<button class="kis-tab" data-tab="data">Ma\u02BClumotlar</button>'+
//       '</div>'+
//       '<div class="kis-admin-body">'+
//         '<div class="kis-section" data-section="news"></div>'+
//         '<div class="kis-section" data-section="teachers"></div>'+
//         '<div class="kis-section" data-section="timetable"></div>'+
//         '<div class="kis-section" data-section="certs"></div>'+
//         '<div class="kis-section" data-section="reviews"></div>'+
//         '<div class="kis-section" data-section="data"></div>'+
//       '</div>';

//     modal.querySelector('.kis-admin-close').onclick = closeAdmin;
//     modal.querySelector('#kisLogout').onclick = function(){ setAuthed(false); renderAdmin(); toast('Sessiya tugatildi','ok'); };
//     modal.querySelector('#kisPublish').onclick = function(){
//       if(!hasUnpublished()) return;
//       if(!confirm('Barcha o\u02BBzgarishlar saytda hammaga ko\u02BBrinadi. Davom etamizmi?')) return;
//       publishAll(); toast('Nashr etildi \u2713','ok'); renderAdmin();
//     };
//     $all('.kis-tab',modal).forEach(function(t){ t.onclick = function(){ currentTab = t.getAttribute('data-tab'); activateTab(); }; });
//     activateTab();
//   }
//   function activateTab(){
//     $all('.kis-tab').forEach(function(t){ t.classList.toggle('active', t.getAttribute('data-tab')===currentTab); });
//     $all('.kis-section').forEach(function(s){ s.classList.toggle('active', s.getAttribute('data-section')===currentTab); });
//     var fn = {news:renderNewsAdmin, teachers:renderTeachersAdmin, timetable:renderTimetableAdmin, certs:renderCertsAdmin, reviews:renderReviewsAdmin, data:renderDataAdmin}[currentTab];
//     if(fn) fn();
//   }

//   function refreshHeader(){
//     if(!overlay) return;
//     var head = overlay.querySelector('.kis-admin-head'); if(!head) return;
//     var dirty = hasUnpublished();
//     var status = head.querySelector('.kis-pub-status');
//     if(status){ status.className = 'kis-pub-status '+(dirty?'dirty':'clean'); status.textContent = dirty?'\u25CF Nashr etilmagan o\u02BBzgarishlar':'\u2713 Hammasi nashr etilgan'; }
//     var btn = head.querySelector('#kisPublish'); if(btn){ btn.disabled = !dirty; btn.classList.toggle('ghost', !dirty); }
//   }

//   /* --- News admin --- */
//   function renderNewsAdmin(){
//     var sec = $('.kis-section[data-section="news"]'); if(!sec) return;
//     var state = readDraft('news', {removed:[], edits:{}, added:[]});
//     state.removed=state.removed||[]; state.edits=state.edits||{}; state.added=state.added||[];

//     sec.innerHTML =
//       '<div class="kis-toolbar"><h4>Yangiliklar</h4><button class="kis-btn" id="kisNewsAdd">+ Yangi qo\u02BBshish</button></div>'+
//       '<div class="kis-empty" style="text-align:left;padding:6px 4px 14px">Sahifadagi mavjud yangiliklarni shu yerda tahrirlash mumkin.</div>'+
//       '<div class="kis-list" id="kisNewsList"></div>'+
//       '<div style="height:18px"></div>'+
//       '<div class="kis-toolbar"><h4>Qo\u02BBshilgan yangiliklar</h4></div>'+
//       '<div class="kis-list" id="kisAddedList"></div>';

//     var built = $all('.news-section [data-kis-hash]');
//     var list = sec.querySelector('#kisNewsList');
//     if(!built.length){ list.innerHTML = '<div class="kis-empty">Bu sahifada yangilik bloki topilmadi.</div>'; }
//     else built.forEach(function(n){
//       var hash = n.getAttribute('data-kis-hash');
//       var titleEl=n.querySelector('.news-title'), descEl=n.querySelector('.news-description'),
//           dateEl=n.querySelector('.news-date'), imgEl=n.querySelector('img');
//       var e = state.edits[hash]||{};
//       var title=e.title||(titleEl?titleEl.textContent:''), desc=e.desc!=null?e.desc:(descEl?descEl.textContent:''),
//           date=e.date||(dateEl?dateEl.textContent:''), img=e.img||(imgEl?imgEl.getAttribute('src'):'');
//       var removed = state.removed.indexOf(hash)!==-1;
//       var item = el('div',{class:'kis-item'});
//       item.innerHTML =
//         (img?'<img class="kis-thumb" src="'+esc(img)+'" alt="">':'<div class="kis-thumb" style="background:#1a2440"></div>')+
//         '<div class="kis-meta"><b>'+esc(title)+'</b><small>'+esc(date)+(removed?' \u2022 yashirilgan':'')+'</small></div>'+
//         '<div class="kis-item-actions">'+
//           '<button class="kis-btn" data-act="edit">Tahrir</button>'+
//           '<button class="kis-btn '+(removed?'':'ghost')+'" data-act="toggle">'+(removed?'Ko\u02BBrsatish':'Yashirish')+'</button>'+
//         '</div>';
//       item.querySelector('[data-act="edit"]').onclick = function(){ editNewsForm(item, hash, {title:title,desc:desc,date:date,img:img}); };
//       item.querySelector('[data-act="toggle"]').onclick = function(){
//         var st = readDraft('news',{removed:[],edits:{},added:[]}); st.removed=st.removed||[];
//         var i = st.removed.indexOf(hash); if(i===-1) st.removed.push(hash); else st.removed.splice(i,1);
//         writeDraft('news', st); renderNewsAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//       };
//       list.appendChild(item);
//     });

//     var addedList = sec.querySelector('#kisAddedList');
//     if(!state.added.length){ addedList.innerHTML = '<div class="kis-empty">Hozircha qo\u02BBshilgan yangilik yo\u02BBq.</div>'; }
//     else state.added.forEach(function(a, idx){
//       var item = el('div',{class:'kis-item'});
//       item.innerHTML =
//         (a.img?'<img class="kis-thumb" src="'+esc(a.img)+'" alt="">':'<div class="kis-thumb" style="background:#1a2440"></div>')+
//         '<div class="kis-meta"><b>'+esc(a.title||'')+'</b><small>'+esc(a.date||'')+'</small></div>'+
//         '<div class="kis-item-actions">'+
//           '<button class="kis-btn" data-act="edit">Tahrir</button>'+
//           '<button class="kis-btn danger" data-act="del">O\u02BBchirish</button>'+
//         '</div>';
//       item.querySelector('[data-act="edit"]').onclick = function(){ editAddedForm(idx, a); };
//       item.querySelector('[data-act="del"]').onclick = function(){
//         if(!confirm('O\u02BBchirilsinmi?')) return;
//         var st = readDraft('news',{removed:[],edits:{},added:[]}); st.added.splice(idx,1);
//         writeDraft('news', st); renderNewsAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//       };
//       addedList.appendChild(item);
//     });

//     sec.querySelector('#kisNewsAdd').onclick = function(){ editAddedForm(-1, {title:'',desc:'',date:'',img:''}); };
//   }
//   function newsFormHTML(d){
//     return '<div class="kis-row"><div class="kis-field"><label>Sarlavha</label><input class="kis-input" data-f="title" value="'+esc(d.title||'')+'"></div>'+
//            '<div class="kis-field"><label>Sana</label><input class="kis-input" data-f="date" value="'+esc(d.date||'')+'" placeholder="6 Fevral, 2026"></div></div>'+
//            '<div class="kis-field" style="margin-top:10px"><label>Tavsif</label><textarea class="kis-input" data-f="desc">'+esc(d.desc||'')+'</textarea></div>'+
//            '<div class="kis-field" style="margin-top:10px"><label>Rasm</label><input type="file" accept="image/*" data-f="imgfile" class="kis-input" style="padding:10px">'+
//            (d.img?'<img src="'+esc(d.img)+'" style="margin-top:8px;max-height:120px;border-radius:8px">':'')+'</div>'+
//            '<div style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end">'+
//              '<button class="kis-btn ghost" data-act="cancel" type="button">Bekor</button>'+
//              '<button class="kis-btn" data-act="save" type="button">Saqlash (qoralama)</button>'+
//            '</div>';
//   }
//   function editNewsForm(item, hash, current){
//     var prev = item.innerHTML; item.innerHTML = newsFormHTML(current);
//     var newImg = current.img;
//     item.querySelector('[data-f="imgfile"]').onchange = function(ev){
//       var f = ev.target.files&&ev.target.files[0]; if(!f) return;
//       fileToDataURL(f, 1200, function(durl){ newImg=durl; toast('Rasm tayyor','ok'); });
//     };
//     item.querySelector('[data-act="cancel"]').onclick = function(){ item.innerHTML = prev; renderNewsAdmin(); };
//     item.querySelector('[data-act="save"]').onclick = function(){
//       var st = readDraft('news',{removed:[],edits:{},added:[]}); st.edits=st.edits||{};
//       st.edits[hash] = {
//         title: item.querySelector('[data-f="title"]').value.trim(),
//         desc:  item.querySelector('[data-f="desc"]').value.trim(),
//         date:  item.querySelector('[data-f="date"]').value.trim(),
//         img:   newImg
//       };
//       if(!writeDraft('news', st)) return;
//       renderNewsAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//     };
//   }
//   function editAddedForm(idx, current){
//     var sec = $('.kis-section[data-section="news"]');
//     var formWrap = el('div',{class:'kis-item',style:'flex-direction:column;align-items:stretch'});
//     formWrap.innerHTML = '<b style="margin-bottom:8px">'+(idx<0?'Yangi yangilik':'Tahrirlash')+'</b>'+newsFormHTML(current);
//     sec.appendChild(formWrap); formWrap.scrollIntoView({behavior:'smooth',block:'center'});
//     var newImg = current.img;
//     formWrap.querySelector('[data-f="imgfile"]').onchange = function(ev){
//       var f = ev.target.files&&ev.target.files[0]; if(!f) return;
//       fileToDataURL(f, 1200, function(durl){ newImg=durl; toast('Rasm tayyor','ok'); });
//     };
//     formWrap.querySelector('[data-act="cancel"]').onclick = function(){ renderNewsAdmin(); };
//     formWrap.querySelector('[data-act="save"]').onclick = function(){
//       var st = readDraft('news',{removed:[],edits:{},added:[]}); st.added=st.added||[];
//       var rec = {
//         title: formWrap.querySelector('[data-f="title"]').value.trim(),
//         desc:  formWrap.querySelector('[data-f="desc"]').value.trim(),
//         date:  formWrap.querySelector('[data-f="date"]').value.trim(),
//         img: newImg
//       };
//       if(!rec.title){ toast('Sarlavha bo\u02BBsh','err'); return; }
//       if(idx<0) st.added.push(rec); else st.added[idx] = rec;
//       if(!writeDraft('news', st)) return;
//       renderNewsAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//     };
//   }

//   /* --- Teachers admin --- */
//   function renderTeachersAdmin(){
//     var sec = $('.kis-section[data-section="teachers"]'); if(!sec) return;
//     var list = readDraft('teachersList', []);
//     // Seed list from DOM static cards if empty
//     if(!list || !list.length){
//       var seed = [];
//       $all('.teacher-card').forEach(function(card){
//         var n = (card.querySelector('.teacher-name')||{textContent:''}).textContent.trim();
//         var i = (card.querySelector('img')||{}).src||'';
//         var r = (card.querySelector('.teacher-role')||{textContent:''}).textContent.trim();
//         if(n||i) seed.push({id:uid(), name:n, role:r, experience:'', about:'', img:i});
//       });
//       if(seed.length){ writeDraft('teachersList', seed); list = seed; }
//     }
//     sec.innerHTML =
//       '<div class="kis-toolbar"><h4>O\u02BBqituvchilar ('+list.length+')</h4>'+
//         '<button class="kis-btn" id="kisTAdd">+ Yangi o\u02BBqituvchi</button>'+
//       '</div>'+
//       '<div class="kis-empty" style="text-align:left;padding:6px 4px 14px">Rasm, ism va ma\u02BClumotlarni shu yerdan boshqaring. O\u02BBzgartirishlar PUBLISH bosilganda jonli saytda ko\u02BBrinadi.</div>'+
//       '<div class="kis-list" id="kisTList"></div>';
//     var listEl = sec.querySelector('#kisTList');
//     if(!list.length){ listEl.innerHTML = '<div class="kis-empty">Hozircha o\u02BBqituvchilar yo\u02BBq.</div>'; }
//     list.forEach(function(t, idx){
//       var item = el('div',{class:'kis-item'});
//       item.innerHTML =
//         (t.img?'<img class="kis-thumb" src="'+esc(t.img)+'" alt="">':'<div class="kis-thumb"></div>')+
//         '<div class="kis-meta"><b>'+esc(t.name||'-')+'</b><small>'+esc(t.role||'')+(t.experience?' \u2022 '+esc(t.experience):'')+'</small></div>'+
//         '<div class="kis-item-actions">'+
//           '<button class="kis-btn ghost" data-act="up">\u2191</button>'+
//           '<button class="kis-btn ghost" data-act="down">\u2193</button>'+
//           '<button class="kis-btn" data-act="edit">Tahrir</button>'+
//           '<button class="kis-btn danger" data-act="del">O\u02BBchirish</button>'+
//         '</div>';
//       item.querySelector('[data-act="up"]').onclick = function(){ if(idx===0)return; var st=readDraft('teachersList',[]); var t2=st[idx-1]; st[idx-1]=st[idx]; st[idx]=t2; writeDraft('teachersList',st); renderTeachersAdmin(); refreshHeader(); };
//       item.querySelector('[data-act="down"]').onclick = function(){ var st=readDraft('teachersList',[]); if(idx>=st.length-1)return; var t2=st[idx+1]; st[idx+1]=st[idx]; st[idx]=t2; writeDraft('teachersList',st); renderTeachersAdmin(); refreshHeader(); };
//       item.querySelector('[data-act="edit"]').onclick = function(){ teacherForm(t, idx); };
//       item.querySelector('[data-act="del"]').onclick = function(){
//         if(!confirm('O\u02BBqituvchi o\u02BBchirilsinmi?')) return;
//         var st = readDraft('teachersList',[]); st.splice(idx,1); writeDraft('teachersList', st); renderTeachersAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//       };
//       listEl.appendChild(item);
//     });
//     sec.querySelector('#kisTAdd').onclick = function(){ teacherForm({id:uid(),name:'',role:'',experience:'',about:'',img:''}, -1); };
//   }
//   function teacherForm(t, idx){
//     var sec = $('.kis-section[data-section="teachers"]'); if(!sec) return;
//     var isNew = idx<0;
//     sec.innerHTML =
//       '<div class="kis-toolbar"><h4>'+(isNew?'Yangi o\u02BBqituvchi':'O\u02BBqituvchini tahrirlash')+'</h4>'+
//         '<button class="kis-btn ghost" id="kisTBack">\u2190 Orqaga</button>'+
//       '</div>'+
//       '<div class="kis-row">'+
//         '<div class="kis-field"><label>Ism familiya</label><input class="kis-input" data-f="name" value="'+esc(t.name)+'"></div>'+
//         '<div class="kis-field"><label>Lavozim / Fan</label><input class="kis-input" data-f="role" value="'+esc(t.role||'')+'" placeholder="Masalan: English Teacher"></div>'+
//       '</div>'+
//       '<div class="kis-row" style="margin-top:10px">'+
//         '<div class="kis-field"><label>Tajriba</label><input class="kis-input" data-f="experience" value="'+esc(t.experience||'')+'" placeholder="Masalan: 8 yil"></div>'+
//         '<div class="kis-field"><label>Rasm yuklash</label><input type="file" accept="image/*" class="kis-input" id="kisTFile" style="padding:10px"></div>'+
//       '</div>'+
//       '<div class="kis-field" style="margin-top:10px"><label>Haqida</label><textarea class="kis-input" data-f="about" rows="5">'+esc(t.about||'')+'</textarea></div>'+
//       '<div style="margin-top:14px;text-align:center">'+
//         (t.img?'<img id="kisTPrev" src="'+esc(t.img)+'" style="width:160px;height:200px;object-fit:cover;border-radius:14px;border:1px solid var(--kis-admin-line)">':'<div id="kisTPrev" class="kis-empty">Rasm tanlanmagan</div>')+
//       '</div>'+
//       '<div style="margin-top:16px;display:flex;gap:10px;justify-content:flex-end">'+
//         '<button class="kis-btn ghost" id="kisTCancel">Bekor qilish</button>'+
//         '<button class="kis-btn" id="kisTSave">Saqlash</button>'+
//       '</div>';
//     var current = Object.assign({}, t);
//     sec.querySelector('#kisTFile').onchange = function(ev){
//       var f = ev.target.files&&ev.target.files[0]; if(!f) return;
//       fileToDataURL(f, 800, function(durl){
//         current.img = durl;
//         var prev = sec.querySelector('#kisTPrev');
//         var ni = el('img',{id:'kisTPrev',src:durl,style:'width:160px;height:200px;object-fit:cover;border-radius:14px;border:1px solid var(--kis-admin-line)'});
//         prev.parentNode.replaceChild(ni, prev);
//       });
//     };
//     function back(){ renderTeachersAdmin(); }
//     sec.querySelector('#kisTBack').onclick = back;
//     sec.querySelector('#kisTCancel').onclick = back;
//     sec.querySelector('#kisTSave').onclick = function(){
//       current.name = sec.querySelector('[data-f="name"]').value.trim();
//       current.role = sec.querySelector('[data-f="role"]').value.trim();
//       current.experience = sec.querySelector('[data-f="experience"]').value.trim();
//       current.about = sec.querySelector('[data-f="about"]').value.trim();
//       if(!current.name){ toast('Ism kiritilishi shart','err'); return; }
//       var st = readDraft('teachersList',[]);
//       if(isNew) st.push(current); else st[idx] = current;
//       if(!writeDraft('teachersList', st)) return;
//       refreshHeader(); toast('Qoralamaga saqlandi','ok'); back();
//     };
//   }







// // --- Timetable admin ---
// function renderTimetableAdmin(){
//   var sec = $('.kis-section[data-section="timetable"]'); if(!sec) return;
//   var data = readDraft('timetable', null);
  
//   // URL вашей картинки по умолчанию
//   var defaultImage = "https://example.com/your-timetable.jpg"; 
  
//   sec.innerHTML =
//     '<div class="kis-toolbar"><h4>Dars jadvali (rasm)</h4>'+(data&&data.image?'<button class="kis-btn danger" id="kisTtDel">O\u02BBchirish</button>':'')+'</div>'+
//     '<div class="kis-field"><label>Yangi rasm yuklash</label><input type="file" accept="image/*" id="kisTtFile" class="kis-input" style="padding:10px"></div>'+
//     // Если в черновике есть загруженная картинка — показываем её, если нет — вашу дефолтную картинку
//     '<div style="margin-top:14px">'+((data&&data.image) || defaultImage ? '<img src="'+(data&&data.image ? data.image : defaultImage)+'" class="kis-tt-preview" alt="Jadval">':'<div class="kis-empty">Hozircha jadval yo\u02BBq.</div>')+'</div>';
    
//   sec.querySelector('#kisTtFile').onchange = function(ev){
//     var f = ev.target.files&&ev.target.files[0]; if(!f) return;
//     fileToDataURL(f, 1600, function(durl){ if(!writeDraft('timetable',{image:durl})) return; renderTimetableAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok'); });
//   };
  
//   var del = sec.querySelector('#kisTtDel');
//   if(del) del.onclick = function(){
//     if(!confirm('Jadval rasmi o\u02BBchirilsinmi?')) return;
//     writeDraft('timetable', null); renderTimetableAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//   };
// }
//   // /* --- Certificates admin --- */
//   // function renderCertsAdmin(){
//   //   var sec = $('.kis-section[data-section="certs"]'); if(!sec) return;
//   //   var list = readDraft('certs', []);
//   //   var auto = readRaw(LS_CERT_AUTO, {enabled:false, lastRotateMs:0, intervalDays:30});

//   //   sec.innerHTML =
//   //     '<div class="kis-toolbar"><h4>Sertifikatlar ('+list.length+')</h4>'+
//   //       '<button class="kis-btn" id="kisCertAdd">+ Yangi sertifikat</button>'+
//   //     '</div>'+
//   //     '<div class="kis-empty" style="text-align:left;padding:6px 4px 14px">Sertifikatlar blog sahifasidagi slayderda ko\u02BBrinadi. Nashr etgandan keyin barcha foydalanuvchilar uchun ochiladi.</div>'+
//   //     '<div class="kis-row" style="margin-bottom:12px">'+
//   //       '<div class="kis-field"><label><input type="checkbox" id="kisCertAuto" '+(auto.enabled?'checked':'')+'> Har oyda avtomatik aylantirish</label></div>'+
//   //       '<div class="kis-field"><label>Davr (kun)</label><input class="kis-input" id="kisCertInt" type="number" min="1" value="'+(auto.intervalDays||30)+'"></div>'+
//   //     '</div>'+
//   //     '<div class="kis-list" id="kisCertList"></div>';

//   //   var listEl = sec.querySelector('#kisCertList');
//   //   if(!list.length) listEl.innerHTML = '<div class="kis-empty">Hozircha sertifikatlar yo\u02BBq.</div>';
//   //   else list.forEach(function(c, idx){
//   //     var item = el('div',{class:'kis-item'});
//   //     item.innerHTML =
//   //       (c.img?'<img class="kis-thumb" src="'+esc(c.img)+'" alt="">':'<div class="kis-thumb"></div>')+
//   //       '<div class="kis-meta"><b>'+esc(c.title||'-')+'</b><small>'+esc(c.year||'')+' \u2022 '+esc(c.desc||'').slice(0,80)+'</small></div>'+
//   //       '<div class="kis-item-actions">'+
//   //         '<button class="kis-btn ghost" data-act="up">\u2191</button>'+
//   //         '<button class="kis-btn ghost" data-act="down">\u2193</button>'+
//   //         '<button class="kis-btn" data-act="edit">Tahrir</button>'+
//   //         '<button class="kis-btn danger" data-act="del">O\u02BBchirish</button>'+
//   //       '</div>';
//   //     item.querySelector('[data-act="up"]').onclick = function(){ if(idx===0)return; var st=readDraft('certs',[]); var t=st[idx-1]; st[idx-1]=st[idx]; st[idx]=t; writeDraft('certs',st); renderCertsAdmin(); refreshHeader(); };
//   //     item.querySelector('[data-act="down"]').onclick = function(){ var st=readDraft('certs',[]); if(idx>=st.length-1)return; var t=st[idx+1]; st[idx+1]=st[idx]; st[idx]=t; writeDraft('certs',st); renderCertsAdmin(); refreshHeader(); };
//   //     item.querySelector('[data-act="edit"]').onclick = function(){ certForm(c, idx); };
//   //     item.querySelector('[data-act="del"]').onclick = function(){
//   //       if(!confirm('Sertifikat o\u02BBchirilsinmi?')) return;
//   //       var st = readDraft('certs',[]); st.splice(idx,1); writeDraft('certs', st); renderCertsAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//   //     };
//   //     listEl.appendChild(item);
//   //   });

//   //   sec.querySelector('#kisCertAdd').onclick = function(){ certForm({title:'',year:new Date().getFullYear(),desc:'',img:'',icon:'fa-certificate'}, -1); };
//   //   sec.querySelector('#kisCertAuto').onchange = function(e){
//   //     var st = readRaw(LS_CERT_AUTO, {enabled:false,lastRotateMs:0,intervalDays:30});
//   //     st.enabled = e.target.checked; if(st.enabled && !st.lastRotateMs) st.lastRotateMs = Date.now();
//   //     writeRaw(LS_CERT_AUTO, st); toast(st.enabled?'Avtomatik yangilash yoqildi':'O\u02BBchirildi','ok');
//   //   };
//   //   sec.querySelector('#kisCertInt').onchange = function(e){
//   //     var st = readRaw(LS_CERT_AUTO, {enabled:false,lastRotateMs:0,intervalDays:30});
//   //     st.intervalDays = Math.max(1, parseInt(e.target.value)||30); writeRaw(LS_CERT_AUTO, st);
//   //   };
//   // }
//   // function certForm(c, idx){
//   //   var sec = $('.kis-section[data-section="certs"]');
//   //   var fw = el('div',{class:'kis-item',style:'flex-direction:column;align-items:stretch'});
//   //   fw.innerHTML = '<b style="margin-bottom:8px">'+(idx<0?'Yangi sertifikat':'Tahrir')+'</b>'+
//   //     '<div class="kis-row"><div class="kis-field"><label>Sarlavha</label><input class="kis-input" data-f="title" value="'+esc(c.title||'')+'"></div>'+
//   //     '<div class="kis-field"><label>Yil</label><input class="kis-input" data-f="year" value="'+esc(c.year||'')+'"></div></div>'+
//   //     '<div class="kis-row" style="margin-top:10px"><div class="kis-field"><label>Icon (FontAwesome class)</label><input class="kis-input" data-f="icon" value="'+esc(c.icon||'fa-certificate')+'" placeholder="fa-certificate"></div></div>'+
//   //     '<div class="kis-field" style="margin-top:10px"><label>Tavsif</label><textarea class="kis-input" data-f="desc">'+esc(c.desc||'')+'</textarea></div>'+
//   //     '<div class="kis-field" style="margin-top:10px"><label>Rasm</label><input type="file" accept="image/*" data-f="imgfile" class="kis-input" style="padding:10px">'+
//   //     (c.img?'<img src="'+esc(c.img)+'" style="margin-top:8px;max-height:160px;border-radius:8px">':'')+'</div>'+
//   //     '<div style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end">'+
//   //       '<button class="kis-btn ghost" data-act="cancel">Bekor</button>'+
//   //       '<button class="kis-btn" data-act="save">Saqlash</button>'+
//   //     '</div>';
//   //   sec.appendChild(fw); fw.scrollIntoView({behavior:'smooth',block:'center'});
//   //   var newImg = c.img;
//   //   fw.querySelector('[data-f="imgfile"]').onchange = function(ev){
//   //     var f = ev.target.files&&ev.target.files[0]; if(!f) return;
//   //     fileToDataURL(f, 1400, function(d){ newImg=d; toast('Rasm tayyor','ok'); });
//   //   };
//   //   fw.querySelector('[data-act="cancel"]').onclick = function(){ renderCertsAdmin(); };
//   //   fw.querySelector('[data-act="save"]').onclick = function(){
//   //     var rec = {
//   //       id: c.id||uid(),
//   //       title: fw.querySelector('[data-f="title"]').value.trim(),
//   //       year: fw.querySelector('[data-f="year"]').value.trim(),
//   //       icon: fw.querySelector('[data-f="icon"]').value.trim()||'fa-certificate',
//   //       desc: fw.querySelector('[data-f="desc"]').value.trim(),
//   //       img: newImg
//   //     };
//   //     if(!rec.title){ toast('Sarlavha bo\u02BBsh','err'); return; }
//   //     var st = readDraft('certs', []);
//   //     if(idx<0) st.push(rec); else st[idx]=rec;
//   //     writeDraft('certs', st); renderCertsAdmin(); refreshHeader(); toast('Qoralamaga saqlandi','ok');
//   //   };
//   // }

//   /* --- Reviews admin --- */
//   function renderReviewsAdmin(){
//     var sec = $('.kis-section[data-section="reviews"]'); if(!sec) return;
//     sec.innerHTML =
//       '<div class="kis-toolbar"><h4>Sharhlar</h4></div>'+
//       '<div class="kis-empty" style="text-align:left;padding:6px 4px 14px">Saytdagi sharhlar Firebase real-time bazasidan keladi. O\u02BBchirish — Firebase\u2019dan butunlay olib tashlaydi.</div>'+
//       '<div id="kisRevList" class="kis-list"><div class="kis-empty">Yuklanmoqda\u2026</div></div>';
//     var listEl = sec.querySelector('#kisRevList');
//     try{
//       if(typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length){
//         listEl.innerHTML = '<div class="kis-empty">Firebase ulanmagan. Sharhlar saytdagi shu sahifada (index/blog) ochilganda boshqariladi.</div>';
//         return;
//       }
//       var ref = firebase.database().ref('reviews');
//       ref.once('value', function(snap){
//         var data = snap.val();
//         listEl.innerHTML = '';
//         if(!data){ listEl.innerHTML = '<div class="kis-empty">Hozircha sharhlar yo\u02BBq.</div>'; return; }
//         Object.keys(data).reverse().forEach(function(key){
//           var r = data[key];
//           var item = el('div',{class:'kis-item'});
//           item.innerHTML =
//             '<div class="kis-thumb" style="background:#20ad96;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800">'+esc((r.name||'?').charAt(0))+'</div>'+
//             '<div class="kis-meta"><b>'+esc(r.name||'')+'</b><small>'+esc(r.work||'')+'</small><p style="margin:6px 0 0;color:#475569;font-size:13px">'+esc(r.text||'')+'</p></div>'+
//             '<div class="kis-item-actions">'+
//               '<button class="kis-btn danger" data-act="del">O\u02BBchirish</button>'+
//             '</div>';
//           item.querySelector('[data-act="del"]').onclick = function(){
//             if(!confirm('Sharh butunlay o\u02BBchirilsinmi?')) return;
//             ref.child(key).remove().then(function(){ toast('O\u02BBchirildi','ok'); renderReviewsAdmin(); }).catch(function(e){ toast('Xato: '+e.message,'err'); });
//           };
//           listEl.appendChild(item);
//         });
//       }, function(err){ listEl.innerHTML = '<div class="kis-empty">Firebase xato: '+esc(err.message)+'</div>'; });
//     }catch(e){
//       listEl.innerHTML = '<div class="kis-empty">Sharhlarni o\u02BBqib bo\u02BBlmadi: '+esc(e.message)+'</div>';
//     }
//   }

//   /* --- Data export/import --- */
//   function renderDataAdmin(){
//     var sec = $('.kis-section[data-section="data"]'); if(!sec) return;
//     var last = readRaw(LS_LAST_PUBLISH, 0);
//     sec.innerHTML =
//       '<div class="kis-toolbar"><h4>Zaxira nusxa</h4></div>'+
//       '<p class="kis-empty" style="text-align:left">Oxirgi nashr: '+(last?new Date(last).toLocaleString():'\u2014')+'</p>'+
//       '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
//         '<button class="kis-btn" id="kisExp">Eksport (JSON)</button>'+
//         '<label class="kis-btn ghost" style="cursor:pointer">Import<input type="file" id="kisImp" accept="application/json" hidden></label>'+
//         '<button class="kis-btn danger" id="kisReset">Hammasini tozalash</button>'+
//       '</div>';
//     sec.querySelector('#kisExp').onclick = function(){
//       var payload = {};
//       Object.keys(K).forEach(function(e){ payload[e] = { draft: readRaw(K[e].draft,null), pub: readRaw(K[e].pub,null) }; });
//       payload.exportedAt = new Date().toISOString();
//       var blob = new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
//       var a = el('a',{href:URL.createObjectURL(blob),download:'kis-content-backup.json'});
//       document.body.appendChild(a); a.click(); a.remove();
//     };
//     sec.querySelector('#kisImp').onchange = function(ev){
//       var f = ev.target.files&&ev.target.files[0]; if(!f) return;
//       var r = new FileReader();
//       r.onload = function(e){
//         try{
//           var d = JSON.parse(e.target.result);
//           Object.keys(K).forEach(function(en){ if(d[en]){ if(d[en].draft!=null) writeRaw(K[en].draft, d[en].draft); if(d[en].pub!=null) writeRaw(K[en].pub, d[en].pub); } });
//           applyAllPublic(); renderAdmin(); toast('Import muvaffaqiyatli','ok');
//         }catch(e){ toast('JSON xato','err'); }
//       };
//       r.readAsText(f);
//     };
//     sec.querySelector('#kisReset').onclick = function(){
//       if(!confirm('Barcha admin o\u02BBzgartirishlar (qoralama va nashr) o\u02BBchirilsinmi?')) return;
//       Object.keys(K).forEach(function(e){ localStorage.removeItem(K[e].draft); localStorage.removeItem(K[e].pub); });
//       localStorage.removeItem(LS_LAST_PUBLISH); localStorage.removeItem(LS_CERT_AUTO);
//       $all('[data-kis-added]').forEach(function(n){ n.remove(); });
//       applyAllPublic(); renderAdmin(); toast('Tozalandi','ok');
//     };
//   }

//   /* ---------- launcher ---------- */
//   function mountFab(){
//     var fab = el('button',{class:'kis-admin-fab',type:'button','aria-label':'Admin panel',title:'Admin panel'},
//       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 008 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82c.2.46.66.79 1.16.91H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>');
//     fab.addEventListener('click', openAdmin);
//     document.body.appendChild(fab);
//     document.addEventListener('keydown', function(e){ if(e.ctrlKey && e.altKey && (e.key==='a'||e.key==='A')){ e.preventDefault(); openAdmin(); } });
//   }

//   /* ---------- boot ---------- */
//   function boot(){
//     try{
//       fixLinks();
//       setupTimetable();
//       applyAllPublic();
//       // re-apply certs after blog page registers its rebuild fn
//       setTimeout(applyCerts, 600);
//       setTimeout(applyCerts, 1800);
//       setupReveal();
//       mountFab();
//     }catch(e){ if(window.console) console.warn('[KIS]', e); }
//   }
//   if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
//   else boot();
// })();
