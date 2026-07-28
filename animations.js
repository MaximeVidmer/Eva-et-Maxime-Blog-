// animations.js
// Animation d'entrée pour la pastille 'carnet' sur le titre
(function(){
    const accent = document.querySelector('.hero-title .accent');
    if (!accent) return;

    // Respecter la préférence de mouvement réduite
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // On démarre dès que le DOM est prêt pour lancer l'animation immédiatement
    window.addEventListener('DOMContentLoaded', () => {
        accent.classList.add('enter');

        // Après l'animation d'entrée, ajoute un pulse subtil (si l'utilisateur n'a pas demandé reduced-motion)
        if (!prefersReduced) {
            const onAnimEnd = (e) => {
                if (e.animationName === 'accent-entry') {
                    accent.classList.add('pulse');
                    accent.removeEventListener('animationend', onAnimEnd);
                }
            };
            accent.addEventListener('animationend', onAnimEnd);
        }
    });
})();

// ---------- Play / Modal control for the "coulisses" video (play-button removed) ----------
(function(){
    const video = document.querySelector('.fun-media .fun-video');
    const container = document.querySelector('.tilted');
    if (!video) return;

    // Ensure preview is muted & loops
    video.muted = true;
    video.loop = true;
    window.addEventListener('load', () => { video.play().catch(()=>{}); });

    // Clicking preview opens modal large view
    function openModal() {
        const modal = document.getElementById('videoModal'); if (!modal) return;
        const modalVideo = modal.querySelector('.modal-video');
        modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('no-scroll');
        try {
            modalVideo.src = video.currentSrc || video.src || modalVideo.src;
            modalVideo.currentTime = Math.max(0, video.currentTime || 0);
            modalVideo.muted = false; modalVideo.play().catch(()=>{});
        } catch(e){}
        // pause preview while watching modal
        video.pause();
    }

    function closeModal() {
        const modal = document.getElementById('videoModal'); if (!modal) return;
        const modalVideo = modal.querySelector('.modal-video'); modalVideo.pause(); modalVideo.src = '';
        modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('no-scroll');
        // resume preview
        video.muted = true; video.play().catch(()=>{});
    }

    video.addEventListener('click', openModal);
    video.setAttribute('tabindex', '0');
    video.addEventListener('keypress', (e) => { if (e.key === 'Enter') openModal(); });

    // Hover preview (muted) for pointer devices
    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        container && container.addEventListener('mouseenter', () => {
            if (!video.classList.contains('is-playing-manual')) {
                video.muted = true;
                video.play().catch(()=>{});
            }
        });
        container && container.addEventListener('mouseleave', () => {
            if (!video.classList.contains('is-playing-manual')) {
                video.pause();
            }
        });
    }

    // modal close controls
    const modal = document.getElementById('videoModal');
    if (modal) {
        const closeBtn = modal.querySelector('.modal-close');
        const backdrop = modal.querySelector('.video-modal-backdrop');
        const modalVideo = modal.querySelector('.modal-video');
        const fsBtn = modal.querySelector('.modal-fullscreen');

        closeBtn && closeBtn.addEventListener('click', closeModal);
        document.addEventListener('click', (e) => {
            if (e.target.closest && e.target.closest('.modal-close')) {
                if (modal.getAttribute('aria-hidden') === 'false') closeModal();
            }
        });
        backdrop && backdrop.addEventListener('click', closeModal);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') closeModal(); });
        fsBtn && fsBtn.addEventListener('click', () => { if (!document.fullscreenElement) { modalVideo.requestFullscreen && modalVideo.requestFullscreen().catch(()=>{}); } else { document.exitFullscreen && document.exitFullscreen().catch(()=>{}); } });
    }

    // mark manual play to avoid hover stopping it
    video.addEventListener('play', () => { if (!video.muted) video.classList.add('is-playing-manual'); });
    video.addEventListener('pause', () => video.classList.remove('is-playing-manual'));
})();

