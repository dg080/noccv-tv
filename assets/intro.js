/* NOS CV TV – générique d'ouverture (une fois par visite) */
(function () {
  var KEY = 'noscvtv-intro-vue';
  try { if (sessionStorage.getItem(KEY)) return; sessionStorage.setItem(KEY, '1'); } catch (e) {}
  try { if (document.referrer && new URL(document.referrer).host === location.host) return; } catch (e) {}
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '#ncv-intro{position:fixed;inset:0;z-index:99999;background:var(--color-background,#060E2F);display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;cursor:pointer}' +
    '#ncv-intro .halo{position:absolute;width:70vmin;height:70vmin;border-radius:50%;background:radial-gradient(circle,rgba(176,0,99,.45) 0%,rgba(24,65,144,.25) 40%,rgba(6,14,47,0) 70%);opacity:0;animation:ncvHalo 3.4s ease-out .2s forwards}' +
    '#ncv-intro .oeil{position:relative;width:min(46vw,300px);opacity:0;transform:scale(.55);filter:drop-shadow(0 0 30px rgba(176,0,99,.55));animation:ncvOeil 1.1s cubic-bezier(.2,.8,.2,1) .25s forwards}' +
    '#ncv-intro .titre{position:relative;margin-top:22px;font-family:var(--font-title,Montserrat,sans-serif);font-weight:800;color:#fff;font-size:clamp(30px,7vw,64px);letter-spacing:.32em;padding-left:.32em;white-space:nowrap}' +
    '#ncv-intro .titre span{display:inline-block;opacity:0;transform:translateY(18px);animation:ncvLettre .55s cubic-bezier(.2,.8,.2,1) forwards}' +
    '#ncv-intro .titre .cv{color:var(--color-magenta,#B00063)}' +
    '#ncv-intro .trait{height:3px;width:0;margin-top:12px;border-radius:3px;background:linear-gradient(90deg,var(--color-blue,#184190),var(--color-magenta,#B00063),var(--color-live,#E50936));animation:ncvTrait .9s ease-out 2s forwards}' +
    '#ncv-intro .devise{margin-top:14px;font-family:var(--font-script,Allura,cursive);color:var(--color-light-gray,#DCD5E3);font-size:clamp(24px,4.4vw,36px);opacity:0;animation:ncvFondu .8s ease-out 2.35s forwards}' +
    '#ncv-intro .passer{position:absolute;right:20px;bottom:20px;font-family:var(--font-text,Poppins,sans-serif);font-size:13px;color:rgba(255,255,255,.6);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:6px 14px;background:transparent;cursor:pointer}' +
    '#ncv-intro.sortie{animation:ncvSortie 1.35s linear forwards;cursor:default}' +
    '#ncv-intro.sortie .scene{transition:transform 1.25s cubic-bezier(.7,0,.84,0)}' +
    '#ncv-intro.sortie .titre,#ncv-intro.sortie .trait,#ncv-intro.sortie .devise,#ncv-intro.sortie .passer{transition:opacity .3s;opacity:0!important}' +
    '#ncv-intro.sortie .halo{transition:opacity .4s;opacity:0!important}' +
    '#ncv-intro .scene{display:flex;flex-direction:column;align-items:center}' +
    '@media (prefers-reduced-motion: reduce){#ncv-intro *{animation:none!important;opacity:1!important;transform:none!important}#ncv-intro .trait{width:min(70vw,420px)}}' +
    '@keyframes ncvHalo{0%{opacity:0;transform:scale(.4)}40%{opacity:1}100%{opacity:.85;transform:scale(1.15)}}' +
    '@keyframes ncvOeil{to{opacity:1;transform:scale(1)}}' +
    '@keyframes ncvLettre{to{opacity:1;transform:none}}' +
    '@keyframes ncvTrait{to{width:min(70vw,420px)}}' +
    '@keyframes ncvFondu{to{opacity:1}}' +
    '@keyframes ncvZoom{to{transform:scale(3.2);opacity:0}}' +
    '@keyframes ncvSortie{0%{opacity:1}72%{opacity:1}100%{opacity:0;visibility:hidden}}';
  document.head.appendChild(css);

  var lettres = 'NOS CV TV'.split('').map(function (c, i) {
    var cls = (i === 4 || i === 5) ? ' class="cv"' : '';
    return c === ' ' ? '<span style="width:.35em"></span>' :
      '<span' + cls + ' style="animation-delay:' + (1.15 + i * 0.07).toFixed(2) + 's">' + c + '</span>';
  }).join('');

  var el = document.createElement('div');
  el.id = 'ncv-intro';
  el.setAttribute('role', 'presentation');
  el.innerHTML =
    '<div class="halo"></div>' +
    '<div class="scene">' +
      '<img class="oeil" src="assets/symbole-anime2.svg" alt="">' +
      '<div class="titre">' + lettres + '</div>' +
      '<div class="trait"></div>' +
      '<div class="devise">Le monde cap-verdien, partout avec vous</div>' +
    '</div>' +
    '<button class="passer" type="button">Passer</button>';

  function monter() {
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    var fini = false;
    function sortir() {
      if (fini) return; fini = true;
      var sc = el.querySelector('.scene'), oe = el.querySelector('.oeil');
      try {
        var r = oe.getBoundingClientRect(), rs = sc.getBoundingClientRect();
        sc.style.transformOrigin = (r.left + r.width * 0.5 - rs.left) + 'px ' + (r.top + r.height * 0.45 - rs.top) + 'px';
        oe.style.animation = 'none'; oe.style.opacity = '1'; oe.style.transform = 'none';
      } catch (e) {}
      el.classList.add('sortie');
      requestAnimationFrame(function () { requestAnimationFrame(function () { sc.style.transform = 'scale(' + (reduit ? 1 : 60) + ')'; }); });
      setTimeout(function () { el.remove(); document.documentElement.style.overflow = ''; }, 1400);
    }
    el.addEventListener('click', sortir);
    setTimeout(sortir, reduit ? 1200 : 4300);
  }
  if (document.body) monter(); else document.addEventListener('DOMContentLoaded', monter);
})();
