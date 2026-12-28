/* Sélecteur de l'accueil : on tourne la molette, le bon livre vient devant */
const poste = document.getElementById('poste'), molette = document.getElementById('molette'), index = molette.querySelector('.index');
const livres = [...poste.querySelectorAll('.rayon a')], boutons = [...poste.querySelectorAll('button')], mots = [...document.querySelectorAll('.cle-titre')], ANGLES = [-70, 0, 70];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let choix = 0, tient = false, horloge = 0;
const tourne = a => index.style.setProperty('--a', a + 'deg');
const choisit = k => {
  choix = k; poste.dataset.choix = k; if (!tient) tourne(ANGLES[k]);
  livres.forEach((l, i) => { const p = (i - k + 3) % 3; l.dataset.place = p; l.tabIndex = p ? -1 : 0; l.setAttribute('aria-hidden', p ? 'true' : 'false'); });
  boutons.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); mots.forEach((m, i) => m.classList.toggle('actif', i === k));
};
const arrete = () => { clearInterval(horloge); horloge = 0; };
boutons.forEach((b, i) => b.addEventListener('click', () => { arrete(); choisit(i); }));
livres.forEach((l, i) => l.addEventListener('click', e => { if (i !== choix) { e.preventDefault(); arrete(); choisit(i); } }));
const angle = e => { const c = molette.getBoundingClientRect(); return Math.max(-100, Math.min(100, Math.atan2(e.clientX - c.left - c.width / 2, c.top + c.height / 2 - e.clientY) * 180 / Math.PI)); };
const suit = e => { if (!tient) return; const a = angle(e), k = a < -35 ? 0 : a > 35 ? 2 : 1; tourne(a); if (k !== choix) choisit(k); };
molette.addEventListener('pointerdown', e => { arrete(); tient = true; molette.classList.add('tient'); molette.setPointerCapture(e.pointerId); suit(e); });
molette.addEventListener('pointermove', suit);
for (const f of ['pointerup', 'pointercancel']) molette.addEventListener(f, () => { tient = false; molette.classList.remove('tient'); tourne(ANGLES[choix]); });
choisit(0);
// Démonstration : un seul tour complet, puis le sélecteur attend le visiteur
if (!calme) { let n = 0; horloge = setInterval(() => { if (document.hidden) return; choisit((choix + 1) % 3); if (++n === 3) arrete(); }, 2600); }