// ---------- Infinite looping horizontal gallery ----------
(function(){
    const sc = document.querySelector('.scroll-container');
    if (!sc) return;

    // collect original items (before cloning)
    const originals = Array.from(sc.querySelectorAll('.scroll-item'));
    if (originals.length === 0) return;

    let gap = parseFloat(getComputedStyle(sc).gap) || 0;
    let itemWidth = originals[0].getBoundingClientRect().width + gap;
    const originalCount = originals.length;

    // Clone items to both ends (once)
    if (!sc.dataset.infinite) {
        const fragStart = document.createDocumentFragment();
        const fragEnd = document.createDocumentFragment();

        originals.forEach(node => {
            const c1 = node.cloneNode(true);
            c1.classList.add('clone');
            fragEnd.appendChild(c1);
            const c2 = node.cloneNode(true);
            c2.classList.add('clone');
            fragStart.appendChild(c2);
        });

        sc.appendChild(fragEnd);
        sc.prepend(fragStart);
        sc.dataset.infinite = 'true';

        // ensure cloned videos autoplay muted
        sc.querySelectorAll('.clone video').forEach(v => {
            v.muted = true;
            v.loop = true;
            v.play().catch(()=>{});
        });

        // set initial scroll to the first original item
        sc.scrollLeft = itemWidth * originalCount;
    }

    // helpers
    const totalOriginalWidth = () => itemWidth * originalCount;

    // normalize on scroll: when reaching either end, jump to the mirrored position
    let isAdjusting = false;
    sc.addEventListener('scroll', () => {
        if (isAdjusting) return;
        const maxScroll = sc.scrollWidth - sc.clientWidth;
        // near start
        if (sc.scrollLeft <= itemWidth * 0.5) {
            isAdjusting = true;
            sc.scrollLeft += totalOriginalWidth();
            requestAnimationFrame(() => { isAdjusting = false; });
        } else if (sc.scrollLeft >= maxScroll - itemWidth * 0.5) {
            isAdjusting = true;
            sc.scrollLeft -= totalOriginalWidth();
            requestAnimationFrame(() => { isAdjusting = false; });
        }
    });

    // wheel -> horizontal
    sc.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) {
            sc.scrollLeft += e.deltaY;
            e.preventDefault();
        }
    }, { passive: false });

    // drag to scroll (pointer events)
    let isDown = false, startX = 0, scrollLeftStart = 0;
    sc.addEventListener('pointerdown', (e) => {
        isDown = true;
        sc.setPointerCapture(e.pointerId);
        sc.classList.add('dragging');
        startX = e.clientX - sc.getBoundingClientRect().left;
        scrollLeftStart = sc.scrollLeft;
    });
    sc.addEventListener('pointermove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.clientX - sc.getBoundingClientRect().left;
        const walk = (x - startX) * 1.5;
        sc.scrollLeft = scrollLeftStart - walk;
    });
    sc.addEventListener('pointerup', (e) => {
        isDown = false;
        sc.classList.remove('dragging');
        try { sc.releasePointerCapture(e.pointerId); } catch(e){}
    });

    // recompute sizes on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            gap = parseFloat(getComputedStyle(sc).gap) || 0;
            const first = sc.querySelector('.scroll-item:not(.clone)');
            if (first) itemWidth = first.getBoundingClientRect().width + gap;
        }, 120);
    });
})();

// ---------- Interactive parallax: images and videos follow pointer slightly ----------
(function(){
    // Respect reduced motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const supportsHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const selector = [
        '.hero-image-container img',
        '.about-image img',
        '.scroll-item img',
        '.scroll-item .scroll-video',
        '.tilted .fun-video',
        '.card-bg'
    ].join(', ');

    const els = Array.from(document.querySelectorAll(selector));
    if (!els.length) return;

    els.forEach(el => {
        el.classList.add('interactive-media');
        let rafId = null;
        const target = { x: 0, y: 0, rot: 0, s: 1 };
        const pos = { x: 0, y: 0, rot: 0, s: 1 };

        function update() {
            pos.x += (target.x - pos.x) * 0.12;
            pos.y += (target.y - pos.y) * 0.12;
            pos.rot += (target.rot - pos.rot) * 0.12;
            pos.s += (target.s - pos.s) * 0.12;
            el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${pos.rot}deg) scale(${pos.s})`;
            if (Math.abs(pos.x - target.x) > 0.1 || Math.abs(pos.y - target.y) > 0.1 || Math.abs(pos.rot - target.rot) > 0.1 || Math.abs(pos.s - target.s) > 0.001) {
                rafId = requestAnimationFrame(update);
            } else {
                rafId = null;
            }
        }

        function onMove(e) {
            // If inside a scroll-container that's being dragged, ignore
            const sc = el.closest('.scroll-container');
            if (sc && sc.classList.contains('dragging')) return;
            const rect = el.getBoundingClientRect();
            const cx = (e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] && e.touches[0].clientX)) || (rect.left + rect.width/2);
            const cy = (e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] && e.touches[0].clientY)) || (rect.top + rect.height/2);
            const relX = (cx - rect.left) / rect.width - 0.5; // -0.5 .. 0.5
            const relY = (cy - rect.top) / rect.height - 0.5;
            // Movement amplitude
            target.x = relX * 12; // px
            target.y = relY * 10;
            target.rot = relX * 3; // deg
            target.s = 1.02;
            if (!rafId) rafId = requestAnimationFrame(update);
        }

        function onLeave() {
            target.x = 0; target.y = 0; target.rot = 0; target.s = 1;
            if (!rafId) rafId = requestAnimationFrame(update);
        }

        if (supportsHover) {
            el.addEventListener('pointerenter', (e) => {
                // start tracking
                el.addEventListener('pointermove', onMove);
                el.addEventListener('pointerleave', onLeave, { once: true });
            });
        } else {
            // touch devices: use touchstart/touchmove
            el.addEventListener('touchstart', onMove, { passive: true });
            el.addEventListener('touchmove', onMove, { passive: true });
            el.addEventListener('touchend', onLeave, { passive: true });
        }
    });
})();