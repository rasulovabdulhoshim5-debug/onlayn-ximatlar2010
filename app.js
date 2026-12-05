(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const data = window.SERVICE_DATA;
  const services = Array.isArray(data?.services) ? data.services : [];
  const categories = Array.isArray(data?.categories) ? data.categories : [];
  const categoryMap = new Map(categories.map(category => [category.id, category]));
  const FAVORITES_KEY = 'servio_favorites_v2';
  const RECENT_KEY = 'servio_recent_v1';
  const THEME_KEY = 'servio_theme_v1';
  const state = { category: 'all', query: '', favoritesOnly: false, recentOnly: false, visible: 12, favorites: new Set(), recent: [] };
  const grid = $('#servicesGrid');
  const tabs = $('#categoryTabs');
  const dialog = $('#orderDialog');
  const orderForm = $('#orderForm');
  const formStatus = $('#formStatus');
  let toastTimer;

  function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function loadFavorites() {
    try {
      const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      if (Array.isArray(value)) state.favorites = new Set(value.filter(id => services.some(service => service.id === id)));
    } catch { state.favorites = new Set(); }
  }
  function saveFavorites() {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites])); } catch { /* Saqlash mavjud bo‘lmasa ham katalog ishlayveradi. */ }
    $('#favoriteCount').textContent = state.favorites.size;
  }
  function loadRecent() {
    try { const value = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); if (Array.isArray(value)) state.recent = value.filter(id => services.some(service => service.id === id)).slice(0, 12); } catch { state.recent = []; }
    $('#recentCount').textContent = state.recent.length;
  }
  function saveRecent(id) {
    state.recent = [id, ...state.recent.filter(item => item !== id)].slice(0, 12);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(state.recent)); } catch {}
    $('#recentCount').textContent = state.recent.length;
  }
  function categoryName(id) { return categoryMap.get(id)?.name || 'Boshqa xizmatlar'; }
  function filteredServices() {
    const query = state.query.toLocaleLowerCase('uz').trim();
    return services.filter(service => {
      const matchesCategory = state.category === 'all' || service.category === state.category;
      const matchesFavorite = !state.favoritesOnly || state.favorites.has(service.id);
      const matchesRecent = !state.recentOnly || state.recent.includes(service.id);
      const searchable = [service.name, service.description, categoryName(service.category), ...(service.tags || [])].join(' ').toLocaleLowerCase('uz');
      return service.active !== false && matchesCategory && matchesFavorite && matchesRecent && (!query || searchable.includes(query));
    });
  }
  function renderCategories() {
    const total = services.filter(service => service.active !== false).length;
    const chips = [{ id: 'all', name: 'Barcha yo‘nalishlar', icon: '✳', count: total }, ...categories.map(category => ({ ...category, count: services.filter(service => service.category === category.id && service.active !== false).length }))];
    tabs.innerHTML = chips.map(category => `<button type="button" class="category-chip ${state.category === category.id ? 'active' : ''}" data-category="${escapeHtml(category.id)}"><span>${escapeHtml(category.icon || '◈')}</span>${escapeHtml(category.name)}<b>${category.count}</b></button>`).join('');
  }
  function serviceCard(service, index) {
    const category = categoryName(service.category);
    const favorite = state.favorites.has(service.id);
    return `<article class="service-card" data-service-card="${escapeHtml(service.id)}" style="animation-delay:${Math.min(index % 12, 8) * 35}ms">
      <div class="service-media" data-category="${escapeHtml(service.category)}">
        <img src="${escapeHtml(service.image || '')}" data-local-fallback="/images/${escapeHtml(service.category || 'creative')}.webp" alt="${escapeHtml(service.name)} xizmati" loading="lazy" decoding="async">
        <span class="service-number">${escapeHtml(service.id.toUpperCase())}</span>
        <div class="media-actions"><button class="share-button" type="button" data-share="${escapeHtml(service.id)}" aria-label="Xizmatni ulashish">↗</button><button class="favorite-button ${favorite ? 'active' : ''}" type="button" data-favorite="${escapeHtml(service.id)}" aria-label="${favorite ? 'Tanlanganlardan olib tashlash' : 'Tanlanganlarga qo‘shish'}" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button></div>
        <span class="media-category">${escapeHtml(category)}</span>
      </div>
      <div class="service-content"><span class="service-category-label">${escapeHtml(category)}</span><h4>${escapeHtml(service.name)}</h4><p>${escapeHtml(service.description)}</p>
        <div class="service-card-footer"><span class="service-price">${escapeHtml(service.price || 'Kelishiladi')}</span><button class="service-order" type="button" data-order="${escapeHtml(service.id)}">Buyurtma berish <span>↗</span></button></div>
      </div>
    </article>`;
  }
  function renderServices() {
    const filtered = filteredServices();
    const visible = filtered.slice(0, state.visible);
    grid.innerHTML = visible.length ? visible.map(serviceCard).join('') : `<div class="empty-state"><strong>Xizmat topilmadi</strong>Qidiruv so‘zini o‘zgartiring yoki boshqa kategoriyani tanlang.</div>`;
    $('#resultCount').textContent = filtered.length;
    $('#showingCount').textContent = filtered.length ? `${filtered.length} tadan ${visible.length} tasi ko‘rsatilmoqda` : 'Natija mavjud emas';
    $('#loadMoreButton').classList.toggle('hidden', visible.length >= filtered.length || !filtered.length);
    $('#catalogTitle').textContent = state.favoritesOnly ? 'Tanlangan xizmatlar' : state.recentOnly ? 'Yaqinda ko‘rilgan xizmatlar' : state.category === 'all' ? 'Barcha xizmatlar' : categoryName(state.category);
    $('#allCount').textContent = services.filter(service => service.active !== false).length;
    $('#favoriteCount').textContent = state.favorites.size;
    $('#allServicesButton').classList.toggle('active', !state.favoritesOnly);
    $('#favoritesButton').classList.toggle('active', state.favoritesOnly);
    $('#recentServicesButton').classList.toggle('active', state.recentOnly);
  }
  function openOrder(serviceId) {
    const service = services.find(item => item.id === serviceId);
    if (!service) return;
    saveRecent(serviceId);
    $('#selectedServiceId').value = service.id;
    $('#dialogCategory').textContent = categoryName(service.category).toLocaleUpperCase('uz');
    $('#dialogTitle').textContent = service.name;
    $('#dialogDescription').textContent = service.description;
    $('#dialogImage').style.backgroundImage = service.image ? `linear-gradient(180deg,rgba(0,8,20,.02),rgba(0,12,28,.58)),url("${service.image}"),url("/images/${service.category || 'creative'}.webp")` : `linear-gradient(180deg,rgba(0,8,20,.02),rgba(0,12,28,.58)),url("/images/creative.webp")`;
    const fields = Array.isArray(service.fields) ? service.fields : [];
    $('#dynamicFields').innerHTML = fields.map((field, index) => {
      const fieldName = `serviceField_${index}`;
      const required = field.required ? 'required' : '';
      const placeholder = escapeHtml(field.placeholder || 'Ma’lumot kiriting');
      const label = escapeHtml(field.label || 'Qo‘shimcha ma’lumot');
      const control = field.type === 'textarea'
        ? `<textarea name="${fieldName}" ${required} maxlength="1200" placeholder="${placeholder}" rows="3"></textarea>`
        : `<input name="${fieldName}" ${required} maxlength="240" placeholder="${placeholder}" autocomplete="off">`;
      return `<label class="form-field"><span>${label}${field.required ? ' <i>*</i>' : ''}</span>${control}</label>`;
    }).join('');
    orderForm.reset();
    orderForm.hidden = false;
    $('#orderSuccess').hidden = true;
    $('#selectedServiceId').value = service.id;
    formStatus.textContent = '';
    formStatus.className = 'form-status';
    const submitButton = $('.submit-order', orderForm);
    submitButton.disabled = false;
    submitButton.innerHTML = 'Buyurtmani yuborish <span>↗</span>';
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    document.body.classList.add('dialog-open');
  }
  function closeOrder() {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.body.classList.remove('dialog-open');
  }
  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }
  function applyTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.body.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch {}
    const button = $('#themeToggle');
    if (button) {
      button.querySelector('.theme-label').textContent = next === 'dark' ? 'Tun' : 'Kun';
      button.setAttribute('aria-label', next === 'dark' ? 'Kun rejimiga o‘tish' : 'Tun rejimiga o‘tish');
      button.setAttribute('aria-pressed', String(next === 'light'));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#050914' : '#edf5ff';
  }
  function setupNavigation() {
    const nav = $('#mainNav');
    const links = nav ? $$('[data-nav]', nav) : [];
    const indicator = $('#navIndicator');
    if (!nav || !links.length || !indicator) return;

    const header = nav.closest('.site-header');
    const headerRight = header?.querySelector('.header-right');
    const mobileDock = window.matchMedia('(max-width: 700px)');
    function placeNavigation() {
      if (mobileDock.matches) {
        // Telefonda aynan o‘sha kapsula pastki navigatsiya bo‘lib turadi.
        // Menyu tugmasi/hamburger yo‘q; besh bo‘lim doim ko‘rinadi.
        if (nav.parentElement !== document.body) document.body.appendChild(nav);
        nav.classList.remove('open');
        nav.setAttribute('aria-hidden', 'false');
      } else {
        if (header && nav.parentElement !== header) header.insertBefore(nav, headerRight || null);
        nav.classList.remove('open');
        nav.setAttribute('aria-hidden', 'false');
      }
      scheduleMove(false);
    }

    let frame = 0;
    let manualTarget = null;
    let settleTimer = 0;
    let activeLink = links.find(link => link.classList.contains('active')) || links[0];

    function moveIndicator(link = activeLink, animate = true) {
      if (!link || !nav.isConnected || !link.isConnected) return;
      const navRect = nav.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      if (!navRect.width || !navRect.height || !linkRect.width || !linkRect.height) return;
      indicator.style.width = `${linkRect.width}px`;
      indicator.style.height = `${linkRect.height}px`;
      indicator.style.transform = `translate3d(${linkRect.left - navRect.left}px, ${linkRect.top - navRect.top}px, 0)`;
      indicator.classList.toggle('no-motion', !animate);
      indicator.classList.add('is-positioned');
    }

    function scheduleMove(animate = true) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => moveIndicator(activeLink, animate));
    }

    function setActive(sectionId, animate = true) {
      const next = links.find(link => link.dataset.nav === sectionId) || links[0];
      if (!next) return;
      activeLink = next;
      links.forEach(link => {
        const selected = link === next;
        link.classList.toggle('active', selected);
        if (selected) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      scheduleMove(animate);
    }

    function activeSectionFromScroll() {
      const marker = Math.max(100, Math.min(230, window.innerHeight * 0.3));
      let current = 'top';
      for (const id of ['top', 'catalog', 'how', 'about', 'contact']) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= marker) current = id;
      }
      return current;
    }

    function onScroll() {
      if (manualTarget) return;
      setActive(activeSectionFromScroll(), true);
    }

    function finishManualNavigation() {
      if (!manualTarget) return;
      const target = manualTarget;
      manualTarget = null;
      clearTimeout(settleTimer);
      setActive(target, true);
    }

    links.forEach(link => {
      link.addEventListener('click', () => {
        manualTarget = link.dataset.nav;
        setActive(manualTarget, true);
        clearTimeout(settleTimer);
        settleTimer = window.setTimeout(finishManualNavigation, 1600);
        nav.classList.remove('open');
        nav.setAttribute('aria-hidden', 'false');
      });
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', finishManualNavigation, { passive: true });
    window.addEventListener('resize', () => scheduleMove(false), { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => scheduleMove(false), 120), { passive: true });
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(() => scheduleMove(false));
      observer.observe(nav);
      links.forEach(link => observer.observe(link));
    }
    if (document.fonts?.ready) document.fonts.ready.then(() => scheduleMove(false)).catch(() => {});

    placeNavigation();
    mobileDock.addEventListener?.('change', placeNavigation);
    setActive(activeSectionFromScroll(), false);
  }
  function setupSounds() {
    const button = $('#soundToggle');
    if (!button) return;
    let enabled = true;
    let audioContext = null;
    let lastPlayed = 0;
    try { enabled = localStorage.getItem('servio_ui_sounds') !== 'off'; } catch {}

    function syncButton() {
      button.classList.toggle('muted', !enabled);
      button.setAttribute('aria-pressed', String(enabled));
      button.setAttribute('aria-label', enabled ? 'Tugma tovushlarini o‘chirish' : 'Tugma tovushlarini yoqish');
      button.title = enabled ? 'Tovushlar yoqilgan' : 'Tovushlar o‘chirilgan';
      const label = button.querySelector('.sound-label');
      if (label) label.textContent = enabled ? 'Ovoz yoqilgan' : 'Ovoz o‘chiq';
      const icon = button.querySelector('.sound-glyph');
      if (icon) icon.textContent = enabled ? '♫' : '♪';
    }

    function playTone(kind = 'tap') {
      if (!enabled) return;
      const nowMs = Date.now();
      if (nowMs - lastPlayed < 55) return;
      lastPlayed = nowMs;
      try {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        audioContext ||= new AudioCtor();
        if (audioContext.state === 'suspended') audioContext.resume();
        const now = audioContext.currentTime;
        const base = kind === 'select' ? 610 : kind === 'success' ? 740 : 470;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(base, now);
        oscillator.frequency.exponentialRampToValueAtTime(base * 1.34, now + 0.065);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.026, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.11);
      } catch { /* Audio is optional; the site must work without it. */ }
    }

    button.addEventListener('click', () => {
      enabled = !enabled;
      try { localStorage.setItem('servio_ui_sounds', enabled ? 'on' : 'off'); } catch {}
      syncButton();
      if (enabled) playTone('success');
      showToast(enabled ? 'Tugma tovushlari yoqildi.' : 'Tugma tovushlari o‘chirildi.');
    });

    document.addEventListener('click', event => {
      const control = event.target.closest('button, a.button, .category-chip, .utility-button, .main-nav a');
      if (!control || control === button || control.disabled) return;
      const kind = control.matches('.service-order, .button-primary, .submit-order') ? 'select' : 'tap';
      playTone(kind);
    }, true);

    syncButton();
  }
  function initScrollMotion() {
    const targets = document.querySelectorAll('.hero-copy, .hero-visual, .metrics-strip, .section-heading, .step-card, .about-visual, .about-copy, .contact-inner, .footer-top');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach(node => node.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    targets.forEach(node => { node.classList.add('scroll-reveal'); observer.observe(node); });
  }
  function runIntroSplash() {
    const splash = $('#introSplash');
    if (!splash) return;
    requestAnimationFrame(() => splash.classList.add('is-ready'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 250 : 2050;
    window.setTimeout(() => splash.classList.add('is-hidden'), duration);
    window.setTimeout(() => splash.remove(), duration + 650);
  }
  function setupEvents() {
    let savedTheme = 'dark';
    try { savedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch {}
    applyTheme(savedTheme);
    setupSounds();
    $('#themeToggle').addEventListener('click', () => applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark'));
    setupNavigation();
    initScrollMotion();
    tabs.addEventListener('click', event => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      state.category = button.dataset.category;
      state.favoritesOnly = false;
      state.recentOnly = false;
      state.visible = 12;
      renderCategories(); renderServices();
    });
    $('#serviceSearch').addEventListener('input', event => {
      state.query = event.target.value;
      state.visible = 12;
      renderServices();
    });
    $('#allServicesButton').addEventListener('click', () => {
      state.favoritesOnly = false; state.recentOnly = false; state.category = 'all'; state.visible = 12;
      renderCategories(); renderServices();
    });
    $('#favoritesButton').addEventListener('click', () => {
      state.favoritesOnly = !state.favoritesOnly; state.recentOnly = false; state.category = 'all'; state.visible = 12;
      renderCategories(); renderServices();
      $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#recentServicesButton').addEventListener('click', () => {
      state.recentOnly = !state.recentOnly; state.favoritesOnly = false; state.category = 'all'; state.visible = 12;
      renderCategories(); renderServices();
      $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#loadMoreButton').addEventListener('click', () => { state.visible += 12; renderServices(); });
    grid.addEventListener('click', event => {
      const favoriteButton = event.target.closest('[data-favorite]');
      if (favoriteButton) {
        const id = favoriteButton.dataset.favorite;
        if (state.favorites.has(id)) state.favorites.delete(id); else state.favorites.add(id);
        saveFavorites(); renderServices(); return;
      }
      const shareButton = event.target.closest('[data-share]');
      if (shareButton) {
        const item = services.find(service => service.id === shareButton.dataset.share);
        if (item) {
          const shareData = { title: `${item.name} — SERVIO`, text: item.description, url: `${location.origin}/#catalog` };
          if (navigator.share) navigator.share(shareData).catch(() => {});
          else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`).then(() => showToast('Xizmat havolasi nusxalandi.')).catch(() => showToast('Havolani nusxalash imkoni bo‘lmadi.'));
          else showToast('Ulashish bu qurilmada qo‘llab-quvvatlanmaydi.');
        }
        return;
      }
      const orderButton = event.target.closest('[data-order]');
      if (orderButton) openOrder(orderButton.dataset.order);
    });
    $('#closeDialog').addEventListener('click', closeOrder);
    $('#successClose').addEventListener('click', closeOrder);
    dialog.addEventListener('click', event => { if (event.target === dialog) closeOrder(); });
    dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
    // Navigatsiya telefonlarda pastki kapsulada doim ochiq; hamburger kerak emas.
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); $('#serviceSearch').focus(); $('#catalog').scrollIntoView({ behavior: 'smooth' });
      }
    });
    orderForm.addEventListener('submit', async event => {
      event.preventDefault();
      const service = services.find(item => item.id === $('#selectedServiceId').value);
      if (!service) return;
      const button = $('.submit-order', orderForm);
      const originalText = button.innerHTML;
      button.disabled = true; button.textContent = 'Yuborilmoqda...';
      formStatus.textContent = ''; formStatus.className = 'form-status';
      const formData = new FormData(orderForm);
      const details = (service.fields || []).map((field, index) => {
        const value = String(formData.get(`serviceField_${index}`) || '').trim();
        return value ? `${field.label}: ${value}` : '';
      }).filter(Boolean).join('\n');
      const payload = {
        name: formData.get('name'), phone: formData.get('phone'),
        service: service.name, serviceId: service.id, category: categoryName(service.category),
        details, budget: formData.get('budget'), preferredContact: formData.get('preferredContact')
      };
      try {
        const response = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok || result.telegramSent !== true) throw new Error(result.error || `Telegram'ga yuborilmadi (server ${response.status}).`);
        $('#successOrderId').textContent = `#${result.orderId || 'qabul qilindi'}`;
        $('#successMessage').textContent = 'Barcha ma’lumotlaringiz Telegram operatoriga muvaffaqiyatli yuborildi. Mutaxassis tez orada siz bilan bog‘lanadi.';
        orderForm.hidden = true;
        $('#orderSuccess').hidden = false;
        showToast('✓ Buyurtmangiz Telegram botga yuborildi.');
      } catch (error) {
        orderForm.hidden = false;
        $('#orderSuccess').hidden = true;
        formStatus.className = 'form-status error';
        formStatus.textContent = error.message || 'Buyurtma yuborilmadi. Qayta urinib ko‘ring.';
        button.disabled = false; button.innerHTML = originalText;
      }
    });
  }
  function init() {
    runIntroSplash();
    $('#currentYear').textContent = new Date().getFullYear();
    grid.addEventListener('error', event => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || !image.dataset.localFallback) return;
      const media = image.closest('.service-media');
      if (!image.dataset.localFallbackUsed) {
        image.dataset.localFallbackUsed = '1';
        image.src = image.dataset.localFallback;
        media?.classList.add('image-local');
      } else {
        media?.classList.add('image-failed');
        image.remove();
      }
    }, true);
    if (!services.length) {
      grid.innerHTML = '<div class="empty-state"><strong>Katalog ma’lumotlari yuklanmadi</strong>services.js fayli mavjudligini tekshiring.</div>';
      return;
    }
    loadFavorites(); saveFavorites(); loadRecent(); renderCategories(); renderServices(); setupEvents();
  }
  init();
})();
