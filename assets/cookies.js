/* NOS CV TV – gestion des cookies et du consentement */
(function () {
  var D = document, CLE = 'ncv_consent', DUREE = 1000 * 60 * 60 * 24 * 182; // 6 mois
  function lire() { try { var c = JSON.parse(localStorage.getItem(CLE) || 'null'); if (c && Date.now() - c.date < DUREE) return c; } catch (e) {} return null; }
  function ecrire(externe) {
    var c = { v: 1, externe: !!externe, date: Date.now() };
    try { localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) {}
    if (!externe) { // retire la traduction si on refuse
      var h = location.hostname; D.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      if (h.indexOf('.') > 0) D.cookie = 'googtrans=; path=/; domain=.' + h.replace(/^www\./, '') + '; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    }
    try { D.dispatchEvent(new CustomEvent('ncv-consent', { detail: c })); } catch (e) {}
    return c;
  }
  var attente = [];
  window.NCVConsent = {
    externe: function () { var c = lire(); return !!(c && c.externe); },
    choisi: function () { return !!lire(); },
    demander: function (cb) { if (this.externe()) { cb && cb(true); return; } if (cb) attente.push(cb); ouvrir(true); },
    ouvrir: function () { ouvrir(true); }
  };

  var css = D.createElement('style');
  css.textContent = '#ncv-cookies{position:fixed;left:16px;right:16px;bottom:16px;z-index:99980;max-width:720px;margin:0 auto;box-sizing:border-box;padding:20px 22px;border-radius:16px;border:1px solid var(--color-blue);background:linear-gradient(160deg,var(--color-navy) 0%,var(--color-blue-dark) 100%);box-shadow:0 16px 40px rgba(0,0,0,.5);color:var(--color-white);font-family:var(--font-text);display:flex;flex-direction:column;gap:12px}' +
    '#ncv-cookies h2{margin:0;font-family:var(--font-title);font-size:18px}#ncv-cookies p{margin:0;font-size:14px;line-height:1.5;color:var(--color-light-gray)}#ncv-cookies a{color:var(--color-white);text-decoration:underline}' +
    '#ncv-cookies .b{display:flex;gap:10px;flex-wrap:wrap}#ncv-cookies button{height:42px;padding:0 18px;border-radius:999px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:var(--color-white);border:1px solid var(--color-blue);background:var(--color-blue-dark)}#ncv-cookies button.ok{background:var(--color-magenta);border-color:var(--color-magenta)}' +
    '#ncv-cookies .opt{display:none;flex-direction:column;gap:10px;padding:12px 14px;border-radius:12px;background:rgba(6,14,47,.5)}#ncv-cookies.perso .opt{display:flex}#ncv-cookies label{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.4}#ncv-cookies input{width:18px;height:18px;margin-top:2px;accent-color:var(--color-magenta)}';
  D.head.appendChild(css);

  function ouvrir(force) {
    var ancien = D.getElementById('ncv-cookies'); if (ancien) ancien.remove();
    var c = lire();
    var el = D.createElement('section'); el.id = 'ncv-cookies'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Cookies'); el.className = 'notranslate'; el.setAttribute('translate', 'no');
    el.innerHTML = '<h2>🍪 Vos choix sur les cookies</h2>' +
      '<p>NOS CV TV n’utilise ni publicité ni mesure d’audience. Certains contenus viennent d’autres sites : les vidéos YouTube et la traduction automatique de Google, qui peuvent déposer leurs propres cookies. Vous choisissez. <a href="mentionslegales.html#cookies">En savoir plus</a></p>' +
      '<div class="opt"><label><input type="checkbox" checked disabled> <span><b>Indispensables</b> — toujours actifs : votre liste, votre connexion à l’espace créateur, vos choix de cookies.</span></label>' +
      '<label><input type="checkbox" data-ext ' + (c && c.externe ? 'checked' : '') + '> <span><b>Contenus externes</b> — vidéos YouTube et traduction Google.</span></label></div>' +
      '<div class="b"><button type="button" data-non>Tout refuser</button><button type="button" data-perso>Personnaliser</button><button type="button" class="ok" data-oui>Tout accepter</button></div>';
    D.body.appendChild(el);
    function fini(externe) { ecrire(externe); el.remove(); var a = attente; attente = []; a.forEach(function (f) { try { f(externe); } catch (e) {} }); }
    el.querySelector('[data-non]').addEventListener('click', function () { fini(false); });
    el.querySelector('[data-oui]').addEventListener('click', function () { fini(true); });
    el.querySelector('[data-perso]').addEventListener('click', function (e) {
      if (!el.classList.contains('perso')) { el.classList.add('perso'); e.target.textContent = 'Enregistrer mes choix'; return; }
      fini(el.querySelector('[data-ext]').checked);
    });
    if (force) el.querySelector('[data-oui]').focus();
  }

  function lienPied() {
    D.querySelectorAll('a.fil[href="cgv.html"]').forEach(function (a) {
      var li = a.closest('li'); if (!li || li.parentNode.querySelector('[data-cookies]')) return;
      var n = D.createElement('li');
      n.innerHTML = '<a class="fil" href="mentionslegales.html#cookies" data-cookies><svg class="fic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9 3 3 0 0 0 3 3 3 3 0 0 0 3 3 3 3 0 0 0 3 3z"/><circle cx="8.5" cy="10.5" r="1"/><circle cx="12" cy="15.5" r="1"/><circle cx="15.5" cy="12.5" r="1"/></svg><span>Cookies</span></a>';
      n.querySelector('a').addEventListener('click', function (e) { e.preventDefault(); ouvrir(true); });
      li.parentNode.insertBefore(n, li.nextSibling);
    });
    D.querySelectorAll('[data-ouvrir-cookies]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); ouvrir(true); }); });
  }
  function demarrer() {
    lienPied();
    if (!lire()) {
      // après le générique d'ouverture
      var t = 0, it = setInterval(function () { t++; if (!D.getElementById('ncv-intro') || t > 30) { clearInterval(it); if (!lire() && !D.getElementById('ncv-cookies')) ouvrir(false); } }, 300);
    }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
