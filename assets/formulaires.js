/* NOS CV TV – envoie les formulaires du site vers contact@noscv-tv.com (via envoyer.php) */
(function () {
  'use strict';
  var D = document, ADRESSE = 'contact@noscv-tv.com';
  var mailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || ''); };

  function avis(msg, erreur) {
    var t = D.getElementById('noscv-envoi');
    if (!t) {
      t = D.createElement('div'); t.id = 'noscv-envoi'; t.setAttribute('role', 'status');
      t.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:10000;color:#fff;padding:12px 20px;border-radius:12px;font:600 15px var(--font-text),sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4);transition:opacity .3s;max-width:90vw;text-align:center';
      D.body.appendChild(t);
    }
    t.style.background = erreur ? 'var(--color-magenta-dark, #8C0657)' : 'var(--color-blue)';
    t.textContent = msg; t.style.opacity = '1'; clearTimeout(t._h);
    t._h = setTimeout(function () { t.style.opacity = '0'; }, erreur ? 9000 : 3500);
  }

  function cle(x, i) {
    var ac = (x.getAttribute('autocomplete') || '').toLowerCase();
    var map = { 'family-name': 'nom_famille', 'given-name': 'prenom', 'email': 'email', 'tel': 'telephone', 'name': 'nom' };
    if (x.name) return x.name;
    if (map[ac]) return map[ac];
    if (x.type === 'email') return 'email';
    if (x.tagName === 'TEXTAREA') return 'message';
    var l = x.closest('label');
    if (l) {
      var s = l.querySelector('span'), txt = '';
      if (s) txt = s.textContent;
      else [].forEach.call(l.childNodes, function (n) { if (n.nodeType === 3) txt += n.textContent; });
      txt = txt.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
      if (txt) return txt.slice(0, 60);
    }
    return 'champ' + i;
  }

  function titrePage() {
    var h = D.querySelector('h1');
    return ((h && h.textContent) || D.title || '').replace(/^NOS CV TV\s*[–-]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  }

  function envoyer(fd, quand) {
    fd.append('_page', location.pathname.replace(/^\//, '') || 'accueil');
    fd.append('site_web', '');
    return fetch('envoyer.php', { method: 'POST', body: fd })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (j) { if (!j || !j.ok) throw new Error((j && j.message) || 'erreur'); if (quand) quand(true); return true; })
      .catch(function () {
        if (quand) quand(false);
        avis('Désolé, l’envoi n’a pas abouti. Écrivez-nous directement à ' + ADRESSE, true);
        return false;
      });
  }

  function boite(b) { return b.closest('form') || b.parentElement.closest('div,section,aside') || b.parentElement; }

  // Messages : page Contact, annonces, boutiques, services
  function contact(b) {
    var c = boite(b);
    var champs = [].slice.call(c.querySelectorAll('input, textarea, select')).filter(function (x) { return x.type !== 'checkbox' && x.type !== 'hidden' && x.type !== 'file'; });
    var requis = champs.some(function (x) { return x.required; }) ? champs.filter(function (x) { return x.required; }) : champs;
    if (requis.some(function (x) { return !x.value.trim(); })) return;
    var mail = champs.filter(function (x) { return x.type === 'email'; })[0];
    if (mail && !mailOk(mail.value)) return;
    var fd = new FormData();
    var p = location.pathname;
    var type = /contact\.html$/.test(p) ? 'contact' : /services\.html$/.test(p) ? 'contact-service' : /cgv\.html$/.test(p) ? 'retractation' : 'contact-annonce';
    fd.append('_type', type);
    var cache = c.querySelector('input[type="hidden"][name="annonce"]');
    var titre = (cache && cache.value) || (c.querySelector('#svc-modal-title') || {}).textContent || ((type === 'contact' || type === 'retractation') ? '' : titrePage());
    fd.append('_titre', (titre || '').replace(/^Contacter\s*/, '').trim());
    champs.forEach(function (x, i) { fd.append(cle(x, i), x.value); });
    envoyer(fd);
  }

  function inscription(b) {
    var c = boite(b); var inp = c.querySelector('input[type="email"], input');
    if (!inp || !mailOk(inp.value.trim())) return;
    var fd = new FormData(); fd.append('_type', 'newsletter'); fd.append('email', inp.value.trim());
    envoyer(fd);
  }

  // Demandes de publication (annonce, événement, histoire, musique, podcast, boutique, émission)
  var dejaEnvoye = false;
  D.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#pub-form')) dejaEnvoye = false; }, true);
  D.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('#pub-form')) dejaEnvoye = false; }, true);

  function publication() {
    if (dejaEnvoye) return; dejaEnvoye = true;
    var form = D.getElementById('pub-form'); if (!form) return;
    var fd = new FormData(form);
    fd.append('_type', 'publication');
    fd.append('_titre', titrePage());
    var payer = D.getElementById('pub-pay-btn');
    if (payer && (window.__ncvClic === payer)) {
      var ref = 'NCV-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      fd.append('_reference', ref);
      var mel = form.querySelector('input[type="email"]');
      ['stripe', 'stripeMorceau', 'stripeClip'].forEach(function (k) {
        var u = payer.dataset[k]; if (!u) return;
        u = u.split('?')[0] + '?client_reference_id=' + encodeURIComponent(ref) + (mel && mel.value.trim() ? '&prefilled_email=' + encodeURIComponent(mel.value.trim()) : '');
        payer.dataset[k] = u;
      });
      var th = D.getElementById('pub-thanks');
      if (th) { var r = th.querySelector('[data-ref]') || D.createElement('p'); r.setAttribute('data-ref', ''); r.style.cssText = 'margin:8px 0 0;font-weight:600;color:var(--color-white)'; r.textContent = 'Votre numéro de référence : ' + ref + '. Gardez-le, il figure aussi sur votre paiement.'; th.appendChild(r); }
    }
    var ph = D.getElementById('pub-photos'), vi = D.getElementById('pub-video');
    if (ph && ph.files) [].slice.call(ph.files, 0, 6).forEach(function (f) { fd.append('photos[]', f, f.name); });
    if (vi && vi.files && vi.files[0]) fd.append('video', vi.files[0], vi.files[0].name);
    var lourd = (vi && vi.files && vi.files[0]) || (ph && ph.files && ph.files.length);
    var info = null, merci = D.getElementById('pub-thanks');
    if (merci && lourd) {
      info = D.createElement('p');
      info.style.cssText = 'margin:8px 0 0;font-weight:600;color:var(--color-white)';
      info.textContent = 'Envoi de vos fichiers en cours… merci de garder cette page ouverte.';
      merci.appendChild(info);
    }
    envoyer(fd, function (ok) {
      if (info) info.textContent = ok ? '✓ Votre demande et vos fichiers ont bien été envoyés.' : 'L’envoi n’a pas abouti : écrivez-nous à ' + ADRESSE + '.';
      if (!ok) dejaEnvoye = false;
    });
  }

  // Écoute avant les scripts de la page (phase de capture sur window), sans les bloquer
  window.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-act="contact"], [data-act="subscribe"], #pub-pay-btn, #pub-send');
    if (!b) return;
    try {
      if (b.id === 'pub-pay-btn' || b.id === 'pub-send') { window.__ncvClic = b; publication(); }
      else if (b.getAttribute('data-act') === 'contact') contact(b);
      else inscription(b);
    } catch (e) {}
  }, true);

  // Retour de Stripe après un abonnement
  try { if (/[?&]abonnement=ok\b/.test(location.search)) window.addEventListener('load', function () { avis('Bienvenue ! Votre abonnement NOS CV TV est actif. Merci ❤'); }); } catch (e) {}

  // Touche Entrée dans un formulaire d'inscription ou de contact
  window.addEventListener('submit', function (ev) {
    var f = ev.target; if (!f || !f.querySelector) return;
    var b = f.querySelector('[data-act="contact"], [data-act="subscribe"]');
    if (b && ev.submitter !== b) { try { b.getAttribute('data-act') === 'contact' ? contact(b) : inscription(b); } catch (e) {} }
  }, true);
})();
