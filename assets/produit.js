/* Fiche produit : galerie, couleurs, tailles, quantité, message de commande */
(function () {
  var D = document, f = D.querySelector('[data-fiche]');
  if (!f) return;
  var nom = f.getAttribute('data-nom'), prix = parseFloat(f.getAttribute('data-prix')) || 0, dev = f.getAttribute('data-devise') || '€';
  var main = f.querySelector('[data-main]'), thumbs = [].slice.call(f.querySelectorAll('[data-thumb]'));
  var etat = { taille: '', couleur: '', qte: 1, vue: 0 };
  var unite = f.getAttribute('data-unite') || 'Taille';

  function vue(i) {
    etat.vue = (i + thumbs.length) % thumbs.length;
    var t = thumbs[etat.vue];
    main.style.background = t.getAttribute('data-bg');
    main.querySelector('svg').style.transform = t.getAttribute('data-tf') || '';
    thumbs.forEach(function (x, k) { x.setAttribute('aria-current', k === etat.vue ? 'true' : 'false'); x.style.borderColor = k === etat.vue ? 'var(--color-magenta)' : 'var(--color-blue)'; });
    var lbl = f.querySelector('[data-compteur]'); if (lbl) lbl.textContent = (etat.vue + 1) + ' / ' + thumbs.length;
    t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  thumbs.forEach(function (t, i) { t.addEventListener('click', function () { vue(i); }); });
  var prev = f.querySelector('[data-prev]'), next = f.querySelector('[data-next]');
  if (prev) prev.addEventListener('click', function () { vue(etat.vue - 1); });
  if (next) next.addEventListener('click', function () { vue(etat.vue + 1); });
  var x0 = null;
  main.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) vue(etat.vue + (dx < 0 ? 1 : -1)); x0 = null; });

  function choix(sel, cle, apres) {
    [].slice.call(f.querySelectorAll(sel)).forEach(function (b) {
      b.addEventListener('click', function () {
        etat[cle] = b.getAttribute('data-val');
        [].slice.call(f.querySelectorAll(sel)).forEach(function (o) { var on = o === b; o.setAttribute('aria-pressed', on ? 'true' : 'false'); o.style.outline = on ? '2px solid var(--color-magenta)' : 'none'; o.style.outlineOffset = '2px'; });
        var out = f.querySelector('[data-choisi="' + cle + '"]'); if (out) out.textContent = etat[cle];
        if (apres) apres(b); maj();
      });
    });
  }
  choix('[data-taille]', 'taille', function () { var h = f.querySelector('[data-aide]'); if (h) h.style.display = 'none'; });
  choix('[data-couleur]', 'couleur', function (b) {
    var c = b.getAttribute('data-c');
    thumbs.forEach(function (t, k) { t.setAttribute('data-bg', 'linear-gradient(' + (135 + k * 40) + 'deg, ' + c + ' 0%, var(--color-navy) ' + (k % 2 ? 90 : 120) + '%)'); t.style.background = t.getAttribute('data-bg'); });
    vue(etat.vue);
  });

  var q = f.querySelector('[data-qte]');
  function setQ(n) { etat.qte = Math.max(1, Math.min(20, n || 1)); q.value = etat.qte; maj(); }
  f.querySelector('[data-moins]').addEventListener('click', function () { setQ(etat.qte - 1); });
  f.querySelector('[data-plus]').addEventListener('click', function () { setQ(etat.qte + 1); });
  q.addEventListener('change', function () { setQ(parseInt(q.value, 10)); });

  function fmt(n) { var s = (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '').replace('.', ','); return dev === '$' ? s + ' $' : s + ' €'; }
  function maj() {
    var tot = f.querySelector('[data-total]'); if (tot) tot.textContent = etat.qte > 1 ? 'Total : ' + fmt(prix * etat.qte) : '';
    var ta = D.querySelector('#contacter textarea[name="message"]');
    if (ta) {
      var bits = [nom];
      if (etat.couleur) bits.push('couleur ' + etat.couleur);
      if (etat.taille) bits.push(unite.toLowerCase() + ' ' + etat.taille);
      bits.push('quantité ' + etat.qte);
      ta.value = 'Bonjour, je souhaite commander : ' + bits.join(', ') + '.';
    }
  }
  var cmd = f.querySelector('[data-commander]');
  cmd.addEventListener('click', function (e) {
    if (f.querySelector('[data-taille]') && !etat.taille) {
      e.preventDefault();
      var h = f.querySelector('[data-aide]'); if (h) { h.style.display = 'block'; h.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    maj();
  });
  vue(0); maj();
})();
