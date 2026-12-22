/* NOS CV TV – « Signaler ce contenu » sur les pages de contenu */
(function () {
  var D = document;
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  if (!/^(annonce-|article|boutique-|produit-|chaine-|clip|emission-|evenement-|podcast-|publication\.html|createur\.html)/.test(page)) return;
  var main = D.querySelector('main'); if (!main) return;
  function titre() { var h = D.querySelector('main h1'); return (h ? h.textContent : D.title.replace(/^NOS CV TV – /, '')).trim().slice(0, 160); }
  var barre = D.createElement('div');
  barre.style.cssText = 'max-width:1440px;margin:0 auto;padding:0 24px 28px;box-sizing:border-box;display:flex;justify-content:flex-end';
  var lien = D.createElement('button'); lien.type = 'button';
  lien.style.cssText = 'display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:var(--color-light-gray);font:inherit;font-size:13px;cursor:pointer;text-decoration:underline;padding:6px 0';
  lien.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/></svg>Signaler ce contenu';
  barre.appendChild(lien); main.appendChild(barre);

  lien.addEventListener('click', function () {
    var fond = D.createElement('div');
    fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true'); fond.setAttribute('aria-label', 'Signaler ce contenu');
    fond.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(6,14,47,.75);display:flex;align-items:center;justify-content:center;padding:16px';
    var champ = 'width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid var(--color-blue);background:var(--color-blue-dark);color:var(--color-white);font:inherit;font-size:14px';
    fond.innerHTML = '<form style="width:min(460px,100%);max-height:90vh;overflow:auto;box-sizing:border-box;padding:24px;border-radius:16px;border:1px solid var(--color-blue);background:linear-gradient(160deg,var(--color-navy),var(--color-blue-dark));display:flex;flex-direction:column;gap:14px;color:var(--color-white)">' +
      '<h2 style="margin:0;font-family:var(--font-title);font-size:21px">Signaler ce contenu</h2>' +
      '<p style="margin:0;font-size:13px;color:var(--color-light-gray)" data-t></p>' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">Raison *<select name="motif" required style="' + champ + ';height:44px"><option value="">Choisir…</option><option value="inapproprie">Contenu choquant ou inapproprié</option><option value="arnaque">Arnaque ou fausse annonce</option><option value="droits">Atteinte aux droits d’auteur</option><option value="personne">Atteinte à une personne (vie privée, harcèlement)</option><option value="autre">Autre</option></select></label>' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">Précisions (facultatif)<textarea name="message" rows="3" maxlength="1500" style="' + champ + ';resize:vertical"></textarea></label>' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">Votre e-mail (facultatif, pour vous répondre)<input name="email" type="email" style="' + champ + ';height:44px"></label>' +
      '<p data-msg style="margin:0;font-size:14px" role="status"></p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="submit" style="height:44px;padding:0 20px;border-radius:999px;border:0;background:var(--color-magenta);color:var(--color-white);font:inherit;font-weight:700;cursor:pointer">Envoyer le signalement</button><button type="button" data-fermer style="height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--color-blue);background:transparent;color:var(--color-white);font:inherit;font-weight:600;cursor:pointer">Annuler</button></div></form>';
    fond.querySelector('[data-t]').textContent = '« ' + titre() + ' » — l’équipe NOS CV TV examine chaque signalement.';
    D.body.appendChild(fond);
    var f = fond.querySelector('form'), msg = fond.querySelector('[data-msg]');
    function fermer() { fond.remove(); lien.focus(); }
    fond.querySelector('[data-fermer]').addEventListener('click', fermer);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); });
    D.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { fermer(); D.removeEventListener('keydown', esc); } });
    f.querySelector('select').focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new URLSearchParams();
      fd.append('motif', f.motif.value); fd.append('message', f.message.value); fd.append('email', f.email.value);
      fd.append('page', location.pathname + location.search); fd.append('titre', titre());
      var id = new URLSearchParams(location.search).get('id'); if (id) fd.append('id', id);
      msg.textContent = 'Envoi…';
      fetch('createurs/api.php?action=signaler', { method: 'POST', headers: { 'X-NCV': '1' }, body: fd, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) { msg.textContent = r.message || 'L’envoi n’a pas abouti.'; return; }
          f.innerHTML = '<h2 style="margin:0;font-family:var(--font-title);font-size:21px">Merci !</h2><p style="margin:0;line-height:1.5">Votre signalement a bien été envoyé. L’équipe NOS CV TV va l’examiner rapidement.</p><button type="button" style="align-self:flex-start;height:44px;padding:0 20px;border-radius:999px;border:0;background:var(--color-magenta);color:var(--color-white);font:inherit;font-weight:700;cursor:pointer">Fermer</button>';
          f.querySelector('button').addEventListener('click', fermer);
        })
        .catch(function () { msg.textContent = 'L’envoi n’a pas abouti. Écrivez-nous à contact@noscv-tv.com.'; });
    });
  });
})();
