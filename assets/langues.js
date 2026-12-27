/* NOS CV TV – choix de la langue (traduction automatique Google) */
(function () {
  var D = document;
  var LANGS = [['fr', 'FR', 'Français'], ['pt', 'PT', 'Português'], ['en', 'EN', 'English'], ['es', 'ES', 'Español'], ['nl', 'NL', 'Nederlands'], ['it', 'IT', 'Italiano'], ['de', 'DE', 'Deutsch']];
  function lue() { var m = D.cookie.match(/(?:^|;\s*)googtrans=\/fr\/([a-zA-Z-]+)/); return m ? m[1] : 'fr'; }
  function poser(code) {
    if (code !== 'fr' && window.NCVConsent && !NCVConsent.externe()) { NCVConsent.demander(function (ok) { if (ok) poser(code); }); return; }
    var h = location.hostname, v = code === 'fr' ? '' : '/fr/' + code, exp = code === 'fr' ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '';
    D.cookie = 'googtrans=' + v + '; path=/' + exp;
    if (h.indexOf('.') > 0) D.cookie = 'googtrans=' + v + '; path=/; domain=.' + h.replace(/^www\./, '') + exp;
    location.reload();
  }
  window.NCVLangue = function (c) { poser(c); };
  var actuelle = lue();
  if (actuelle !== 'fr' && window.NCVConsent && !NCVConsent.externe()) actuelle = 'fr';
  if (actuelle !== 'fr') {
    var st = D.createElement('style');
    st.textContent = '.goog-te-banner-frame,iframe.skiptranslate,.skiptranslate iframe,#goog-gt-tt,.goog-te-balloon-frame,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf,.VIpgJd-ZVi9od-xl07Ob-OEVmcd{display:none!important;visibility:hidden!important}html,body{top:0!important;margin-top:0!important;position:static!important}.goog-text-highlight,.VIpgJd-yAWNEb-VIpgJd-fmcmS-sn54Q{background:none!important;box-shadow:none!important}font{vertical-align:inherit!important;font:inherit!important;color:inherit!important}';
    setInterval(function () { if (D.body.style.top) D.body.style.top = ''; if (D.documentElement.style.height) D.documentElement.style.height = ''; }, 500);
    D.head.appendChild(st);
    window.ncvGT = function () { try { new google.translate.TranslateElement({ pageLanguage: 'fr', autoDisplay: false }, 'ncv-gt'); } catch (e) {} };
    D.addEventListener('DOMContentLoaded', function () { D.querySelectorAll('a[aria-label*="NOS CV TV"], .sig').forEach(function (e) { e.classList.add('notranslate'); }); });
    var box = D.createElement('div'); box.id = 'ncv-gt'; box.style.display = 'none';
    (D.body || D.documentElement).appendChild(box);
    var s = D.createElement('script'); s.src = 'https://translate.google.com/translate_a/element.js?cb=ncvGT'; s.async = true; D.head.appendChild(s);
  }
  function monter() {
    D.querySelectorAll('a.hlist[href="maliste.html"]').forEach(function (ref) {
      if (ref.previousElementSibling && ref.previousElementSibling.classList.contains('ncv-lang')) return;
      var w = D.createElement('div'); w.className = 'ncv-lang notranslate'; w.setAttribute('translate', 'no');
      w.style.cssText = 'position:relative;flex:none';
      if (!D.getElementById('ncv-lang-css')) { var c = D.createElement('style'); c.id = 'ncv-lang-css'; c.textContent = '.ncv-lang-m,.ncv-liste-m{display:none}@media (max-width:600px){.ncv-lang{display:none!important}.ncv-lang-m{display:flex}.ncv-liste-m{display:block}.ncv-compte{width:40px!important;height:40px!important}}@media (max-width:760px){.ncv-lang{margin-left:auto}}@media (max-width:600px){.ncv-compte{margin-left:auto}.ncv-compte~.hlive{margin-left:0!important}}@media (max-width:480px){header a.hlist{display:none!important}}'; D.head.appendChild(c); }
      var cur = LANGS.filter(function (l) { return l[0] === actuelle; })[0] || LANGS[0];
      w.innerHTML = '<button type="button" aria-haspopup="true" aria-expanded="false" aria-label="Langue du site" title="Langue du site" style="display:flex;align-items:center;justify-content:center;gap:6px;height:48px;padding:0 12px;border-radius:12px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;font-weight:700;font-size:14px;cursor:pointer">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/></svg><span class="lab">' + cur[1] + '</span></button>' +
        '<ul role="menu" hidden style="position:absolute;right:0;top:54px;z-index:9999;margin:0;padding:6px;list-style:none;min-width:170px;border-radius:12px;border:1px solid var(--color-blue);background:var(--color-navy);box-shadow:0 12px 30px rgba(0,0,0,.45)">' +
        LANGS.map(function (l) {
          return '<li><button type="button" role="menuitem" data-l="' + l[0] + '" style="display:flex;width:100%;gap:10px;align-items:center;padding:9px 12px;border:0;border-radius:8px;background:' + (l[0] === actuelle ? 'var(--color-magenta)' : 'transparent') + ';color:var(--color-white);font:inherit;font-size:14px;text-align:left;cursor:pointer"><b style="width:24px">' + l[1] + '</b>' + l[2] + '</button></li>';
        }).join('') +
        '<li style="padding:8px 12px 4px;font-size:11px;color:var(--color-light-gray)">Traduction automatique</li></ul>';
      ref.parentNode.insertBefore(w, ref);
      if (!ref.parentNode.querySelector('.ncv-compte')) {
        var c = D.createElement('a'); c.className = 'ncv-compte'; c.href = 'espace-createur.html'; c.setAttribute('aria-label', 'Mon compte'); c.title = 'Mon compte';
        c.style.cssText = 'display:flex;align-items:center;justify-content:center;width:48px;height:48px;flex:none;border-radius:50%;border:1px solid var(--color-blue);background:var(--color-blue-dark)';
        c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-white)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
        ref.parentNode.insertBefore(c, ref.nextSibling);
        c.style.position = 'relative';
        var co = false; try { co = localStorage.getItem('ncv_connecte') === '1'; } catch (e) {}
        if (co) fetch('createurs/api.php?action=notifs', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (r) {
          if (!r.connecte) { try { localStorage.removeItem('ncv_connecte'); } catch (e) {} return; }
          if (r.non_lues > 0) { var d = D.createElement('span'); d.className = 'ncv-pastille'; d.textContent = r.non_lues > 9 ? '9+' : r.non_lues; d.setAttribute('aria-label', r.non_lues + ' notification(s)');
            d.style.cssText = 'position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:var(--color-magenta);border:2px solid var(--color-navy);color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center';
            c.appendChild(d); c.href = 'espace-createur.html#notifs'; }
        }).catch(function () {});
      }
      var b = w.querySelector('button'), ul = w.querySelector('ul');
      b.addEventListener('click', function (e) { e.stopPropagation(); var o = ul.hidden; ul.hidden = !o; b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      ul.addEventListener('click', function (e) { var x = e.target.closest('[data-l]'); if (x && x.getAttribute('data-l') !== actuelle) poser(x.getAttribute('data-l')); });
      D.addEventListener('click', function () { ul.hidden = true; b.setAttribute('aria-expanded', 'false'); });
    });
  }
  function mobile() {
    var n = D.querySelector('nav.nav'); if (!n || n.querySelector('.ncv-lang-m')) return;
    var m = D.createElement('div'); m.className = 'ncv-lang-m notranslate'; m.setAttribute('translate', 'no');
    m.style.cssText = 'grid-column:1/-1;flex-wrap:wrap;gap:8px;align-items:center;padding:14px 16px;border-top:1px solid rgba(255,255,255,.15)';
    m.innerHTML = '<span style="width:100%;font-size:13px;color:var(--color-light-gray)">Langue du site (traduction automatique)</span>' + LANGS.map(function (l) {
      return '<button type="button" data-l="' + l[0] + '" style="height:36px;min-width:44px;padding:0 10px;border-radius:999px;border:1px solid ' + (l[0] === actuelle ? 'var(--color-magenta)' : 'var(--color-blue)') + ';background:' + (l[0] === actuelle ? 'var(--color-magenta)' : 'var(--color-blue-dark)') + ';color:var(--color-white);font:inherit;font-weight:700;font-size:13px;cursor:pointer">' + l[1] + '</button>';
    }).join('');
    m.addEventListener('click', function (e) { var x = e.target.closest('[data-l]'); if (x && x.getAttribute('data-l') !== actuelle) poser(x.getAttribute('data-l')); });
    n.appendChild(m);
    if (!n.querySelector('.ncv-liste-m')) { var l = D.createElement('a'); l.className = 'ncv-liste-m'; l.href = 'maliste.html'; l.textContent = '🔖 Ma liste'; l.style.cssText = 'grid-column:1/-1;padding:12px 16px;font-weight:600'; n.insertBefore(l, m); }
  }
  var _m = monter; monter = function () { _m(); mobile(); };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', monter); else monter();
})();
/* NOS CV TV – application installable (Android, iPhone, ordinateur) */
(function () {
  var D = document;
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
  var installee = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installee) return;
  var invite = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invite = e; });
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function aide() {
    var f = D.createElement('div'); f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', 'Installer l’application');
    f.style.cssText = 'position:fixed;inset:0;z-index:99995;background:rgba(6,14,47,.8);display:flex;align-items:flex-end;justify-content:center;padding:16px';
    var etapes = ios
      ? '<li>Touchez le bouton <b>Partager</b> <span aria-hidden="true">⬆︎</span> en bas de Safari.</li><li>Choisissez <b>« Sur l’écran d’accueil »</b>.</li><li>Touchez <b>Ajouter</b> : l’œil NOS CV TV apparaît avec vos applis.</li>'
      : '<li>Ouvrez le menu du navigateur <span aria-hidden="true">⋮</span>.</li><li>Choisissez <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.</li><li>Confirmez : l’œil NOS CV TV apparaît avec vos applis.</li>';
    f.innerHTML = '<div style="width:min(460px,100%);box-sizing:border-box;padding:24px;border-radius:18px;border:1px solid var(--color-blue);background:linear-gradient(160deg,var(--color-navy),var(--color-blue-dark));color:var(--color-white);font-family:var(--font-text);display:flex;flex-direction:column;gap:14px">' +
      '<div style="display:flex;gap:14px;align-items:center"><img src="/assets/apple-touch-icon.png" alt="" width="56" height="56" style="border-radius:14px"><div><b style="font-family:var(--font-title);font-size:19px">Installer NOS CV TV</b><div style="font-size:13px;color:var(--color-light-gray)">Gratuit, sans passer par une boutique d’applis</div></div></div>' +
      '<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:15px;line-height:1.5">' + etapes + '</ol>' +
      '<button type="button" style="align-self:flex-end;height:44px;padding:0 22px;border-radius:999px;border:0;background:var(--color-magenta);color:var(--color-white);font:inherit;font-weight:700;cursor:pointer">J’ai compris</button></div>';
    f.addEventListener('click', function (e) { if (e.target === f || e.target.tagName === 'BUTTON') f.remove(); });
    D.body.appendChild(f);
  }
  function installer(e) {
    e.preventDefault();
    if (invite) { invite.prompt(); invite.userChoice.finally(function () { invite = null; }); } else aide();
  }
  function lien() {
    D.querySelectorAll('a.fil[href="espace-createur.html"]').forEach(function (a) {
      var li = a.closest('li'); if (!li || li.parentNode.querySelector('[data-installer]')) return;
      var n = D.createElement('li');
      n.innerHTML = '<a class="fil" href="#" data-installer><svg class="fic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/></svg><span>Installer l’appli</span></a>';
      n.querySelector('a').addEventListener('click', installer);
      li.parentNode.insertBefore(n, li.nextSibling);
    });
    var nav = D.querySelector('nav.nav');
    if (nav && !nav.querySelector('.ncv-appli-m')) { var m = D.createElement('a'); m.className = 'ncv-appli-m ncv-liste-m'; m.href = '#'; m.textContent = '📲 Installer l’appli'; m.style.cssText = 'grid-column:1/-1;padding:12px 16px;font-weight:600'; m.addEventListener('click', installer); nav.appendChild(m); }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', lien); else lien();
})();
