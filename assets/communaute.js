/* NOS CV TV – affiche les publications des créateurs (pages du site, fiche, page créateur) */
(function () {
  var D = document, API = 'createurs/api.php';
  var NOMS = { annonce: 'Service', evenement: 'Événement', histoire: 'Histoire', podcast: 'Podcast', boutique: 'Boutique', video: 'Vidéo', morceau: 'Morceau', clip: 'Clip' };
  var PAGES = { 'services.html': ['annonce'], 'agenda.html': ['evenement'], 'diaspora.html': ['histoire'], 'podcasts.html': ['podcast'], 'boutique.html': ['boutique'], 'replay.html': ['video'], 'musique.html': ['morceau', 'clip'] };
  function h(tag, at, kids) {
    var e = D.createElement(tag);
    if (at) for (var k in at) { var v = at[k]; if (v == null || v === false) continue; if (k === 'style') e.style.cssText = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c == null || c === false) return; e.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); });
    return e;
  }
  function get(params) { return fetch(API + '?' + new URLSearchParams(params), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).catch(function () { return { ok: false }; }); }
  function enAvant(p) { return p.mise_en_avant && p.mise_en_avant > new Date().toISOString(); }
  function vignette(p, ratio) {
    var st = 'display:block;width:100%;aspect-ratio:' + (ratio || '16 / 10') + ';object-fit:cover';
    if (p.photos && p.photos[0]) return h('img', { src: p.photos[0], alt: '', loading: 'lazy', style: st });
    var yt = idYoutube(p.lien);
    if (yt && window.NCVConsent && NCVConsent.externe()) return h('img', { src: 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg', alt: '', loading: 'lazy', style: st });
    return h('span', { 'aria-hidden': 'true', style: 'display:flex;align-items:center;justify-content:center;aspect-ratio:' + (ratio || '16 / 10') + ';background:linear-gradient(135deg,var(--color-magenta),var(--color-purple));font-family:var(--font-title);font-weight:800;font-size:28px', text: (p.createur && p.createur.nom || '?').slice(0, 2).toUpperCase() });
  }
  function idYoutube(u) { var m = (u || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ''; }
  function carte(p) {
    return h('a', { href: 'publication.html?id=' + encodeURIComponent(p.id), class: 'card-h', style: 'position:relative;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;border:1px solid ' + (enAvant(p) ? 'var(--color-magenta)' : 'var(--color-blue)') + ';background:linear-gradient(160deg,var(--color-navy) 0%,var(--color-blue-dark) 100%);color:var(--color-white);text-decoration:none' }, [
      vignette(p),
      enAvant(p) ? h('span', { style: 'position:absolute;left:10px;top:10px;padding:3px 10px;border-radius:999px;background:var(--color-magenta);font-size:12px;font-weight:700', text: '★ À la une' }) : null,
      h('span', { style: 'padding:12px 14px 14px;display:flex;flex-direction:column;gap:4px' }, [
        h('span', { style: 'font-size:12px;font-weight:600;color:var(--color-light-gray)', text: (NOMS[p.type] || '') + (p.ville ? ' · ' + p.ville : '') }),
        h('b', { style: 'font-family:var(--font-title);font-size:15px;line-height:1.3', text: p.titre }),
        h('span', { style: 'font-size:13px;color:var(--color-light-gray)', text: 'par ' + (p.createur && p.createur.nom || '') })])]);
  }
  function grille(items) { return h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:16px' }, items.map(carte)); }

  function pays() {
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var M = { 'Europe/Paris': 'France', 'Europe/Lisbon': 'Portugal', 'Atlantic/Madeira': 'Portugal', 'Atlantic/Azores': 'Portugal', 'Atlantic/Cape_Verde': 'Cabo Verde', 'Europe/Luxembourg': 'Luxembourg', 'Europe/Amsterdam': 'Pays-Bas', 'Europe/Brussels': 'Belgique', 'Europe/Madrid': 'Espagne', 'Europe/Rome': 'Italie', 'Europe/Zurich': 'Suisse', 'Europe/Berlin': 'Allemagne', 'Europe/London': 'Royaume-Uni', 'Europe/Dublin': 'Irlande', 'Europe/Stockholm': 'Suède', 'Europe/Oslo': 'Norvège', 'Europe/Copenhagen': 'Danemark', 'Europe/Vienna': 'Autriche', 'America/Sao_Paulo': 'Brésil', 'Africa/Dakar': 'Sénégal', 'Africa/Bissau': 'Guinée-Bissau', 'Africa/Sao_Tome': 'São Tomé-et-Príncipe', 'Africa/Luanda': 'Angola', 'Africa/Maputo': 'Mozambique', 'America/Toronto': 'Canada', 'America/Montreal': 'Canada', 'America/Vancouver': 'Canada' };
    if (M[tz]) return M[tz];
    if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota)/.test(tz) || tz === 'Pacific/Honolulu') return 'États-Unis';
    return 'Autre';
  }
  function stat(id, ev) { try { var b = new URLSearchParams({ id: id, ev: ev, pays: pays() }); fetch(API + '?action=stat', { method: 'POST', headers: { 'X-NCV': '1' }, body: b, credentials: 'same-origin', keepalive: true }); } catch (e) {} }
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  // 1. Pages de rubrique : section « De la communauté »
  if (PAGES[page]) {
    get({ action: 'public', types: PAGES[page].join(',') }).then(function (r) {
      if (!r.ok || !r.publications || !r.publications.length) return;
      var main = D.querySelector('main'); if (!main) return;
      var sec = h('section', { style: 'max-width:1440px;margin:0 auto;padding:36px 24px 8px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px' }, [
        h('div', { style: 'display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap' }, [
          h('h2', { style: 'margin:0;font-family:var(--font-title);font-weight:700;font-size:24px', text: 'Publié par la communauté' }),
          h('a', { href: 'espace-createur.html', style: 'font-size:14px;font-weight:600', text: 'Publier à mon tour →' })]),
        grille(r.publications.slice(0, 12))]);
      var hero = main.querySelector('section');
      if (hero && hero.nextSibling) main.insertBefore(sec, hero.nextSibling); else main.appendChild(sec);
    });
  }

  // 2. Fiche d'une publication
  var fiche = D.getElementById('fiche-publication');
  if (fiche) {
    var id = new URLSearchParams(location.search).get('id') || '';
    get({ action: 'item', id: id }).then(function (r) {
      fiche.textContent = '';
      if (!r.ok) { fiche.appendChild(h('p', { style: 'font-size:17px', text: r.message || 'Publication introuvable.' })); return; }
      var p = r.publication, c = p.createur || {};
      D.title = 'NOS CV TV – ' + p.titre;
      var bc = D.getElementById('fil-titre'); if (bc) bc.textContent = p.titre;
      var yt = idYoutube(p.lien), media;
      function lecteur() { return h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + yt, title: p.titre, allow: 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen', allowfullscreen: 'true', loading: 'lazy', style: 'position:absolute;inset:0;width:100%;height:100%;border:0' }); }
      if (yt) {
        media = h('div', { style: 'position:relative;aspect-ratio:16 / 9;border-radius:14px;overflow:hidden;border:1px solid var(--color-blue);background:linear-gradient(135deg,var(--color-navy),var(--color-purple))' });
        if (window.NCVConsent && !NCVConsent.externe()) {
          var bloc = h('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center' }, [
            h('p', { style: 'margin:0;max-width:420px;font-size:14px;line-height:1.5', text: 'Cette vidéo est hébergée sur YouTube, qui peut déposer des cookies. Acceptez les contenus externes pour la regarder ici.' })]);
          var bt = h('button', { type: 'button', style: 'height:44px;padding:0 20px;border-radius:999px;border:0;background:var(--color-magenta);color:var(--color-white);font:inherit;font-weight:700;cursor:pointer', text: '▶ Afficher la vidéo' });
          bt.addEventListener('click', function () { NCVConsent.demander(function (ok) { if (ok) { media.textContent = ''; media.appendChild(lecteur()); } }); });
          bloc.appendChild(bt); media.appendChild(bloc);
        } else media.appendChild(lecteur());
      }
      var photos = p.photos || [];
      var grande = photos.length ? h('img', { src: photos[0], alt: p.titre, style: 'display:block;width:100%;aspect-ratio:4 / 3;object-fit:cover;border-radius:14px;border:1px solid var(--color-blue)' }) : null;
      var mini = photos.length > 1 ? h('div', { style: 'display:flex;gap:8px;overflow-x:auto' }, photos.map(function (src, i) {
        var b = h('button', { type: 'button', 'aria-label': 'Photo ' + (i + 1), style: 'flex:none;width:84px;aspect-ratio:4 / 3;padding:0;border-radius:8px;overflow:hidden;border:2px solid ' + (i ? 'var(--color-blue)' : 'var(--color-magenta)') + ';background:none;cursor:pointer' }, [h('img', { src: src, alt: '', style: 'width:100%;height:100%;object-fit:cover;display:block' })]);
        b.addEventListener('click', function () { grande.src = src; [].forEach.call(mini.children, function (x) { x.style.borderColor = x === b ? 'var(--color-magenta)' : 'var(--color-blue)'; }); });
        return b;
      })) : null;
      var infos = [];
      if (p.date) infos.push(['Date', new Date(p.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })]);
      if (p.ville) infos.push(['Lieu', p.ville]);
      if (p.prix_affiche) infos.push(['Prix', p.prix_affiche]);
      var contact = [];
      if (p.telephone) contact.push(h('a', { href: 'tel:' + p.telephone.replace(/[^\d+]/g, ''), style: 'display:inline-flex;align-items:center;height:46px;padding:0 20px;border-radius:999px;background:var(--color-magenta);color:var(--color-white);font-weight:700', text: '📞 ' + p.telephone }));
      if (p.contact_email) contact.push(h('a', { href: 'mailto:' + p.contact_email, style: 'display:inline-flex;align-items:center;height:46px;padding:0 20px;border-radius:999px;border:1px solid var(--color-magenta);color:var(--color-white);font-weight:700', text: '✉ Écrire' }));
      if (p.lien && !yt) contact.push(h('a', { href: p.lien, target: '_blank', rel: 'noopener noreferrer nofollow', style: 'display:inline-flex;align-items:center;height:46px;padding:0 20px;border-radius:999px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font-weight:700', text: ['morceau', 'clip', 'podcast', 'video'].indexOf(p.type) > -1 ? '▶ Écouter / regarder' : 'Voir le lien' }));
      var item = { href: 'publication.html?id=' + p.id, title: p.titre, img: (p.photos && p.photos[0]) || '', type: NOMS[p.type] || 'Publication' };
      var coeur = h('button', { type: 'button', 'data-act': 'liste', 'data-heart': '', 'data-item': JSON.stringify(item), 'aria-label': 'Ajouter à ma liste', style: 'align-self:flex-start;width:46px;height:46px;border-radius:999px;border:1px solid var(--color-magenta);background:transparent;color:var(--color-white);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:20px', text: '♡' });
      fiche.appendChild(h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:32px;align-items:start' }, [
        h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, [media || grande || vignette(p, '4 / 3'), media ? grande : null, mini]),
        h('div', { style: 'display:flex;flex-direction:column;gap:14px' }, [
          h('span', { style: 'align-self:flex-start;padding:4px 12px;border-radius:999px;border:1px solid var(--color-magenta);font-size:13px;font-weight:600', text: NOMS[p.type] || '' }),
          h('h1', { style: 'margin:0;font-family:var(--font-title);font-weight:800;font-size:34px;line-height:1.15', text: p.titre }),
          c.slug ? h('a', { href: 'createur.html?u=' + encodeURIComponent(c.slug), style: 'font-size:15px;font-weight:600;color:var(--color-light-gray)', text: 'par ' + c.nom + ' →' }) : null,
          infos.length ? h('dl', { style: 'margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:15px' }, [].concat.apply([], infos.map(function (x) { return [h('dt', { style: 'font-weight:700', text: x[0] }), h('dd', { style: 'margin:0;color:var(--color-light-gray)', text: x[1] })]; }))) : null,
          h('p', { style: 'margin:0;font-size:16px;line-height:1.7;white-space:pre-line;color:var(--color-light-gray)', text: p.description }),
          contact.length ? h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, contact) : null,
          coeur])]));
      try { var cle = 'ncv_vu_' + p.id; if (!sessionStorage.getItem(cle)) { sessionStorage.setItem(cle, '1'); stat(p.id, 'vue'); } } catch (e) { stat(p.id, 'vue'); }
      contact.forEach(function (a) { a.addEventListener('click', function () { stat(p.id, 'clic'); }); });
      if (media && yt) media.addEventListener('click', function () { stat(p.id, 'clic'); }, true);
      coeur.addEventListener('click', function () { setTimeout(function () { var l = []; try { l = JSON.parse(localStorage.getItem('noscv_liste') || '[]'); } catch (e) {} stat(p.id, l.some(function (x) { return x.href === item.href; }) ? 'favori' : 'defavori'); }, 50); });
      if (D.__noscvPaint) D.__noscvPaint();
    });
  }

  function reseaux(R) {
    var N = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', site: 'Site internet' }, l = Object.keys(N).filter(function (k) { return R[k]; });
    if (!l.length) return null;
    return h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px' }, l.map(function (k) { return h('a', { href: R[k], target: '_blank', rel: 'noopener noreferrer nofollow', style: 'display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font-size:13px;font-weight:600', text: N[k] }); }));
  }
  function boutonSuivre(slug, suivi, connecte) {
    var b = h('button', { type: 'button', style: 'flex:none;height:46px;padding:0 24px;border-radius:999px;font:inherit;font-weight:700;font-size:15px;cursor:pointer;color:var(--color-white);border:1px solid var(--color-magenta);background:' + (suivi ? 'transparent' : 'var(--color-magenta)'), text: suivi ? '✓ Suivi' : '+ Suivre' });
    b.addEventListener('click', function () {
      if (!connecte) { location.href = 'espace-createur.html'; return; }
      fetch(API + '?action=suivre', { method: 'POST', credentials: 'same-origin', headers: { 'X-NCV': '1' }, body: new URLSearchParams({ slug: slug }) }).then(function (r) { return r.json(); }).then(function (r) {
        if (!r.ok) return; b.textContent = r.suivi ? '✓ Suivi' : '+ Suivre'; b.style.background = r.suivi ? 'transparent' : 'var(--color-magenta)';
      });
    });
    return b;
  }
  // 3. Page publique d'un créateur
  var pc = D.getElementById('page-createur');
  if (pc) {
    var u = new URLSearchParams(location.search).get('u') || '';
    get({ action: 'public', u: u }).then(function (r) {
      pc.textContent = '';
      if (!r.ok || !r.createur) { pc.appendChild(h('p', { style: 'font-size:17px', text: 'Ce créateur est introuvable.' })); return; }
      var c = r.createur; D.title = 'NOS CV TV – ' + c.nom;
      var bc = D.getElementById('fil-titre'); if (bc) bc.textContent = c.nom;
      pc.appendChild(h('div', { style: 'display:flex;gap:20px;align-items:center;flex-wrap:wrap;margin-bottom:28px' }, [
        c.photo ? h('img', { src: c.photo, alt: c.nom, style: 'flex:none;width:96px;height:96px;border-radius:999px;border:3px solid var(--color-magenta);object-fit:cover' }) : h('span', { 'aria-hidden': 'true', style: 'flex:none;width:96px;height:96px;border-radius:999px;border:3px solid var(--color-magenta);background:var(--color-navy);display:flex;align-items:center;justify-content:center;font-family:var(--font-title);font-weight:800;font-size:32px', text: c.nom.slice(0, 2).toUpperCase() }),
        h('div', { style: 'display:flex;flex-direction:column;gap:6px;min-width:0;flex:1 1 260px' }, [
          h('h1', { style: 'margin:0;font-family:var(--font-title);font-weight:800;font-size:36px', text: c.nom }),
          c.ville ? h('span', { style: 'color:var(--color-light-gray)', text: c.ville }) : null,
          c.bio ? h('p', { style: 'margin:4px 0 0;line-height:1.6;max-width:760px;white-space:pre-line', text: c.bio }) : null,
          reseaux(c.reseaux || {})]), boutonSuivre(c.slug, r.suivi, r.connecte)]));
      pc.appendChild(h('h2', { style: 'margin:0 0 14px;font-family:var(--font-title);font-size:22px', text: 'Publications (' + r.publications.length + ')' }));
      pc.appendChild(r.publications.length ? grille(r.publications) : h('p', { style: 'color:var(--color-light-gray)', text: 'Rien de publié pour le moment.' }));
    });
  }
})();
