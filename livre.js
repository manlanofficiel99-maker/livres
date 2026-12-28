const $ = id => document.getElementById(id), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Barre d'achat : visible seulement quand le bouton principal et le pied de page sont hors de l'écran */
const barre = $('barre'), vus = new Map();
const oeil = new IntersectionObserver(l => { for (const e of l) vus.set(e.target, e.isIntersecting); barre.hidden = [...vus.values()].some(Boolean); });
for (const e of [$('bouton-achat'), $('contact')]) oeil.observe(e);

/* Livre en 3D : on le tourne avec le doigt, la souris ou les boutons */
const plateau = $('plateau'), volume = $('volume'), vues = [...document.querySelectorAll('[data-vue]')], ANGLES = { face: -28, tranche: 58, dos: 165 };
const flotte = plateau.querySelector('.flotte');
const calmeLivre = () => { // le livre cesse de flotter en douceur dès qu'on le prend
  if (plateau.classList.contains('touche')) return; plateau.classList.add('touche'); flotte.style.transform = getComputedStyle(flotte).transform; flotte.style.animation = 'none'; flotte.offsetWidth; flotte.style.transition = 'transform .9s cubic-bezier(.2,.75,.2,1)'; flotte.style.transform = 'none';
  for (const v of ['--px', '--py', '--ps']) volume.style.setProperty(v, '0deg');
};
let ry = ANGLES.face, rx = 4, prise = null, vitesse = 0;
const pose = () => { volume.style.setProperty('--ry', ry + 'deg'); volume.style.setProperty('--rx', rx + 'deg'); };
const marque = v => { for (const b of vues) b.setAttribute('aria-pressed', b.dataset.vue === v); };
const proche = () => { const n = ((ry % 360) + 540) % 360 - 180; return Math.abs(n) < 45 ? 'face' : n >= 45 && n < 100 ? 'tranche' : Math.abs(n) > 125 ? 'dos' : ''; };
for (const b of vues) b.addEventListener('click', () => {
  calmeLivre(); const cible = ANGLES[b.dataset.vue]; ry = cible + 360 * Math.round((ry - cible) / 360); rx = 4; pose(); marque(b.dataset.vue);
});
plateau.addEventListener('pointerdown', e => { prise = { x: e.clientX, y: e.clientY }; vitesse = 0; calmeLivre(); plateau.classList.add('tient'); plateau.setPointerCapture(e.pointerId); });
plateau.addEventListener('pointermove', e => {
  if (!prise) return; vitesse = (e.clientX - prise.x) * .55; ry += vitesse; rx = Math.max(-18, Math.min(22, rx - (e.clientY - prise.y) * .2)); prise = { x: e.clientX, y: e.clientY }; pose(); marque(proche());
});
const lache = () => { if (!prise) return; prise = null; plateau.classList.remove('tient'); if (!calme) ry += Math.max(-60, Math.min(60, vitesse * 7)); pose(); marque(proche()); };
plateau.addEventListener('pointerup', lache); plateau.addEventListener('pointercancel', lache);

