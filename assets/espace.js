/* NOS CV TV – Espace créateur et administration */
(function () {
  var D = document, API = 'createurs/api.php';
  var HASH = (location.hash || '').slice(1);
  var racine = D.getElementById('espace'); if (!racine) return;
  var MODE = racine.getAttribute('data-mode') || 'createur';
  var etat = { moi: null, types: {}, onglet: HASH || 'accueil', email: '' };

  function h(tag, at, kids) {
    var e = D.createElement(tag);
    if (at) for (var k in at) { var v = at[k]; if (v == null || v === false) continue; if (k === 'style') e.style.cssText = v; else if (k === 'on') { for (var ev in v) e.addEventListener(ev, v[ev]); } else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
    (kids || []).forEach(function (c) { if (c == null || c === false) return; e.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); });
    return e;
  }
  function api(action, data, methode) {
    var url = API + '?action=' + action, opt = { credentials: 'same-origin', headers: { 'X-NCV': '1' } };
    if (methode === 'GET') { opt.method = 'GET'; if (data) url += '&' + new URLSearchParams(data); }
    else { opt.method = 'POST'; opt.body = data instanceof FormData ? data : new URLSearchParams(data || {}); }
    return fetch(url, opt).then(function (r) { return r.json().catch(function () { return { ok: false, message: 'Le serveur ne répond pas correctement.' }; }); })
      .catch(function () { return { ok: false, message: 'Connexion impossible. Vérifiez votre réseau.' }; });
  }
  var S = {
    carte: 'border-radius:16px;border:1px solid var(--color-blue);background:linear-gradient(160deg,var(--color-navy) 0%,var(--color-blue-dark) 100%);padding:24px',
    champ: 'width:100%;box-sizing:border-box;height:46px;padding:0 14px;border-radius:10px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;font-size:15px',
    zone: 'width:100%;box-sizing:border-box;min-height:120px;padding:12px 14px;border-radius:10px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;font-size:15px;resize:vertical',
    rose: 'display:inline-flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 22px;border-radius:999px;border:0;background:var(--color-magenta);color:var(--color-white);font:inherit;font-weight:700;font-size:15px;cursor:pointer;text-decoration:none',
    contour: 'display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 16px;border-radius:999px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;font-weight:600;font-size:13px;cursor:pointer;text-decoration:none',
    lab: 'display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600'
  };
  function champ(label, input, aide) { return h('label', { style: S.lab }, [h('span', { text: label }), input, aide ? h('span', { style: 'font-weight:400;font-size:12px;color:var(--color-light-gray)', text: aide }) : null]); }
  function avis(txt, erreur) { var a = h('p', { role: 'status', style: 'margin:0;padding:12px 14px;border-radius:10px;font-size:14px;background:' + (erreur ? 'rgba(229,9,54,.18);border:1px solid var(--color-live)' : 'rgba(24,65,144,.35);border:1px solid var(--color-blue)'), text: txt }); return a; }
  function vider() { racine.textContent = ''; }
  var STATUTS = { en_ligne: ['En ligne', 'var(--color-blue)'], en_attente: ['En attente de validation', 'var(--color-purple)'], refuse: ['Refusée', 'var(--color-live)'], retire: ['Retirée', 'var(--color-navy)'] };
  function badge(st) { var s = STATUTS[st] || [st, 'var(--color-navy)']; return h('span', { style: 'display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;background:' + s[1] + ';border:1px solid rgba(255,255,255,.25)', text: s[0] }); }
  function dateFr(iso) { try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }

  // ---------- Connexion ----------
  var inscription = null;
  function ecranConnexion(mode) {
    vider();
    if (MODE === 'admin') mode = 'connexion';
    mode = mode || 'inscription';
    var msg = h('div');
    function onglet(id, t) { var on = mode === id; return h('button', { type: 'button', style: 'flex:1;height:44px;border-radius:999px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:var(--color-white);border:1px solid ' + (on ? 'var(--color-magenta)' : 'var(--color-blue)') + ';background:' + (on ? 'var(--color-magenta)' : 'transparent'), text: t, on: { click: function () { ecranConnexion(id); } } }); }
    var email = h('input', { type: 'email', autocomplete: 'email', required: true, placeholder: 'vous@exemple.com', style: S.champ });
    var bouton = h('button', { type: 'submit', style: S.rose, text: mode === 'inscription' ? 'Créer mon compte' : 'Recevoir mon code' });
    var kids = [];
    var prenom, nomF, cgu, type = 'membre', types;
    if (mode === 'inscription') {
      prenom = h('input', { style: S.champ, autocomplete: 'given-name', maxlength: '40', required: true });
      nomF = h('input', { style: S.champ, autocomplete: 'family-name', maxlength: '40', required: true });
      function ct(val, titre, txt) { var b = h('button', { type: 'button', 'data-v': val, style: 'flex:1 1 180px;display:flex;flex-direction:column;gap:4px;align-items:flex-start;text-align:left;padding:12px 14px;border-radius:12px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;cursor:pointer' }, [h('b', { style: 'font-size:14px', text: titre }), h('span', { style: 'font-size:12px;color:var(--color-light-gray);line-height:1.4', text: txt })]); b.addEventListener('click', function () { type = val; peindre(); }); return b; }
      types = h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [ct('membre', 'Membre', 'Je regarde, j’écoute et je garde mes favoris.'), ct('createur', 'Créateur', 'Je publie mes vidéos, ma musique, mes annonces ou ma boutique.')]);
      function peindre() { [].forEach.call(types.children, function (x) { var on = x.getAttribute('data-v') === type; x.style.borderColor = on ? 'var(--color-magenta)' : 'var(--color-blue)'; x.style.background = on ? 'rgba(176,0,99,.25)' : 'var(--color-blue-dark)'; }); }
      peindre();
      cgu = h('input', { type: 'checkbox', required: true, style: 'width:18px;height:18px;margin-top:2px;accent-color:var(--color-magenta);flex:none' });
      var lc = h('label', { style: 'display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.5;color:var(--color-light-gray)' }, [cgu, h('span', {}, ['J’accepte les ', h('a', { href: 'cgv.html', target: '_blank', style: 'color:var(--color-white);text-decoration:underline', text: 'conditions générales' }), ' et la ', h('a', { href: 'mentionslegales.html#donnees', target: '_blank', style: 'color:var(--color-white);text-decoration:underline', text: 'politique de confidentialité' }), '.'])]);
      kids = [h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px' }, [champ('Prénom *', prenom), champ('Nom *', nomF)]), champ('Adresse e-mail *', email), h('div', { style: S.lab }, [h('span', { text: 'Je crée un profil *' }), types]), lc];
    } else {
      kids = [champ('Votre adresse e-mail', email)];
    }
    kids.push(h('p', { style: 'margin:0;font-size:12px;color:var(--color-light-gray);line-height:1.5', text: 'Pas de mot de passe : nous vous envoyons un code à 6 chiffres par e-mail à chaque connexion.' }));
    kids.push(bouton); kids.push(msg);
    var f = h('form', { style: 'display:flex;flex-direction:column;gap:16px', on: { submit: function (e) {
      e.preventDefault(); msg.textContent = '';
      if (mode === 'inscription') {
        if (!prenom.value.trim() || !nomF.value.trim()) { msg.appendChild(avis('Indiquez votre prénom et votre nom.', true)); return; }
        if (!cgu.checked) { msg.appendChild(avis('Merci d’accepter les conditions pour créer votre compte.', true)); return; }
        inscription = { prenom: prenom.value.trim(), nom_famille: nomF.value.trim(), type_compte: type };
      } else inscription = null;
      bouton.disabled = true; bouton.textContent = 'Envoi…';
      api('code', { email: email.value.trim() }).then(function (r) {
        bouton.disabled = false; bouton.textContent = mode === 'inscription' ? 'Créer mon compte' : 'Recevoir mon code';
        if (!r.ok) { msg.appendChild(avis(r.message, true)); return; }
        etat.email = email.value.trim(); ecranCode();
      });
    } } }, kids);
    var carte = h('div', { style: S.carte + ';display:flex;flex-direction:column;gap:18px' }, [
      MODE === 'admin' ? h('h2', { style: 'margin:0;font-family:var(--font-title);font-size:24px', text: 'Administration' }) : h('div', { style: 'display:flex;gap:8px' }, [onglet('inscription', 'Créer un compte'), onglet('connexion', 'Se connecter')]),
      f]);
    if (MODE === 'admin') { racine.appendChild(h('div', { style: 'max-width:480px;margin:0 auto' }, [carte])); email.focus(); return; }
    function avantage(icone, titre, txt) { return h('li', { style: 'display:flex;gap:12px;align-items:flex-start' }, [h('span', { 'aria-hidden': 'true', style: 'flex:none;width:36px;height:36px;border-radius:50%;background:var(--color-magenta);display:flex;align-items:center;justify-content:center;font-size:17px', text: icone }), h('span', { style: 'display:flex;flex-direction:column;gap:2px' }, [h('b', { style: 'font-size:15px', text: titre }), h('span', { style: 'font-size:14px;color:var(--color-light-gray);line-height:1.5', text: txt })])]); }
    var gauche = h('div', { style: 'display:flex;flex-direction:column;gap:20px' }, [
      h('h2', { style: 'margin:0;font-family:var(--font-title);font-size:26px;line-height:1.2', text: 'Votre espace sur NOS CV TV' }),
      h('p', { style: 'margin:0;color:var(--color-light-gray);line-height:1.6', text: 'Un compte gratuit pour profiter pleinement de la plateforme, en tant que membre ou créateur.' }),
      h('ul', { style: 'list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:16px' }, [
        avantage('★', 'Vos favoris partout', 'Enregistrez vos vidéos, émissions, morceaux et podcasts dans Ma liste.'),
        avantage('♥', 'Suivez vos créateurs', 'Recevez un e-mail quand un créateur que vous suivez publie du nouveau.'),
        avantage('✎', 'Publiez vous-même', 'Créateurs : vos vidéos, votre musique, vos annonces, vos événements et votre boutique.'),
        avantage('◎', 'Votre page publique', 'Photo, présentation et liens vers vos réseaux, au même endroit.'),
        avantage('🌐', 'Dans votre langue', 'Choisissez la langue du site : français, portugais, anglais et d’autres.')]),
      h('p', { style: 'margin:0;font-size:13px;color:var(--color-light-gray)', text: 'Vous pouvez supprimer votre compte à tout moment.' })]);
    racine.appendChild(h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:32px;align-items:start' }, [gauche, carte]));
    (mode === 'inscription' ? prenom : email).focus();
  }
  function ecranCode() {
    vider();
    var code = h('input', { inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', pattern: '[0-9]*', placeholder: '123456', style: S.champ + ';letter-spacing:.4em;font-size:22px;text-align:center' });
    var msg = h('div');
    var bouton = h('button', { type: 'submit', style: S.rose, text: 'Entrer' });
    racine.appendChild(h('div', { style: S.carte + ';max-width:480px;margin:0 auto;display:flex;flex-direction:column;gap:18px' }, [
      h('h2', { style: 'margin:0;font-family:var(--font-title);font-size:24px', text: 'Entrez votre code' }),
      h('p', { style: 'margin:0;color:var(--color-light-gray);font-size:14px;line-height:1.5', text: 'Un code a été envoyé à ' + etat.email + '. Pensez à regarder dans les courriers indésirables.' }),
      h('form', { style: 'display:flex;flex-direction:column;gap:16px', on: { submit: function (e) {
        e.preventDefault(); msg.textContent = ''; bouton.disabled = true;
        api('connexion', { email: etat.email, code: code.value }).then(function (r) { bouton.disabled = false; if (!r.ok) { msg.appendChild(avis(r.message, true)); return; }
          if (inscription) { var d = inscription; inscription = null; api('moi', null, 'GET').then(function (m) { if (m.profil && m.profil.prenom) { demarrer(); return; } api('profil', d).then(function () { demarrer(); }); }); } else demarrer(); });
      } } }, [champ('Code reçu par e-mail', code), bouton, msg,
        h('button', { type: 'button', style: S.contour + ';align-self:flex-start', text: '← Changer d’adresse', on: { click: function () { ecranConnexion(inscription ? 'inscription' : 'connexion'); } } })])]));
    code.focus();
  }

  // ---------- Créateur ----------
  function entete() {
    var p = etat.moi.profil;
    return h('div', { style: 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:22px' }, [
      h('div', {}, [h('h2', { style: 'margin:0;font-family:var(--font-title);font-size:26px', text: 'Bonjour ' + (p.prenom || p.nom || '') }), h('p', { style: 'margin:4px 0 0;color:var(--color-light-gray);font-size:13px', text: etat.moi.email })]),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [
        p.slug && p.type === 'createur' ? h('a', { href: 'createur.html?u=' + encodeURIComponent(p.slug), style: S.contour, text: 'Ma page publique' }) : null,
        h('button', { type: 'button', style: S.contour, text: 'Mon profil', on: { click: function () { ecranProfil(); } } }),
        etat.moi.admin && MODE !== 'admin' ? h('a', { href: 'admin-ncv.html', style: S.contour, text: 'Administration' }) : null,
        h('button', { type: 'button', style: S.contour, text: 'Se déconnecter', on: { click: function () { api('deconnexion', null, 'POST').then(function () { location.reload(); }); } } })])]);
  }
  function ecranProfil(cibleZone) {
    var cible = cibleZone && cibleZone.nodeType ? cibleZone : (vider(), racine); var p = etat.moi.profil, neuf = !p.prenom;
    var prenom = h('input', { style: S.champ, value: p.prenom || '', maxlength: '40', autocomplete: 'given-name', required: true });
    var nomF = h('input', { style: S.champ, value: p.nom_famille || '', maxlength: '40', autocomplete: 'family-name', required: true });
    var type = p.type || '';
    function carteType(val, titre, txt) {
      var b = h('button', { type: 'button', 'data-v': val, style: 'flex:1 1 200px;display:flex;flex-direction:column;gap:4px;align-items:flex-start;text-align:left;padding:14px;border-radius:12px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;cursor:pointer' }, [h('b', { style: 'font-size:15px', text: titre }), h('span', { style: 'font-size:13px;color:var(--color-light-gray);line-height:1.4', text: txt })]);
      b.addEventListener('click', function () { type = val; peindre(); });
      return b;
    }
    var types = h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [carteType('membre', 'Profil membre', 'Je regarde, j’écoute, je garde mes favoris et je contacte les créateurs.'), carteType('createur', 'Profil créateur', 'Je publie mes vidéos, ma musique, mes annonces, mes événements ou ma boutique.')]);
    var nom = h('input', { style: S.champ, value: (p.type === 'createur' && p.nom) || '', placeholder: 'Ex. : Studio Kriola. Sinon, votre prénom et votre nom.', maxlength: '60' });
    var blocNom = champ('Nom de créateur (facultatif)', nom, 'Le nom affiché sur vos publications et sur votre page publique.');
    var ville = h('input', { style: S.champ, value: p.ville || '', placeholder: 'Ex. : Paris, France', maxlength: '60' });
    var bio = h('textarea', { style: S.zone, maxlength: '600', placeholder: 'Quelques mots sur vous (facultatif).' }); bio.value = p.bio || '';
    var photoIn = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', style: 'font:inherit;font-size:13px;color:var(--color-light-gray)' });
    var apercu = h('span', { style: 'flex:none;width:72px;height:72px;border-radius:50%;overflow:hidden;border:2px solid var(--color-magenta);background:var(--color-navy);display:flex;align-items:center;justify-content:center;font-family:var(--font-title);font-weight:800;font-size:24px' });
    var retirer = false;
    function montrerPhoto(src) { apercu.textContent = ''; if (src) apercu.appendChild(h('img', { src: src, alt: '', style: 'width:100%;height:100%;object-fit:cover' })); else apercu.textContent = ((p.prenom || '?')[0] || '?').toUpperCase(); }
    montrerPhoto(p.photo);
    photoIn.addEventListener('change', function () { var f = photoIn.files[0]; if (f) { retirer = false; montrerPhoto(URL.createObjectURL(f)); } });
    var blocPhoto = h('div', { style: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' }, [apercu, h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [h('span', { style: 'font-size:14px;font-weight:600', text: 'Photo de profil (facultatif)' }), photoIn,
      p.photo ? h('button', { type: 'button', style: S.contour + ';height:32px;align-self:flex-start', text: 'Retirer la photo', on: { click: function () { retirer = true; photoIn.value = ''; montrerPhoto(''); } } }) : null])]);
    var R = p.reseaux || {}, res = {};
    var blocRes = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px' }, [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['site', 'Site internet']].map(function (x) {
      res[x[0]] = h('input', { type: 'url', style: S.champ, value: R[x[0]] || '', placeholder: 'https://…' }); return champ(x[1], res[x[0]]);
    }));
    var blocResT = h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, [h('span', { style: 'font-size:14px;font-weight:600', text: 'Mes réseaux (facultatif, affichés sur ma page)' }), blocRes]);
    var langue = h('select', { style: S.champ }, [['fr', 'Français'], ['pt', 'Português'], ['en', 'English'], ['es', 'Español'], ['nl', 'Nederlands'], ['it', 'Italiano'], ['de', 'Deutsch']].map(function (l) { var o = h('option', { value: l[0], text: l[1] }); if ((p.langue || 'fr') === l[0]) o.selected = true; return o; }));
    var notif = h('input', { type: 'checkbox', style: 'width:18px;height:18px;accent-color:var(--color-magenta)' }); notif.checked = !!p.notif_email;
    var blocNotif = h('label', { style: 'display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.4' }, [notif, h('span', { text: 'Recevoir aussi un e-mail (en plus de la notification sur le site).' })]);
    var msg = h('div');
    function peindre() { [].forEach.call(types.children, function (x) { var on = x.getAttribute('data-v') === type; x.style.borderColor = on ? 'var(--color-magenta)' : 'var(--color-blue)'; x.style.background = on ? 'rgba(176,0,99,.25)' : 'var(--color-blue-dark)'; }); blocNom.style.display = type === 'createur' ? 'flex' : 'none'; blocResT.style.display = type === 'createur' ? 'flex' : 'none'; }
    cible.appendChild(h('div', { style: S.carte + ';max-width:760px;' + (cibleZone && cibleZone.nodeType ? '' : 'margin:0 auto;') + 'display:flex;flex-direction:column;gap:18px' }, [
      h('h2', { style: 'margin:0;font-family:var(--font-title);font-size:24px', text: neuf ? 'Bienvenue ! Créez votre profil' : 'Mon profil' }),
      h('form', { style: 'display:flex;flex-direction:column;gap:16px', on: { submit: function (e) {
        e.preventDefault(); msg.textContent = '';
        if (!type) { msg.appendChild(avis('Choisissez un profil membre ou créateur.', true)); return; }
        var fd = new FormData();
        var d = { prenom: prenom.value, nom_famille: nomF.value, type_compte: type, nom: nom.value, ville: ville.value, bio: bio.value, langue: langue.value, notif_email: notif.checked ? '1' : '0', retirer_photo: retirer ? '1' : '0' };
        for (var k in d) fd.append(k, d[k]);
        for (var r2 in res) fd.append('reseau_' + r2, res[r2].value.trim());
        if (photoIn.files[0]) fd.append('photo', photoIn.files[0]);
        var avant = p.langue || 'fr';
        api('profil', fd).then(function (r) { if (!r.ok) { msg.appendChild(avis(r.message, true)); return; } etat.moi.profil = r.profil;
          if (r.profil.langue !== avant && window.NCVLangue) { NCVLangue(r.profil.langue); return; } etat.onglet = 'accueil'; ecranCreateur(); });
      } } }, [
        h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px' }, [champ('Prénom *', prenom), champ('Nom *', nomF)]),
        h('div', { style: S.lab }, [h('span', { text: 'Type de profil *' }), types]),
        blocPhoto, blocNom, champ('Ville et pays (facultatif)', ville), champ('Bio (facultatif)', bio), blocResT, champ('Langue du site', langue, 'Traduction automatique pour les langues autres que le français.'), blocNotif,
        h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [h('button', { type: 'submit', style: S.rose, text: 'Enregistrer' }), neuf ? null : h('button', { type: 'button', style: S.contour + ';height:46px', text: 'Annuler', on: { click: function () { aller('accueil'); } } })]), msg,
        neuf ? null : h('button', { type: 'button', style: S.contour + ';align-self:flex-start;border-color:var(--color-live)', text: 'Supprimer mon compte', on: { click: function () {
          if (!confirm('Supprimer définitivement votre compte et toutes vos publications ? Cette action est irréversible.')) return;
          api('supprimer_compte').then(function (r) { if (!r.ok) { alert(r.message); return; } location.href = 'accueil.html'; });
        } } })])]));
    peindre(); prenom.focus();
  }
  function carteProfil() {
    var p = etat.moi.profil, manque = [];
    if (!p.photo) manque.push('une photo'); if (!p.ville) manque.push('votre ville'); if (!p.bio) manque.push('une bio');
    var photo = p.photo ? h('img', { src: p.photo, alt: '', style: 'flex:none;width:84px;height:84px;border-radius:50%;object-fit:cover;border:3px solid var(--color-magenta)' }) : h('span', { 'aria-hidden': 'true', style: 'flex:none;width:84px;height:84px;border-radius:50%;border:3px solid var(--color-magenta);background:var(--color-navy);display:flex;align-items:center;justify-content:center;font-family:var(--font-title);font-weight:800;font-size:28px', text: ((p.prenom || '?')[0] + (p.nom_famille || '')[0]).toUpperCase() });
    return h('div', { style: S.carte + ';display:flex;gap:20px;align-items:center;flex-wrap:wrap;margin-bottom:20px' }, [photo,
      h('div', { style: 'display:flex;flex-direction:column;gap:6px;flex:1 1 260px;min-width:0' }, [
        h('b', { style: 'font-family:var(--font-title);font-size:20px', text: (p.prenom || '') + ' ' + (p.nom_famille || '') + (p.type === 'createur' && p.nom && p.nom !== (p.prenom + ' ' + p.nom_famille) ? ' · ' + p.nom : '') }),
        h('span', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, [
          h('span', { style: 'display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;background:' + (p.type === 'createur' ? 'var(--color-magenta)' : 'var(--color-blue)'), text: p.type === 'createur' ? 'Profil créateur' : 'Profil membre' }),
          p.ville ? h('span', { style: 'font-size:13px;color:var(--color-light-gray)', text: p.ville }) : null]),
        p.bio ? h('p', { style: 'margin:0;font-size:14px;line-height:1.5;color:var(--color-light-gray)', text: p.bio }) : null,
        manque.length ? h('p', { style: 'margin:0;font-size:13px;color:var(--color-light-gray)', text: 'Complétez votre profil : ajoutez ' + manque.join(', ') + '.' }) : null]),
      h('button', { type: 'button', style: S.rose, text: 'Modifier mon profil', on: { click: function () { aller('profil'); } } })]);
  }
  function suivis() {
    var l = etat.moi.profil.suivis || [];
    var b = h('div', { style: S.carte + ';display:flex;flex-direction:column;gap:12px;max-width:680px;margin-top:16px' }, [h('h3', { style: 'margin:0;font-family:var(--font-title);font-size:18px', text: 'Les créateurs que je suis (' + l.length + ')' })]);
    if (!l.length) b.appendChild(h('p', { style: 'margin:0;color:var(--color-light-gray);font-size:14px', text: 'Sur la page d’un créateur, cliquez sur « Suivre » pour être prévenu de ses nouveautés.' }));
    else b.appendChild(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, l.map(function (x) { return h('a', { href: 'createur.html?u=' + encodeURIComponent(x), style: S.contour, text: x.replace(/-/g, ' ') }); })));
    return b;
  }
  function onglets() {
    function b(id, t) { var on = etat.onglet === id; return h('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', style: 'height:42px;padding:0 18px;border-radius:999px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:var(--color-white);border:1px solid ' + (on ? 'var(--color-magenta)' : 'var(--color-blue)') + ';background:' + (on ? 'var(--color-magenta)' : 'var(--color-blue-dark)'), text: t, on: { click: function () { etat.onglet = id; ecranCreateur(); } } }); }
    return h('div', { style: 'display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap' }, [b('publier', '+ Publier'), b('mes', 'Mes publications')]);
  }
  function lireListe() { try { return JSON.parse(localStorage.getItem('noscv_liste') || '[]'); } catch (e) { return []; } }
  function pageListe(h2) { if (/\.html($|\?)/.test(h2 || '') && !/\.dc\.html/.test(h2)) return h2; var st = (h2 || '').replace('.dc.html', ''); return ({ Abonnement: 'index', Main: 'accueil' }[st] || st.toLowerCase()) + '.html'; }
  var MENU_M = [['accueil', 'Tableau de bord', '⌂'], ['notifs', 'Notifications', '🔔'], ['liste', 'Ma liste', '🔖'], ['suivis', 'Créateurs suivis', '♥'], ['profil', 'Mon profil', '👤'], ['parametres', 'Paramètres', '⚙']];
  var MENU_C = [['accueil', 'Tableau de bord', '⌂'], ['notifs', 'Notifications', '🔔'], ['stats', 'Statistiques', '◔'], ['publier', 'Publier', '+'], ['mes', 'Mes publications', '▤'], ['liste', 'Ma liste', '🔖'], ['suivis', 'Créateurs suivis', '♥'], ['profil', 'Mon profil', '👤'], ['parametres', 'Paramètres', '⚙']];
  function aller(id) { etat.onglet = id; try { history.replaceState(null, '', '#' + id); } catch (e) {} ecranCreateur(); window.scrollTo({ top: Math.max(0, racine.getBoundingClientRect().top + window.scrollY - 20), behavior: 'smooth' }); }
  function titreSection(t, sous) { return h('div', { style: 'display:flex;flex-direction:column;gap:4px;margin-bottom:16px' }, [h('h2', { style: 'margin:0;font-family:var(--font-title);font-size:24px', text: t }), sous ? h('p', { style: 'margin:0;color:var(--color-light-gray);font-size:14px;line-height:1.5', text: sous }) : null]); }
  function ecranCreateur() {
    if (!etat.moi.profil.prenom) return ecranProfil();
    var p = etat.moi.profil, createur = p.type === 'createur', menu = createur ? MENU_C : MENU_M;
    if (!menu.some(function (m) { return m[0] === etat.onglet; })) etat.onglet = 'accueil';
    vider();
    var nav = h('nav', { 'aria-label': 'Mon compte', class: 'cpt-nav', style: S.carte + ';padding:14px;display:flex;flex-direction:column;gap:4px;position:sticky;top:16px' });
    var photo = p.photo ? h('img', { src: p.photo, alt: '', style: 'width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none;border:2px solid var(--color-magenta)' }) : h('span', { 'aria-hidden': 'true', style: 'width:44px;height:44px;border-radius:50%;flex:none;border:2px solid var(--color-magenta);background:var(--color-navy);display:flex;align-items:center;justify-content:center;font-family:var(--font-title);font-weight:800;font-size:16px', text: ((p.prenom || '?')[0] + (p.nom_famille || '')[0]).toUpperCase() });
    nav.appendChild(h('div', { style: 'display:flex;gap:10px;align-items:center;padding:6px 6px 12px;border-bottom:1px solid var(--color-blue);margin-bottom:6px' }, [photo, h('div', { style: 'display:flex;flex-direction:column;min-width:0' }, [h('b', { style: 'font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', text: p.prenom + ' ' + p.nom_famille }), h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: createur ? 'Profil créateur' : 'Profil membre' })])]));
    menu.forEach(function (m) {
      var on = etat.onglet === m[0];
      nav.appendChild(h('button', { type: 'button', 'aria-current': on ? 'page' : null, style: 'display:flex;align-items:center;gap:10px;width:100%;height:42px;padding:0 12px;border:0;border-radius:10px;font:inherit;font-size:14px;font-weight:' + (on ? '700' : '500') + ';text-align:left;cursor:pointer;color:var(--color-white);background:' + (on ? 'var(--color-magenta)' : 'transparent'), on: { click: function () { aller(m[0]); } } }, [h('span', { 'aria-hidden': 'true', style: 'width:20px;text-align:center', text: m[2] }), m[1]]));
    });
    if (createur && p.slug) nav.appendChild(h('a', { href: 'createur.html?u=' + encodeURIComponent(p.slug), style: 'display:flex;align-items:center;gap:10px;height:42px;padding:0 12px;border-radius:10px;font-size:14px;color:var(--color-white)' }, [h('span', { 'aria-hidden': 'true', style: 'width:20px;text-align:center', text: '↗' }), 'Ma page publique']));
    if (etat.moi.admin) nav.appendChild(h('a', { href: 'admin-ncv.html', style: 'display:flex;align-items:center;gap:10px;height:42px;padding:0 12px;border-radius:10px;font-size:14px;color:var(--color-white)' }, [h('span', { 'aria-hidden': 'true', style: 'width:20px;text-align:center', text: '★' }), 'Administration']));
    nav.appendChild(h('button', { type: 'button', style: 'display:flex;align-items:center;gap:10px;width:100%;height:42px;padding:0 12px;border:0;border-top:1px solid var(--color-blue);margin-top:6px;font:inherit;font-size:14px;text-align:left;cursor:pointer;color:var(--color-light-gray);background:transparent', on: { click: function () { api('deconnexion').then(function () { try { localStorage.removeItem('ncv_connecte'); } catch (e) {} location.href = 'accueil.html'; }); } } }, [h('span', { 'aria-hidden': 'true', style: 'width:20px;text-align:center', text: '⎋' }), 'Se déconnecter']));
    var zone = h('div', { style: 'min-width:0' });
    if (!D.getElementById('cpt-css')) { var c = h('style', { id: 'cpt-css' }); c.textContent = '.cpt-grid{display:grid;grid-template-columns:260px minmax(0,1fr);gap:28px;align-items:start}@media (max-width:860px){.cpt-grid{grid-template-columns:1fr}.cpt-nav{position:static!important;flex-direction:row!important;flex-wrap:wrap}.cpt-nav>div:first-child{width:100%}.cpt-nav>button,.cpt-nav>a{width:auto!important}}'; D.head.appendChild(c); }
    racine.appendChild(h('div', { class: 'cpt-grid' }, [nav, zone]));
    var o = etat.onglet;
    if (o === 'accueil') tableauDeBord(zone);
    else if (o === 'publier') formPublier(zone);
    else if (o === 'mes') { zone.appendChild(titreSection('Mes publications', 'Suivez l’état de vos publications, payez celles en attente ou supprimez-les.')); mesPublications(zone); }
    else if (o === 'stats') mesStats(zone);
    else if (o === 'notifs') mesNotifs(zone);
    else if (o === 'liste') maListe(zone);
    else if (o === 'suivis') mesSuivis(zone);
    else if (o === 'profil') ecranProfil(zone);
    else if (o === 'parametres') parametres(zone);
  }
  function tuile(nombre, label, id) { return h('button', { type: 'button', style: S.carte + ';padding:18px;display:flex;flex-direction:column;gap:4px;align-items:flex-start;cursor:pointer;color:var(--color-white);font:inherit;text-align:left', on: { click: function () { aller(id); } } }, [h('b', { style: 'font-family:var(--font-title);font-size:30px', text: String(nombre) }), h('span', { style: 'font-size:14px;color:var(--color-light-gray)', text: label })]); }
  function tableauDeBord(zone) {
    var p = etat.moi.profil, createur = p.type === 'createur';
    zone.appendChild(titreSection('Bonjour ' + p.prenom, 'Bienvenue dans votre espace NOS CV TV.'));
    zone.appendChild(carteProfil());
    var tuiles = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px;margin-bottom:20px' }, [tuile(lireListe().length, 'Dans ma liste', 'liste'), tuile((p.suivis || []).length, 'Créateurs suivis', 'suivis')]);
    api('notifs', null, 'GET').then(function (r) { if (r.ok && r.non_lues) tuiles.insertBefore(tuile(r.non_lues, 'Nouvelles notifications', 'notifs'), tuiles.firstChild); });
    zone.appendChild(tuiles);
    if (createur) {
      api('mes', null, 'GET').then(function (r) {
        var l = (r.ok && r.publications) || [];
        tuiles.appendChild(tuile(l.filter(function (x) { return x.statut === 'en_ligne'; }).length, 'Publications en ligne', 'mes'));
        var att = l.filter(function (x) { return x.statut === 'en_attente'; }).length; if (att) tuiles.appendChild(tuile(att, 'En attente de validation', 'mes'));
        var pay = l.filter(function (x) { return x.paiement === 'a_verifier'; }).length; if (pay) tuiles.appendChild(tuile(pay, 'Paiement à faire ou à vérifier', 'mes'));
      });
      zone.appendChild(h('div', { style: S.carte + ';display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap' }, [h('div', {}, [h('b', { style: 'font-size:16px', text: 'Envie de partager quelque chose ?' }), h('p', { style: 'margin:4px 0 0;font-size:14px;color:var(--color-light-gray)', text: 'Vidéo, morceau, annonce, événement, histoire, podcast ou produit.' })]), h('button', { type: 'button', style: S.rose, text: '+ Publier', on: { click: function () { aller('publier'); } } })]));
    } else {
      zone.appendChild(h('div', { style: S.carte + ';display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap' }, [h('div', {}, [h('b', { style: 'font-size:16px', text: 'Vous créez du contenu ?' }), h('p', { style: 'margin:4px 0 0;font-size:14px;color:var(--color-light-gray)', text: 'Passez en profil créateur pour publier vos vidéos, votre musique ou votre boutique.' })]), h('button', { type: 'button', style: S.rose, text: 'Devenir créateur', on: { click: function () { aller('profil'); } } })]));
    }
    var dl = lireListe().slice(0, 4);
    if (dl.length) { zone.appendChild(h('h3', { style: 'margin:24px 0 12px;font-family:var(--font-title);font-size:18px', text: 'Ajoutés récemment à ma liste' })); zone.appendChild(grilleListe(dl)); }
  }
  function grilleListe(l) {
    return h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px' }, l.map(function (x) {
      return h('a', { href: pageListe(x.href), class: 'card-h', style: 'display:flex;flex-direction:column;border-radius:12px;overflow:hidden;border:1px solid var(--color-blue);background:linear-gradient(160deg,var(--color-navy),var(--color-blue-dark));color:var(--color-white)' }, [
        h('img', { src: (x.img || '').replace(/^\/_blob\//, 'assets/') || 'assets/symbole.svg', alt: '', loading: 'lazy', style: 'width:100%;aspect-ratio:16 / 10;object-fit:cover;display:block;background:var(--color-navy)' }),
        h('span', { style: 'padding:10px 12px;display:flex;flex-direction:column;gap:3px' }, [h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: x.type || '' }), h('b', { style: 'font-size:14px;line-height:1.3', text: x.title || '' })])]);
    }));
  }
  function maListe(zone) {
    var l = lireListe();
    zone.appendChild(titreSection('Ma liste', 'Les vidéos, émissions, morceaux, podcasts et produits que vous avez enregistrés.'));
    if (!l.length) { zone.appendChild(h('div', { style: S.carte }, [h('p', { style: 'margin:0;line-height:1.6', text: 'Votre liste est vide. Sur une vidéo, une émission ou un produit, cliquez sur « + Ma liste » ou sur le cœur pour l’ajouter ici.' })])); return; }
    zone.appendChild(grilleListe(l));
    zone.appendChild(h('p', { style: 'margin:14px 0 0;font-size:12px;color:var(--color-light-gray)', text: 'Votre liste est enregistrée sur cet appareil.' }));
  }
  var stPeriode = '30';
  function mesStats(zone) {
    zone.appendChild(titreSection('Statistiques', 'Qui regarde vos publications, d’où, et comment votre audience évolue.'));
    var chips = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px' });
    var corps = h('div', { style: 'display:flex;flex-direction:column;gap:18px' });
    zone.appendChild(chips); zone.appendChild(corps);
    [['1', 'Aujourd’hui'], ['7', '7 jours'], ['30', '30 jours'], ['365', '12 mois']].forEach(function (c) {
      var on = stPeriode === c[0];
      chips.appendChild(h('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', style: 'height:38px;padding:0 16px;border-radius:999px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;color:var(--color-white);border:1px solid ' + (on ? 'var(--color-magenta)' : 'var(--color-blue)') + ';background:' + (on ? 'var(--color-magenta)' : 'var(--color-blue-dark)'), text: c[1], on: { click: function () { stPeriode = c[0]; zone.textContent = ''; mesStats(zone); } } }));
    });
    corps.appendChild(h('p', { style: 'color:var(--color-light-gray)', text: 'Chargement…' }));
    api('mes_stats', null, 'GET').then(function (r) {
      corps.textContent = '';
      if (!r.ok) { corps.appendChild(avis(r.message, true)); return; }
      var n = +stPeriode, fin = new Date(r.aujourdhui + 'T12:00:00');
      function jour(k) { var d = new Date(fin); d.setDate(d.getDate() - k); return d.toISOString().slice(0, 10); }
      var jours = [], prec = []; for (var k = 0; k < n; k++) { jours.push(jour(k)); prec.push(jour(k + n)); }
      function somme(liste, pubs) { var t = { vue: 0, clic: 0, favori: 0, pays: {} }; pubs.forEach(function (p) { liste.forEach(function (j) { var d = p.jours[j]; if (!d) return; t.vue += d.vue || 0; t.clic += d.clic || 0; t.favori += d.favori || 0; for (var c in (d.pays || {})) t.pays[c] = (t.pays[c] || 0) + d.pays[c]; }); }); return t; }
      var T = somme(jours, r.publications), P = somme(prec, r.publications);
      function evo(a, b) { if (!b) return a ? 'nouveau' : ''; var v = Math.round((a - b) / b * 100); return (v >= 0 ? '↑ +' : '↓ ') + v + ' %'; }
      function anneau(pct, couleur) {
        var R = 26, C = 2 * Math.PI * R, v = Math.max(0, Math.min(1, pct));
        var svg = '<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + R + '" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/><circle cx="32" cy="32" r="' + R + '" fill="none" stroke="' + couleur + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + (C * v).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="36" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="Poppins,sans-serif">' + Math.round(v * 100) + '%</text></svg>';
        var sp = h('span', { style: 'flex:none' }); sp.innerHTML = svg; return sp;
      }
      function kpi(valeur, label, sous, ring) {
        return h('div', { style: S.carte + ';padding:18px;display:flex;gap:14px;align-items:center' }, [ring || null, h('div', { style: 'display:flex;flex-direction:column;gap:2px;min-width:0' }, [h('b', { style: 'font-family:var(--font-title);font-size:30px;line-height:1.1', text: valeur.toLocaleString('fr-FR') }), h('span', { style: 'font-size:14px;color:var(--color-white)', text: label }), sous ? h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: sous }) : null])]);
      }
      var fav = Math.max(0, T.favori);
      corps.appendChild(h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:14px' }, [
        kpi(T.vue, 'Vues', (evo(T.vue, P.vue) || '—') + (evo(T.vue, P.vue) ? ' vs période précédente' : '')),
        kpi(T.clic, 'Clics', 'Écoutes, contacts, liens ouverts', anneau(T.vue ? T.clic / T.vue : 0, '#E0287F')),
        kpi(fav, 'Ajouts en favoris', 'Part des spectateurs qui enregistrent', anneau(T.vue ? fav / T.vue : 0, '#5B8DEF')),
        kpi(r.abonnes, 'Abonnés', 'Personnes qui vous suivent (total)')]));
      // Pays
      var pays = Object.keys(T.pays).map(function (c) { return [c, T.pays[c]]; }).sort(function (a, b) { return b[1] - a[1]; });
      var tot = pays.reduce(function (a, x) { return a + x[1]; }, 0);
      var COUL = ['#E0287F', '#5B8DEF', '#2FB39A'], GRIS = '#8A8FB0';
      var segs = pays.filter(function (x) { return x[0] !== 'Autre'; }).slice(0, 3), autre = tot - segs.reduce(function (a, x) { return a + x[1]; }, 0);
      if (autre > 0) segs.push(['Autres pays', autre]);
      var boite = h('div', { style: S.carte + ';display:flex;gap:28px;align-items:center;flex-wrap:wrap' });
      boite.appendChild(h('h3', { style: 'margin:0;width:100%;font-family:var(--font-title);font-size:18px', text: 'D’où vous regardent-ils ?' }));
      if (!tot) { boite.appendChild(h('p', { style: 'margin:0;color:var(--color-light-gray)', text: 'Pas encore de vues sur cette période. Partagez vos publications pour faire venir du public !' })); corps.appendChild(boite); }
      else {
        var R = 70, C = 2 * Math.PI * R, acc = 0, arcs = '';
        segs.forEach(function (x, i) { var c = x[0] === 'Autres pays' ? GRIS : COUL[i]; var l = C * x[1] / tot, gap = segs.length > 1 ? 3 : 0; arcs += '<circle cx="90" cy="90" r="' + R + '" fill="none" stroke="' + c + '" stroke-width="22" stroke-dasharray="' + Math.max(0, l - gap).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-acc).toFixed(1) + '" transform="rotate(-90 90 90)"><title>' + x[0] + ' : ' + x[1] + ' vues (' + Math.round(x[1] / tot * 100) + ' %)</title></circle>'; acc += l; });
        var don = h('span', { style: 'flex:none' }); don.innerHTML = '<svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Répartition des vues par pays"><circle cx="90" cy="90" r="' + R + '" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="22"/>' + arcs + '<text x="90" y="88" text-anchor="middle" font-size="28" font-weight="800" fill="#fff" font-family="Montserrat,sans-serif">' + tot.toLocaleString('fr-FR') + '</text><text x="90" y="110" text-anchor="middle" font-size="13" fill="#DCD5E3" font-family="Poppins,sans-serif">vues</text></svg>';
        boite.appendChild(don);
        var leg = h('div', { style: 'display:flex;flex-direction:column;gap:10px;flex:1 1 220px' });
        segs.forEach(function (x, i) { var c = x[0] === 'Autres pays' ? GRIS : COUL[i]; leg.appendChild(h('div', { style: 'display:flex;align-items:center;gap:10px;font-size:15px' }, [h('span', { 'aria-hidden': 'true', style: 'width:14px;height:14px;border-radius:4px;flex:none;background:' + c }), h('span', { style: 'flex:1', text: x[0] }), h('b', { text: Math.round(x[1] / tot * 100) + ' %' }), h('span', { style: 'width:70px;text-align:right;color:var(--color-light-gray);font-size:13px', text: x[1].toLocaleString('fr-FR') + ' vue' + (x[1] > 1 ? 's' : '') })])); });
        boite.appendChild(leg);
        var top = segs[0], txt = top[0] === 'Autres pays' ? 'Votre public vient de nombreux pays.' : 'Votre public vient surtout de : ' + top[0] + ' (' + Math.round(top[1] / tot * 100) + ' %)' + (segs[1] && segs[1][0] !== 'Autres pays' ? ', devant ' + segs[1][0] + ' (' + Math.round(segs[1][1] / tot * 100) + ' %).' : '.');
        boite.appendChild(h('p', { style: 'margin:0;width:100%;padding:12px 14px;border-radius:10px;background:rgba(176,0,99,.18);font-size:14px;line-height:1.5', text: '💡 ' + txt }));
        boite.appendChild(h('p', { style: 'margin:0;width:100%;font-size:12px;color:var(--color-light-gray)', text: 'Le pays est estimé d’après le fuseau horaire de l’appareil, sans collecter d’adresse ni de donnée personnelle.' }));
        corps.appendChild(boite);
      }
      // Évolution
      if (n > 1) {
        var pts = [];
        if (n === 365) { for (var m = 11; m >= 0; m--) { var d0 = new Date(fin); d0.setDate(1); d0.setMonth(d0.getMonth() - m); var cle = d0.toISOString().slice(0, 7); var v = 0; r.publications.forEach(function (p) { for (var j in p.jours) if (j.slice(0, 7) === cle) v += p.jours[j].vue || 0; }); pts.push([d0.toLocaleDateString('fr-FR', { month: 'short' }), v, d0.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })]); } }
        else jours.slice().reverse().forEach(function (j) { var v = 0; r.publications.forEach(function (p) { v += (p.jours[j] && p.jours[j].vue) || 0; }); var dd = new Date(j + 'T12:00:00'); pts.push([n === 7 ? dd.toLocaleDateString('fr-FR', { weekday: 'short' }) : String(dd.getDate()), v, dd.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })]); });
        var mx = Math.max.apply(null, pts.map(function (x) { return x[1]; }).concat([1]));
        var bulle = h('div', { role: 'status', style: 'min-height:20px;font-size:13px;color:var(--color-light-gray)', text: 'Survolez ou touchez une barre pour voir le détail.' });
        var barres = h('div', { style: 'display:flex;align-items:flex-end;gap:' + (pts.length > 14 ? 3 : 8) + 'px;height:160px;border-bottom:1px solid rgba(255,255,255,.2);padding-top:8px' });
        pts.forEach(function (x) {
          var col = h('button', { type: 'button', 'aria-label': x[2] + ' : ' + x[1] + ' vues', style: 'flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;padding:0;border:0;background:transparent;cursor:pointer' }, [h('span', { style: 'display:block;height:' + Math.max(2, x[1] / mx * 100) + '%;background:#E0287F;border-radius:4px 4px 0 0' })]);
          function info() { bulle.textContent = x[2] + ' : ' + x[1].toLocaleString('fr-FR') + ' vue' + (x[1] > 1 ? 's' : ''); [].forEach.call(barres.children, function (b) { b.firstChild.style.opacity = b === col ? '1' : '.55'; }); }
          col.addEventListener('mouseenter', info); col.addEventListener('focus', info); col.addEventListener('click', info);
          barres.appendChild(col);
        });
        barres.addEventListener('mouseleave', function () { [].forEach.call(barres.children, function (b) { b.firstChild.style.opacity = '1'; }); });
        var axe = h('div', { style: 'display:flex;gap:' + (pts.length > 14 ? 3 : 8) + 'px;font-size:11px;color:var(--color-light-gray)' }, pts.map(function (x, i) { return h('span', { style: 'flex:1;text-align:center;overflow:hidden', text: pts.length > 14 && i % 5 ? '' : x[0] }); }));
        corps.appendChild(h('div', { style: S.carte + ';display:flex;flex-direction:column;gap:10px' }, [h('h3', { style: 'margin:0;font-family:var(--font-title);font-size:18px', text: 'Vues ' + (n === 365 ? 'par mois' : 'par jour') }), h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: 'Maximum : ' + mx.toLocaleString('fr-FR') + ' vues' }), barres, axe, bulle]));
      }
      // Par publication
      var lignes = r.publications.map(function (p) { var t = somme(jours, [p]); return [p, t]; }).sort(function (a, b) { return b[1].vue - a[1].vue; });
      var tb = h('table', { style: 'width:100%;border-collapse:collapse;font-size:14px' }, [h('thead', {}, [h('tr', {}, ['Publication', 'Vues', 'Clics', 'Favoris'].map(function (t, i) { return h('th', { scope: 'col', style: 'text-align:' + (i ? 'right' : 'left') + ';padding:8px 10px;font-size:12px;color:var(--color-light-gray);font-weight:600;border-bottom:1px solid var(--color-blue)', text: t }); }))]),
        h('tbody', {}, lignes.length ? lignes.map(function (x) { return h('tr', {}, [h('td', { style: 'padding:10px;border-bottom:1px solid rgba(255,255,255,.08)' }, [x[0].statut === 'en_ligne' ? h('a', { href: 'publication.html?id=' + encodeURIComponent(x[0].id), style: 'color:var(--color-white)', text: x[0].titre }) : h('span', { text: x[0].titre + ' (' + ((STATUTS[x[0].statut] || [''])[0]).toLowerCase() + ')' })]), h('td', { style: 'padding:10px;text-align:right;border-bottom:1px solid rgba(255,255,255,.08);font-variant-numeric:tabular-nums', text: String(x[1].vue) }), h('td', { style: 'padding:10px;text-align:right;border-bottom:1px solid rgba(255,255,255,.08);font-variant-numeric:tabular-nums', text: String(x[1].clic) }), h('td', { style: 'padding:10px;text-align:right;border-bottom:1px solid rgba(255,255,255,.08);font-variant-numeric:tabular-nums', text: String(Math.max(0, x[1].favori)) })]); }) : [h('tr', {}, [h('td', { colspan: '4', style: 'padding:12px 10px;color:var(--color-light-gray)', text: 'Aucune publication pour le moment.' })])])]);
      corps.appendChild(h('div', { style: S.carte + ';overflow-x:auto' }, [h('h3', { style: 'margin:0 0 10px;font-family:var(--font-title);font-size:18px', text: 'Par publication' }), tb]));
    });
  }
  function mesNotifs(zone) {
    zone.appendChild(titreSection('Notifications', 'Les nouveautés des créateurs que vous suivez.'));
    var box = h('div', { style: 'display:flex;flex-direction:column;gap:10px' }); zone.appendChild(box);
    api('notifs', null, 'GET').then(function (r) {
      var l = (r.ok && r.notifications) || [];
      if (!l.length) { box.appendChild(h('div', { style: S.carte }, [h('p', { style: 'margin:0;line-height:1.6', text: 'Aucune notification pour le moment. Suivez des créateurs pour être prévenu de leurs nouveautés.' })])); return; }
      l.forEach(function (n) {
        box.appendChild(h('a', { href: n.lien, style: S.carte + ';padding:14px 16px;display:flex;gap:12px;align-items:center;color:var(--color-white);border-color:' + (n.lu ? 'var(--color-blue)' : 'var(--color-magenta)') }, [
          n.photo ? h('img', { src: n.photo, alt: '', style: 'width:42px;height:42px;border-radius:50%;object-fit:cover;flex:none' }) : h('span', { 'aria-hidden': 'true', style: 'width:42px;height:42px;border-radius:50%;flex:none;background:var(--color-magenta);display:flex;align-items:center;justify-content:center', text: '🔔' }),
          h('span', { style: 'display:flex;flex-direction:column;gap:2px;min-width:0' }, [h('b', { style: 'font-size:14px;font-weight:' + (n.lu ? '500' : '700'), text: n.texte }), h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: dateFr(n.date) })]),
          n.lu ? null : h('span', { 'aria-label': 'Non lue', style: 'margin-left:auto;width:10px;height:10px;border-radius:50%;background:var(--color-magenta);flex:none' })]));
      });
      if (r.non_lues) api('notifs_lues').then(function () { try { localStorage.setItem('ncv_notifs', '0'); } catch (e) {} var d = D.querySelector('.ncv-compte .ncv-pastille'); if (d) d.remove(); });
    });
  }
  function mesSuivis(zone) {
    zone.appendChild(titreSection('Créateurs suivis', 'Vous recevez une notification dès qu’ils publient quelque chose.'));
    var box = h('div'); zone.appendChild(box); box.appendChild(h('p', { style: 'color:var(--color-light-gray)', text: 'Chargement…' }));
    api('mes_suivis', null, 'GET').then(function (r) {
      box.textContent = '';
      if (!r.ok || !r.createurs.length) { box.appendChild(h('div', { style: S.carte }, [h('p', { style: 'margin:0;line-height:1.6', text: 'Vous ne suivez encore aucun créateur. Sur la page d’un créateur, cliquez sur « + Suivre ».' }), h('a', { href: 'replay.html', style: S.contour + ';margin-top:12px', text: 'Découvrir les chaînes' })])); return; }
      box.appendChild(h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px' }, r.createurs.map(function (c) {
        return h('a', { href: 'createur.html?u=' + encodeURIComponent(c.slug), class: 'card-h', style: S.carte + ';padding:16px;display:flex;gap:12px;align-items:center;color:var(--color-white)' }, [
          c.photo ? h('img', { src: c.photo, alt: '', style: 'width:52px;height:52px;border-radius:50%;object-fit:cover;flex:none' }) : h('span', { style: 'width:52px;height:52px;border-radius:50%;flex:none;background:var(--color-navy);border:2px solid var(--color-magenta);display:flex;align-items:center;justify-content:center;font-weight:800', text: c.nom.slice(0, 2).toUpperCase() }),
          h('span', { style: 'display:flex;flex-direction:column;gap:2px;min-width:0' }, [h('b', { text: c.nom }), h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: c.publications + ' publication' + (c.publications > 1 ? 's' : '') })])]);
      })));
    });
  }
  function parametres(zone) {
    var p = etat.moi.profil;
    zone.appendChild(titreSection('Paramètres', 'Votre e-mail de connexion : ' + etat.moi.email));
    var langue = h('select', { style: S.champ + ';max-width:320px' }, [['fr', 'Français'], ['pt', 'Português'], ['en', 'English'], ['es', 'Español'], ['nl', 'Nederlands'], ['it', 'Italiano'], ['de', 'Deutsch']].map(function (l) { var o = h('option', { value: l[0], text: l[1] }); if ((p.langue || 'fr') === l[0]) o.selected = true; return o; }));
    var notif = h('input', { type: 'checkbox', style: 'width:18px;height:18px;accent-color:var(--color-magenta)' }); notif.checked = !!p.notif_email;
    var msg = h('div');
    function bloc(titre, kids) { return h('section', { style: S.carte + ';display:flex;flex-direction:column;gap:12px;margin-bottom:16px' }, [h('h3', { style: 'margin:0;font-size:16px', text: titre })].concat(kids)); }
    zone.appendChild(bloc('Langue du site', [langue, h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: 'Traduction automatique pour les langues autres que le français.' })]));
    zone.appendChild(bloc('Notifications', [h('label', { style: 'display:flex;gap:10px;align-items:flex-start;font-size:14px' }, [notif, h('span', { text: 'Recevoir aussi un e-mail (en plus de la notification sur le site).' })])]));
    zone.appendChild(h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px' }, [h('button', { type: 'button', style: S.rose, text: 'Enregistrer', on: { click: function () {
      msg.textContent = ''; var fd = new FormData(); var d = { prenom: p.prenom, nom_famille: p.nom_famille, type_compte: p.type, nom: p.nom, ville: p.ville, bio: p.bio, langue: langue.value, notif_email: notif.checked ? '1' : '0' };
      for (var k in d) fd.append(k, d[k] || ''); var R = p.reseaux || {}; ['instagram', 'facebook', 'tiktok', 'youtube', 'site'].forEach(function (x) { fd.append('reseau_' + x, R[x] || ''); });
      var avant = p.langue || 'fr';
      api('profil', fd).then(function (r) { if (!r.ok) { msg.appendChild(avis(r.message, true)); return; } etat.moi.profil = r.profil; if (r.profil.langue !== avant && window.NCVLangue) { NCVLangue(r.profil.langue); return; } msg.appendChild(avis('Paramètres enregistrés.')); });
    } } }), msg]));
    zone.appendChild(bloc('Cookies', [h('p', { style: 'margin:0;font-size:14px;color:var(--color-light-gray)', text: 'Choisissez si les vidéos YouTube et la traduction Google peuvent être chargées.' }), h('button', { type: 'button', style: S.contour + ';align-self:flex-start', text: 'Gérer mes cookies', on: { click: function () { if (window.NCVConsent) NCVConsent.ouvrir(); } } })]));
    zone.appendChild(bloc('Mes données', [h('p', { style: 'margin:0;font-size:14px;color:var(--color-light-gray);line-height:1.5' }, ['Vos données servent uniquement au fonctionnement de votre compte. ', h('a', { href: 'mentionslegales.html#donnees', style: 'color:var(--color-white);text-decoration:underline', text: 'En savoir plus' })]),
      h('button', { type: 'button', style: S.contour + ';align-self:flex-start;border-color:var(--color-live)', text: 'Supprimer mon compte', on: { click: function () { if (!confirm('Supprimer définitivement votre compte et toutes vos publications ? Cette action est irréversible.')) return; api('supprimer_compte').then(function (r) { if (!r.ok) { alert(r.message); return; } location.href = 'accueil.html'; }); } } })]));
  }
  function formPublier(zone) {
    var T = etat.moi.types, choix = { t: '' };
    var grille = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px' });
    var form = h('div');
    Object.keys(T).forEach(function (k) {
      var t = T[k];
      var c = h('button', { type: 'button', 'data-t': k, style: 'display:flex;flex-direction:column;gap:4px;align-items:flex-start;padding:14px;border-radius:12px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;text-align:left;cursor:pointer', on: { click: function () {
        choix.t = k; [].forEach.call(grille.children, function (x) { x.style.borderColor = x === c ? 'var(--color-magenta)' : 'var(--color-blue)'; x.style.background = x === c ? 'rgba(176,0,99,.25)' : 'var(--color-blue-dark)'; }); dessiner();
      } } }, [h('b', { style: 'font-size:15px', text: t.nom }), h('span', { style: 'font-size:13px;color:var(--color-light-gray)', text: (t.prix ? t.prix + ' €' : 'Gratuit') + (t.valider ? ' · validé par l’équipe' : ' · en ligne tout de suite') })]);
      grille.appendChild(c);
    });
    zone.appendChild(h('div', { style: S.carte + ';display:flex;flex-direction:column;gap:18px' }, [h('h3', { style: 'margin:0;font-family:var(--font-title);font-size:20px', text: '1. Que voulez-vous publier ?' }), grille, form]));
    function dessiner() {
      form.textContent = ''; var k = choix.t, t = T[k];
      var media = ['video', 'morceau', 'clip', 'podcast'].indexOf(k) > -1;
      var f = {
        titre: h('input', { style: S.champ, maxlength: '120', required: true }),
        description: h('textarea', { style: S.zone, maxlength: '3000', required: true }),
        ville: h('input', { style: S.champ, maxlength: '80', placeholder: 'Ex. : Lisbonne, Portugal' }),
        lien: h('input', { type: 'url', style: S.champ, placeholder: 'https://…' }),
        date: h('input', { type: 'date', style: S.champ }),
        prix: h('input', { style: S.champ, maxlength: '40', placeholder: 'Ex. : 25 € ou Sur devis' }),
        telephone: h('input', { type: 'tel', style: S.champ, maxlength: '30', autocomplete: 'tel' }),
        contact_email: h('input', { type: 'email', style: S.champ, value: etat.moi.email }),
        photos: h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true, style: 'font:inherit;font-size:14px;color:var(--color-light-gray)' })
      };
      var msg = h('div'), btn = h('button', { type: 'submit', style: S.rose, text: t.prix ? 'Publier et payer ' + t.prix + ' €' : 'Envoyer pour validation' });
      var kids = [h('h3', { style: 'margin:8px 0 0;font-family:var(--font-title);font-size:20px', text: '2. Votre ' + t.nom.toLowerCase() }),
        champ('Titre *', f.titre), champ('Description *', f.description)];
      if (media) kids.push(champ('Lien de votre contenu *', f.lien, 'YouTube, Vimeo, SoundCloud, Spotify… Votre fichier reste chez vous, nous affichons le lien.'));
      else kids.push(champ('Lien (site, réseau social)', f.lien));
      if (k === 'evenement') kids.push(champ('Date de l’événement', f.date));
      if (k === 'annonce' || k === 'boutique' || k === 'evenement') kids.push(champ('Prix affiché', f.prix));
      kids.push(champ('Ville et pays', f.ville));
      if (!media) { kids.push(champ('Téléphone affiché (facultatif)', f.telephone)); kids.push(champ('E-mail affiché pour vous contacter (facultatif)', f.contact_email)); }
      kids.push(champ('Photos (jusqu’à 6, facultatif)', f.photos, 'JPG, PNG ou WebP, 8 Mo maximum chacune.'));
      kids.push(h('p', { style: 'margin:0;font-size:13px;color:var(--color-light-gray);line-height:1.5', text: t.valider ? 'Votre contenu sera vérifié par l’équipe avant d’apparaître sur le site. En cas de refus, vous êtes remboursé(e).' : 'Votre publication apparaît sur le site dès l’envoi. Le paiement se fait ensuite sur la page sécurisée Stripe.' }));
      kids.push(btn); kids.push(msg);
      var el = h('form', { style: 'display:flex;flex-direction:column;gap:16px;border-top:1px solid var(--color-blue);padding-top:18px', on: { submit: function (e) {
        e.preventDefault(); msg.textContent = '';
        var fd = new FormData(); fd.append('type', k);
        ['titre', 'description', 'ville', 'lien', 'date', 'prix', 'telephone', 'contact_email'].forEach(function (n) { fd.append(n, f[n].value); });
        [].slice.call(f.photos.files || [], 0, 6).forEach(function (x) { fd.append('photos[]', x, x.name); });
        btn.disabled = true; btn.textContent = 'Envoi en cours…';
        api('publier', fd).then(function (r) {
          btn.disabled = false; btn.textContent = t.prix ? 'Publier et payer ' + t.prix + ' €' : 'Envoyer pour validation';
          if (!r.ok) { msg.appendChild(avis(r.message, true)); return; }
          zone.textContent = '';
          var p = r.publication;
          zone.appendChild(h('div', { style: S.carte + ';display:flex;flex-direction:column;gap:14px;max-width:640px' }, [
            h('h3', { style: 'margin:0;font-family:var(--font-title);font-size:22px', text: '✓ C’est envoyé !' }),
            h('p', { style: 'margin:0;line-height:1.6', text: p.statut === 'en_ligne' ? '« ' + p.titre + ' » est en ligne.' : '« ' + p.titre + ' » attend la validation de l’équipe. Vous recevrez un e-mail dès qu’il sera en ligne.' }),
            p.reference ? h('p', { style: 'margin:0;line-height:1.6', text: 'Votre numéro de référence : ' + p.reference + '. Il sera rattaché à votre paiement.' }) : null,
            r.paiement_url ? h('a', { href: r.paiement_url, target: '_blank', rel: 'noopener', style: S.rose + ';align-self:flex-start', text: 'Payer ' + t.prix + ' € maintenant' }) : null,
            h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [
              p.statut === 'en_ligne' ? h('a', { href: 'publication.html?id=' + encodeURIComponent(p.id), style: S.contour, text: 'Voir ma publication' }) : null,
              h('button', { type: 'button', style: S.contour, text: 'Mes publications', on: { click: function () { aller('mes'); } } })])]));
        });
      } } }, kids);
      form.appendChild(el); f.titre.focus();
    }
  }
  function carteItem(p, actions) {
    var T = etat.types[p.type] || { nom: p.type };
    return h('article', { style: S.carte + ';padding:16px 18px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between' }, [
      h('div', { style: 'display:flex;gap:14px;align-items:center;min-width:0;flex:1 1 280px' }, [
        p.photos && p.photos[0] ? h('img', { src: p.photos[0], alt: '', style: 'width:72px;height:54px;object-fit:cover;border-radius:8px;flex:none' }) : h('span', { 'aria-hidden': 'true', style: 'width:72px;height:54px;border-radius:8px;flex:none;background:linear-gradient(135deg,var(--color-magenta),var(--color-purple))' }),
        h('div', { style: 'display:flex;flex-direction:column;gap:4px;min-width:0' }, [
          h('b', { style: 'font-size:15px', text: p.titre }),
          h('span', { style: 'font-size:12px;color:var(--color-light-gray)', text: T.nom + ' · ' + dateFr(p.cree) + (p.reference ? ' · Réf. ' + p.reference : '') + (p.createur && MODE === 'admin' ? ' · ' + (p.createur.nom || '') + ' (' + (p.email || '') + ')' : '') }),
          h('span', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, [badge(p.statut), p.paiement === 'a_verifier' ? h('span', { style: 'display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid var(--color-magenta)', text: 'Paiement à vérifier' }) : p.paiement === 'paye' ? h('span', { style: 'display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid var(--color-light-gray)', text: 'Payé ✓' }) : null,
            p.mise_en_avant && p.mise_en_avant > new Date().toISOString() ? h('span', { style: 'display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;background:var(--color-magenta)', text: '★ Mise en avant' }) : null])])]),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, actions)]);
  }
  function mesPublications(zone) {
    zone.appendChild(h('p', { style: 'color:var(--color-light-gray)', text: 'Chargement…' }));
    api('mes', null, 'GET').then(function (r) {
      zone.textContent = '';
      if (!r.ok) { zone.appendChild(avis(r.message, true)); return; }
      if (!r.publications.length) { zone.appendChild(h('div', { style: S.carte }, [h('p', { style: 'margin:0', text: 'Vous n’avez encore rien publié.' })])); return; }
      var liste = h('div', { style: 'display:flex;flex-direction:column;gap:12px' }); zone.appendChild(liste);
      r.publications.forEach(function (p) {
        var T = etat.types[p.type] || {};
        liste.appendChild(carteItem(p, [
          p.statut === 'en_ligne' ? h('a', { href: 'publication.html?id=' + encodeURIComponent(p.id), style: S.contour, text: 'Voir' }) : null,
          p.paiement === 'a_verifier' && T.stripe ? h('a', { href: T.stripe + '?client_reference_id=' + encodeURIComponent(p.reference) + '&prefilled_email=' + encodeURIComponent(etat.moi.email), target: '_blank', rel: 'noopener', style: S.contour, text: 'Payer' }) : null,
          h('button', { type: 'button', style: S.contour + ';border-color:var(--color-live)', text: 'Supprimer', on: { click: function () {
            if (!confirm('Supprimer définitivement « ' + p.titre + ' » ? Elle disparaîtra du site.')) return;
            api('supprimer', { id: p.id }).then(function (x) { if (!x.ok) alert(x.message); ecranCreateur(); });
          } } })]));
      });
    });
  }

  // ---------- Administration ----------
  var filtre = 'en_attente';
  function ecranAdmin() {
    vider(); racine.appendChild(entete());
    if (!etat.moi.admin) { racine.appendChild(avis('Cette page est réservée à l’équipe NOS CV TV.', true)); return; }
    var zone = h('div', { style: 'display:flex;flex-direction:column;gap:12px' });
    function b(id, t) { var on = filtre === id; return h('button', { type: 'button', style: 'height:40px;padding:0 16px;border-radius:999px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;color:var(--color-white);border:1px solid ' + (on ? 'var(--color-magenta)' : 'var(--color-blue)') + ';background:' + (on ? 'var(--color-magenta)' : 'var(--color-blue-dark)'), text: t, on: { click: function () { filtre = id; ecranAdmin(); } } }); }
    racine.appendChild(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px' }, [b('en_attente', 'À valider'), b('paiement', 'Paiements à vérifier'), b('en_ligne', 'En ligne'), b('tout', 'Tout'), b('signalements', 'Signalements')]));
    racine.appendChild(zone);
    if (filtre === 'signalements') {
      api('admin_signalements', null, 'GET').then(function (r) {
        if (!r.ok) { zone.appendChild(avis(r.message, true)); return; }
        var MOT = { inapproprie: 'Contenu choquant ou inapproprié', arnaque: 'Arnaque ou fausse annonce', droits: 'Droits d’auteur', personne: 'Atteinte à une personne', autre: 'Autre' };
        if (!r.signalements.length) zone.appendChild(h('div', { style: S.carte }, [h('p', { style: 'margin:0', text: 'Aucun signalement.' })]));
        r.signalements.forEach(function (x) {
          zone.appendChild(h('article', { style: S.carte + ';padding:16px 18px;display:flex;flex-direction:column;gap:8px;opacity:' + (x.traite ? '.55' : '1') }, [
            h('b', { text: (x.traite ? '✓ ' : '⚑ ') + (MOT[x.motif] || x.motif) + ' — ' + (x.titre || '') }),
            h('span', { style: 'font-size:13px;color:var(--color-light-gray)', text: dateFr(x.date) + (x.email ? ' · ' + x.email : '') }),
            x.message ? h('p', { style: 'margin:0;font-size:14px;white-space:pre-line', text: x.message }) : null,
            h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [
              x.page ? h('a', { href: x.page, target: '_blank', style: S.contour, text: 'Voir la page' }) : null,
              x.traite ? null : h('button', { type: 'button', style: S.contour, text: 'Marquer comme traité', on: { click: function () { api('admin_signalement_traite', { date: x.date }).then(function () { ecranAdmin(); }); } } })])]));
        });
      });
      return;
    }
    api('admin_liste', null, 'GET').then(function (r) {
      if (!r.ok) { zone.appendChild(avis(r.message, true)); return; }
      var l = r.publications.filter(function (p) { return filtre === 'tout' || (filtre === 'paiement' ? p.paiement === 'a_verifier' : p.statut === filtre); });
      zone.appendChild(h('p', { style: 'margin:0 0 4px;color:var(--color-light-gray);font-size:13px', text: l.length + ' publication(s) · ' + r.comptes + ' compte(s) créateur' }));
      if (!l.length) zone.appendChild(h('div', { style: S.carte }, [h('p', { style: 'margin:0', text: 'Rien à afficher ici.' })]));
      l.forEach(function (p) {
        function act(t, data, conf) { return h('button', { type: 'button', style: S.contour, text: t, on: { click: function () { if (conf && !confirm(conf)) return; data.id = p.id; api('admin_statut', data).then(function (x) { if (!x.ok) alert(x.message); ecranAdmin(); }); } } }); }
        zone.appendChild(carteItem(p, [
          h('a', { href: 'publication.html?id=' + encodeURIComponent(p.id), target: '_blank', style: S.contour, text: 'Voir' }),
          p.lien ? h('a', { href: p.lien, target: '_blank', rel: 'noopener noreferrer', style: S.contour, text: 'Lien' }) : null,
          p.statut !== 'en_ligne' ? act('✓ Mettre en ligne', { statut: 'en_ligne' }) : act('Retirer du site', { statut: 'retire' }, 'Retirer cette publication du site ?'),
          p.statut === 'en_attente' ? act('Refuser', { statut: 'refuse' }, 'Refuser ? Le créateur recevra un e-mail.') : null,
          p.paiement === 'a_verifier' ? act('Marquer payé', { paiement: 'paye' }) : null,
          p.statut === 'en_ligne' ? (p.mise_en_avant && p.mise_en_avant > new Date().toISOString() ? act('Arrêter la mise en avant', { mise_en_avant: '0' }) : act('★ Mettre en avant 7 jours', { mise_en_avant: '7' })) : null,
          h('button', { type: 'button', style: S.contour + ';border-color:var(--color-live)', text: 'Supprimer', on: { click: function () { if (!confirm('Supprimer définitivement ?')) return; api('supprimer', { id: p.id }).then(function () { ecranAdmin(); }); } } })]));
      });
    });
  }

  function demarrer() {
    racine.textContent = ''; racine.appendChild(h('p', { style: 'color:var(--color-light-gray)', text: 'Chargement…' }));
    api('moi', null, 'GET').then(function (r) {
      if (!r.ok || !r.connecte) { try { localStorage.removeItem('ncv_connecte'); } catch (e) {} return ecranConnexion(); }
      etat.moi = r; etat.types = r.types || {}; try { localStorage.setItem('ncv_connecte', '1'); } catch (e) {}
      if (MODE === 'admin') ecranAdmin(); else ecranCreateur();
    });
  }
  demarrer();
})();
