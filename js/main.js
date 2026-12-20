'use strict';

/* ==========================================================
   main.js — скрипты сайта «Системы газовой автоматики» (главная и внутренние страницы)
   1. Бургер-меню с затемнением (overlay)
   2. Тёмная тема (выбор хранится в localStorage)
   3. Слайдер: автопрокрутка, кнопки, точки, свайп/перетаскивание
   4. Анимация появления блоков при скролле (IntersectionObserver)
   5. Ленивая загрузка изображений (Lazy Loading)
   6. Форма с кастомной валидацией
   ========================================================== */

/* ---------- 1. Бургер-меню ---------- */
(function initMenu() {
    const burger = document.getElementById('burgerBtn');
    const nav = document.getElementById('nav');
    const overlay = document.getElementById('overlay');

    function setMenu(open) {
        nav.classList.toggle('active', open);
        burger.classList.toggle('active', open);
        overlay.classList.toggle('active', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        document.body.style.overflow = open ? 'hidden' : '';
    }

    burger.addEventListener('click', () => setMenu(!nav.classList.contains('active')));
    overlay.addEventListener('click', () => setMenu(false));
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1024) setMenu(false); });

    const searchForm = document.getElementById('searchForm');
    if (searchForm) searchForm.addEventListener('submit', (e) => e.preventDefault());
})();

/* ---------- 2. Тёмная тема ---------- */
(function initTheme() {
    const toggle = document.getElementById('themeToggle');
    const KEY = 'sga-theme';

    function apply(isDark) {
        document.body.classList.toggle('dark', isDark);
        toggle.textContent = isDark ? '☀️' : '🌙';
        toggle.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
    }

    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (err) { /* localStorage недоступен */ }
    apply(saved === 'dark');

    toggle.addEventListener('click', () => {
        const isDark = !document.body.classList.contains('dark');
        apply(isDark);
        try { localStorage.setItem(KEY, isDark ? 'dark' : 'light'); } catch (err) { /* ничего */ }
    });
})();

/* ---------- 3. Слайдер ---------- */
(function initSlider() {
    const slider = document.getElementById('slider');
    if (!slider) return; // на внутренних страницах слайдера нет
    const slides = Array.from(slider.querySelectorAll('.slide'));
    const dotsBox = document.getElementById('dots');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const DELAY = 5000;
    let current = 0;
    let timer = null;

    const dots = slides.map((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'dot';
        dot.setAttribute('aria-label', 'Слайд ' + (i + 1));
        dot.addEventListener('click', () => { goTo(i); restart(); });
        dotsBox.appendChild(dot);
        return dot;
    });

    function update() {
        slides.forEach((s, i) => s.classList.toggle('active', i === current));
        dots.forEach((d, i) => d.classList.toggle('active', i === current));
    }
    function goTo(i) { current = (i + slides.length) % slides.length; update(); }   // бесконечный цикл
    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }
    function start() { stop(); timer = setInterval(next, DELAY); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { start(); }

    prevBtn.addEventListener('click', () => { prev(); restart(); });
    nextBtn.addEventListener('click', () => { next(); restart(); });
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);

    // свайп пальцем и перетаскивание мышью
    let startX = null;
    function dragStart(x) { startX = x; }
    function dragEnd(x) {
        if (startX === null) return;
        const dx = x - startX;
        startX = null;
        if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); restart(); }
    }
    slider.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; dragStart(e.clientX); });
    slider.addEventListener('pointerup', (e) => dragEnd(e.clientX));
    slider.addEventListener('pointercancel', () => { startX = null; });

    update();
    start();
})();

/* ---------- 4. Появление блоков при скролле ---------- */
(function initReveal() {
    const blocks = document.querySelectorAll('.fade-on-scroll');
    if (!('IntersectionObserver' in window)) {
        blocks.forEach((b) => b.classList.add('visible'));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
    blocks.forEach((b, i) => {
        b.style.transitionDelay = (i % 3) * 0.08 + 's';   // лёгкая «волна» для соседних карточек
        observer.observe(b);
    });
})();

/* ---------- 5. Ленивая загрузка изображений ---------- */
(function initLazy() {
    const images = document.querySelectorAll('img.lazy');
    function load(img) {
        img.src = img.dataset.src;
        img.classList.remove('lazy');
    }
    if (!('IntersectionObserver' in window)) {
        images.forEach(load);
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                load(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '200px 0px' });
    images.forEach((img) => observer.observe(img));
})();

/* ---------- 6. Форма и валидация ---------- */
(function initForm() {
    const form = document.getElementById('contactForm');
    if (!form) return; // на внутренних страницах формы нет
    const nameInput = document.getElementById('name');
    const phoneInput = document.getElementById('phone');
    const agree = document.getElementById('agree');
    const nameError = document.getElementById('nameError');
    const phoneError = document.getElementById('phoneError');
    const agreeError = document.getElementById('agreeError');
    const submitBtn = document.getElementById('submitBtn');
    const status = document.getElementById('formStatus');

    function setError(input, box, message) {
        box.textContent = message;
        if (input.type !== 'checkbox') input.classList.toggle('invalid', Boolean(message));
        return !message;
    }

    function validateName() {
        const v = nameInput.value.trim();
        if (v === '') return setError(nameInput, nameError, 'Поле обязательно для заполнения');
        if (v.length < 2) return setError(nameInput, nameError, 'Имя не короче 2 символов');
        return setError(nameInput, nameError, '');
    }

    function validatePhone() {
        const v = phoneInput.value.trim();
        if (v === '') return setError(phoneInput, phoneError, 'Поле обязательно для заполнения');
        const digits = v.replace(/\D/g, '');
        const okChars = /^[+\d\s()-]+$/.test(v);
        if (!okChars || digits.length < 10 || digits.length > 12) {
            return setError(phoneInput, phoneError, 'Введите телефон, например +7 900 123-45-67');
        }
        return setError(phoneInput, phoneError, '');
    }

    function validateAgree() {
        return setError(agree, agreeError, agree.checked ? '' : 'Нужно согласие с политикой конфиденциальности');
    }

    nameInput.addEventListener('blur', validateName);
    phoneInput.addEventListener('blur', validatePhone);
    nameInput.addEventListener('input', () => { if (nameError.textContent) validateName(); });
    phoneInput.addEventListener('input', () => { if (phoneError.textContent) validatePhone(); });
    agree.addEventListener('change', validateAgree);

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        status.innerHTML = '';
        const okName = validateName();
        const okPhone = validatePhone();
        const okAgree = validateAgree();
        if (!(okName && okPhone && okAgree)) return;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
        setTimeout(() => {
            status.innerHTML = '<div class="success">✅ Спасибо! Менеджер свяжется с вами в ближайшее время.</div>';
            form.reset();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Оставить заявку';
        }, 1500);
    });
})();