/* Pages à feuilleter : la bande, puis le lecteur en grand */
const bande = $('bande');
if (bande) {
  const liens = [...bande.querySelectorAll('a')], pas = () => liens[1].offsetLeft - liens[0].offsetLeft;
  const fin = () => { $('recule').disabled = bande.scrollLeft < 8; $('avance').disabled = bande.scrollLeft > bande.scrollWidth - bande.clientWidth - 8; };
  const glisse = s => bande.scrollBy({ left: s * pas(), behavior: calme ? 'auto' : 'smooth' });
  $('recule').addEventListener('click', () => glisse(-1)); $('avance').addEventListener('click', () => glisse(1));
  bande.addEventListener('scroll', fin, { passive: true }); addEventListener('resize', fin); fin();

  const lecteur = $('lecteur'), feuille = $('feuille'), page = $('page'); let n = 0, depart = null;
  const montre = (k, sens = 0) => {
    if (k < 0 || k >= liens.length) return;
    feuille.querySelectorAll('.part,.revient').forEach(x => x.remove()); feuille.classList.remove('grand'); feuille.scrollTo(0, 0);
    if (sens && !calme) {
      const c = new Image(992, 1403); c.alt = ''; c.className = sens > 0 ? 'part' : 'revient'; c.src = sens > 0 ? page.src : liens[k].href;
      const suite = () => { c.remove(); if (sens < 0 && n === k) page.src = liens[k].href; }; c.addEventListener('animationend', suite); feuille.append(c);
    }
    n = k; if (sens >= 0 || calme) page.src = liens[k].href;
    const l = liens[k].textContent.trim(); page.alt = l + '. Extrait du livre.'; $('legende').textContent = l; $('compte').textContent = `${k + 1} / ${liens.length}`; $('prec').disabled = !k; $('suiv').disabled = k === liens.length - 1;
    if (liens[k + 1]) new Image().src = liens[k + 1].href;
  };
  const ouvre = k => { montre(k); lecteur.showModal(); };
  liens.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); ouvre(k); }));
  $('ouvrir-lecteur').addEventListener('click', e => { // la couverture s'ouvre, puis le lecteur arrive
    e.preventDefault(); if (calme) return ouvre(0); if (volume.classList.contains('ouvert')) return;
    calmeLivre(); ry = 360 * Math.round((ry + 5) / 360) - 5; rx = 4; pose(); marque('face'); volume.classList.add('ouvert'); setTimeout(() => ouvre(0), 850);
  });
  lecteur.addEventListener('close', () => volume.classList.remove('ouvert'));
  $('suiv').addEventListener('click', () => montre(n + 1, 1)); $('prec').addEventListener('click', () => montre(n - 1, -1)); $('fermer').addEventListener('click', () => lecteur.close());
  lecteur.addEventListener('keydown', e => { if (e.key === 'ArrowRight') montre(n + 1, 1); else if (e.key === 'ArrowLeft') montre(n - 1, -1); });
  // Balayer pour tourner la page, toucher pour agrandir
  feuille.addEventListener('touchstart', e => { depart = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  feuille.addEventListener('touchend', e => { if (depart === null || feuille.classList.contains('grand')) return; const d = e.changedTouches[0].clientX - depart; depart = null; if (Math.abs(d) > 45) montre(n + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); });
  feuille.addEventListener('click', () => { if (feuille.querySelector('.part,.revient')) return; feuille.classList.toggle('grand'); feuille.scrollTo(0, 0); });
}

/* Mouvement lié au défilement. Sans JavaScript ou avec « animations réduites », tout est affiché normalement. */
if (!calme) {
  document.documentElement.classList.add('anime');
  const vue = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('vu'); vue.unobserve(e.target); if (e.target === bande) setTimeout(() => bande.classList.add('pose'), 1300); } }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.bloc h2, .choc h2, .lignes > div, .pages, .etapes li, .signature').forEach(e => vue.observe(e));

  const borne = v => Math.max(0, Math.min(1, v)), libre = () => !plateau.classList.contains('touche');
  const scene = document.querySelector('.scene');
  new IntersectionObserver(([e]) => scene.classList.toggle('loin', !e.isIntersecting)).observe(scene);
  scene.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !libre()) return; const c = scene.getBoundingClientRect(); volume.style.setProperty('--py', ((e.clientX - c.left) / c.width - .5) * 36 + 'deg'); volume.style.setProperty('--px', ((e.clientY - c.top) / c.height - .5) * -16 + 'deg'); });
  scene.addEventListener('pointerleave', () => { if (libre()) { volume.style.setProperty('--py', '0deg'); volume.style.setProperty('--px', '0deg'); } });

  const regle = $('regle'), fiche = $('fiche-anime'), cv = $('cv-anime'), zone = regle || (fiche || cv).closest('section'); let dessine;
  if (regle) {
    const crans = [...$('crans').children], piste = regle.querySelector('.piste'), halo = regle.querySelector('.halo');
    dessine = f => {
      const m = 1 + f * 11, n = Math.round(m); $('repere').setAttribute('transform', `rotate(${-135 + f * 270} 200 200)`); halo.style.setProperty('--lueur', f);
      if ($('mois').textContent === String(n) && dessine.fait) return; dessine.fait = true;
      crans.forEach((c, i) => c.classList.toggle('eteint', i >= n)); $('mois').textContent = n; $('somme').textContent = n * 10 + '\u00a0000\u00a0F'; $('duree').textContent = n === 12 ? 'en un an.' : `en ${n} mois.`;
    };
    dessine.but = () => { const c = piste.getBoundingClientRect(), long = c.height - innerHeight; return borne(long > 100 ? (-c.top / long - .05) / .8 : (innerHeight * .8 - c.top) / (innerHeight * .7)); };
  } else if (fiche) {
    const m = [...fiche.querySelectorAll('.morceau')], hasard = m.map((_, i) => [Math.sin(i * 7.3) * 120, Math.cos(i * 4.1) * 110, Math.sin(i * 3.7) * 70]);
    dessine = f => m.forEach((g, i) => { const u = 1 - borne(f * 1.6 - i * .05), k = u * u * (3 - 2 * u), [x, y, a] = hasard[i]; g.setAttribute('transform', `translate(${x * k} ${y * k}) rotate(${a * k} 200 230)`); });
  } else {
    const cles = [...cv.querySelectorAll('.cle')];
    dessine = f => { const y = 40 + f * 400; $('rayon').setAttribute('transform', `translate(0 ${y})`); $('rayon').setAttribute('opacity', f > .97 ? 0 : 1); for (const c of cles) c.classList.toggle('pas', y < +c.getAttribute('y')); };
  }
  const but = dessine.but || (() => { const c = (fiche || cv).getBoundingClientRect(); return borne((innerHeight * .85 - c.top) / (innerHeight * .65)); });
  // La valeur rattrape le défilement en douceur ; la boucle s'arrête dès qu'elle l'a rejoint
  const large = matchMedia('(min-width: 52.01rem)').matches; let ou = 0, tourne = 0;
  const pas = () => { const b = but(); ou += (b - ou) * .14; if (Math.abs(b - ou) < .001) ou = b; dessine(ou); tourne = ou === b ? 0 : requestAnimationFrame(pas); };
  const suit = () => { if (large && libre() && scrollY < innerHeight) volume.style.setProperty('--ps', scrollY / innerHeight * 60 + 'deg'); if (!tourne) tourne = requestAnimationFrame(pas); };
  addEventListener('scroll', suit, { passive: true }); addEventListener('resize', suit); ou = but(); dessine(ou);
}
