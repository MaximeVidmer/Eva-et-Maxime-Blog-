// On sélectionne tous les éléments qui ont la classe 'fade-in'
const hiddenElements = document.querySelectorAll('.fade-in');

// On crée l'observateur
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        // Si l'élément est visible à l'écran
        if (entry.isIntersecting) {
            // On ajoute la classe 'visible' qui déclenche le CSS
            entry.target.classList.add('visible');
        }
    });
}, {
    threshold: 0.1 // Déclenche quand 10% de l'objet est visible
});

// On demande à l'observateur de surveiller chaque élément
hiddenElements.forEach((el) => observer.observe(el));
/* --- GESTION DU MENU MOBILE --- */
function toggleMenu() {
    const menu = document.getElementById('mobileMenu');
    // Ajoute ou enlève la classe 'active'
    menu.classList.toggle('active');
    
    // Empêcher le scroll de la page quand le menu est ouvert (optionnel mais mieux)
    document.body.classList.toggle('no-scroll');
}

// Petit fallback : tenter de démarrer automatiquement les vidéos muettes si le navigateur le permet
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.fun-video').forEach(v => {
        v.loop = true; // assure la boucle
        const playPromise = v.play();
        if (playPromise !== undefined) {
            playPromise.catch(() => {
                // Autoplay empêché : rien à faire, la vidéo restera muette jusqu'à interaction
            });
        }
    });
});

// --- Marquee interactif : auto-scroll + drag + commandes manuelles ---
(function(){
    const container = document.querySelector('.marquee-container'); if (!container) return;
    const track = container.querySelector('.marquee-track'); if (!track) return;
    const items = Array.from(track.children);
    if (items.length === 0) return;

    // create a seamless loop by cloning the current items once (if not already done)
    if (!track.dataset.infinite) {
        const frag = document.createDocumentFragment();
        items.forEach(node => { frag.appendChild(node.cloneNode(true)); });
        track.appendChild(frag);
        track.dataset.infinite = 'true';
    }

    let halfWidth = track.scrollWidth / 2;
    let gap = parseFloat(getComputedStyle(track).gap) || 20;
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speed = 30; // px per second
    let userInteracted = false;
    let last = null; let rafId = null; let resumeTimer = null;

    function step(ts) {
        if (!last) last = ts;
        const dt = ts - last; last = ts;
        if (!userInteracted && !prefersReduced) {
            container.scrollLeft += speed * (dt/1000);
            // loop seamlessly when passing half (we duplicated the content)
            if (container.scrollLeft >= halfWidth) {
                container.scrollLeft -= halfWidth;
            }
        }
        rafId = requestAnimationFrame(step);
    }
    rafId = requestAnimationFrame(step);

    function userPause() {
        userInteracted = true; if (resumeTimer) clearTimeout(resumeTimer);
        resumeTimer = setTimeout(() => { userInteracted = false; }, 8000);
    }

    // buttons
    const btnPrev = container.querySelector('.marquee-prev');
    const btnNext = container.querySelector('.marquee-next');
    const itemWidthEl = track.querySelector('.scroll-item');
    const itemWidth = (itemWidthEl && itemWidthEl.getBoundingClientRect().width) || 320;

    btnPrev && btnPrev.addEventListener('click', (e) => { e.preventDefault(); userPause(); container.scrollBy({ left: -(itemWidth + gap), behavior: 'smooth' }); });
    btnNext && btnNext.addEventListener('click', (e) => { e.preventDefault(); userPause(); container.scrollBy({ left: (itemWidth + gap), behavior: 'smooth' }); });

    // drag to scroll
    let isDown = false, startX = 0, startScroll = 0;
    container.addEventListener('pointerdown', (e) => {
        isDown = true; container.setPointerCapture(e.pointerId); startX = e.clientX; startScroll = container.scrollLeft; userPause(); container.classList.add('dragging');
    });
    container.addEventListener('pointermove', (e) => { if (!isDown) return; e.preventDefault(); const x = e.clientX; const walk = (x - startX); container.scrollLeft = startScroll - walk; });
    container.addEventListener('pointerup', (e) => { isDown = false; try { container.releasePointerCapture(e.pointerId); } catch(e){} container.classList.remove('dragging'); });
    container.addEventListener('pointerleave', () => { if (isDown) { isDown = false; container.classList.remove('dragging'); } });

    // normalize on scroll: when crossing the halfWidth threshold, adjust to maintain seamless loop for manual scroll
    let isAdjusting = false;
    container.addEventListener('scroll', () => {
        if (isAdjusting) return;
        if (container.scrollLeft >= halfWidth) {
            isAdjusting = true;
            container.scrollLeft -= halfWidth;
            requestAnimationFrame(() => { isAdjusting = false; });
        } else if (container.scrollLeft <= 0) {
            isAdjusting = true;
            container.scrollLeft += halfWidth;
            requestAnimationFrame(() => { isAdjusting = false; });
        }
    });

    // recompute sizes on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            halfWidth = track.scrollWidth / 2;
            gap = parseFloat(getComputedStyle(track).gap) || 20;
        }, 120);
    });

    // show controls on hover (pointer fine)
    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        container.addEventListener('mouseenter', () => container.classList.add('show-controls'));
        container.addEventListener('mouseleave', () => container.classList.remove('show-controls'));
    } else {
        container.classList.add('show-controls');
    }
})();