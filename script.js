(function () {
  'use strict';

  var WA_NUMBER = '6285705061812';
  var WA_PREFIX = '[Demo Kopi Senja \u2014 Alur Developer]';

  var MENU_CATALOG = {
    'es-kopi-senja': { id: 'es-kopi-senja', name: 'Es Kopi Senja', price: 28000 },
    'aren-oat-latte': { id: 'aren-oat-latte', name: 'Aren Oat Latte', price: 34000 },
    'v60-aceh-gayo': { id: 'v60-aceh-gayo', name: 'V60 Aceh Gayo', price: 32000 },
    'butter-croissant': { id: 'butter-croissant', name: 'Butter Croissant', price: 28000 },
    'cold-brew-flores': { id: 'cold-brew-flores', name: 'Cold Brew Flores Bajawa', price: 35000 },
    'kouign-amann': { id: 'kouign-amann', name: 'Kouign-Amann', price: 32000 }
  };

  var cart = new Map();
  var toastTimer = null;
  var toastHideTimer = null;
  var activeOverlay = null;
  var lastFocusedEl = null;
  var overlayCloseTimers = new WeakMap();
  var addBtnTimers = new WeakMap();
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var siteHeader = document.getElementById('site-header');
  var scrollProgressEl = document.getElementById('scroll-progress');

  var cartCountEl = document.getElementById('cart-count');
  var cartOpenBtn = document.getElementById('cart-open-btn');
  var cartDrawer = document.getElementById('cart-drawer');
  var cartEmptyState = document.getElementById('cart-empty-state');
  var cartItemsList = document.getElementById('cart-items-list');
  var cartNoteWrap = document.getElementById('cart-note-wrap');
  var cartNoteInput = document.getElementById('cart-note');
  var cartTotalEl = document.getElementById('cart-total-amount');
  var cartCheckoutBtn = document.getElementById('cart-checkout-btn');
  var cartClearBtn = document.getElementById('cart-clear-btn');

  var mobileNavOpenBtn = document.getElementById('mobile-nav-open');
  var mobileNavDrawer = document.getElementById('mobile-nav-drawer');

  var resModal = document.getElementById('reservation-modal');
  var resForm = document.getElementById('reservation-form');
  var resBranchSelect = document.getElementById('res-branch');
  var resDateInput = document.getElementById('res-date');
  var resTimeInput = document.getElementById('res-time');
  var resGuestsInput = document.getElementById('res-guests');
  var resNameInput = document.getElementById('res-name');
  var resNoteInput = document.getElementById('res-note');

  var toastEl = document.getElementById('toast');

  function formatRupiah(amount) {
    return 'Rp' + Number(amount || 0).toLocaleString('id-ID');
  }

  function showToast(message) {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastHideTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;

    if (prefersReduced) {
      toastEl.classList.add('is-visible');
    } else {
      window.requestAnimationFrame(function () {
        toastEl.classList.add('is-visible');
      });
    }

    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
      toastHideTimer = window.setTimeout(function () {
        toastEl.hidden = true;
      }, prefersReduced ? 0 : 240);
    }, 2400);
  }

  function setDefaultReservationDate() {
    if (!resDateInput || resDateInput.value) return;
    var now = new Date();
    var yyyy = now.getFullYear();
    var mm = String(now.getMonth() + 1).padStart(2, '0');
    var dd = String(now.getDate()).padStart(2, '0');
    resDateInput.value = yyyy + '-' + mm + '-' + dd;
  }

  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message);
  }

  /* ------------------------------------------------------------------------
     Overlays (Mobile Drawer, Cart Drawer, Reservation Modal)
     ------------------------------------------------------------------------ */
  function openOverlay(overlayEl, triggerEl) {
    if (!overlayEl) return;
    var pendingClose = overlayCloseTimers.get(overlayEl);
    if (pendingClose) {
      window.clearTimeout(pendingClose);
      overlayCloseTimers.delete(overlayEl);
    }

    if (activeOverlay && activeOverlay !== overlayEl) {
      closeOverlay(activeOverlay, false, true);
    }
    lastFocusedEl = triggerEl || document.activeElement;
    overlayEl.hidden = false;
    overlayEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    activeOverlay = overlayEl;

    if (prefersReduced) {
      overlayEl.classList.add('is-open');
    } else {
      window.requestAnimationFrame(function () {
        overlayEl.classList.add('is-open');
      });
    }

    if (overlayEl === cartDrawer && cartOpenBtn) {
      cartOpenBtn.setAttribute('aria-expanded', 'true');
    } else if (overlayEl === mobileNavDrawer && mobileNavOpenBtn) {
      mobileNavOpenBtn.setAttribute('aria-expanded', 'true');
    }

    var firstFocusable = overlayEl.querySelector('button:not([disabled]), select, input, a[href], textarea');
    if (firstFocusable) {
      firstFocusable.focus();
    }
  }

  function closeOverlay(overlayEl, restoreFocus, immediate) {
    if (!overlayEl || overlayEl.hidden) return;
    var pendingClose = overlayCloseTimers.get(overlayEl);
    if (pendingClose) {
      window.clearTimeout(pendingClose);
      overlayCloseTimers.delete(overlayEl);
    }

    overlayEl.classList.remove('is-open');
    overlayEl.setAttribute('aria-hidden', 'true');

    if (overlayEl === cartDrawer && cartOpenBtn) {
      cartOpenBtn.setAttribute('aria-expanded', 'false');
    } else if (overlayEl === mobileNavDrawer && mobileNavOpenBtn) {
      mobileNavOpenBtn.setAttribute('aria-expanded', 'false');
    }

    if (activeOverlay === overlayEl) {
      activeOverlay = null;
      document.body.style.overflow = '';
    }

    var delay = prefersReduced || immediate ? 0 : 220;
    if (delay === 0) {
      overlayEl.hidden = true;
    } else {
      var timerId = window.setTimeout(function () {
        overlayCloseTimers.delete(overlayEl);
        if (!overlayEl.classList.contains('is-open')) {
          overlayEl.hidden = true;
        }
      }, delay);
      overlayCloseTimers.set(overlayEl, timerId);
    }

    if (restoreFocus !== false && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target) return;

    var closeTarget = target.closest('[data-close-overlay]');
    if (closeTarget) {
      var targetId = closeTarget.getAttribute('data-close-overlay');
      closeOverlay(document.getElementById(targetId), true);
      return;
    }

    if (target.classList && target.classList.contains('overlay-backdrop') && !target.hidden) {
      closeOverlay(target, true);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && activeOverlay) {
      event.preventDefault();
      closeOverlay(activeOverlay, true);
    }
  });

  /* ------------------------------------------------------------------------
     Menu Category Filter + Gliding Pill Indicator
     ------------------------------------------------------------------------ */
  var menuTabsWrap = document.querySelector('.menu-tabs');
  var menuTabIndicator = document.getElementById('menu-tab-indicator');
  var menuTabs = document.querySelectorAll('.menu-tab');
  var menuCards = document.querySelectorAll('.menu-card');
  var tabGlideTimer = null;

  function animateTabGlide(fromTab, toTab) {
    if (prefersReduced || !menuTabsWrap || !menuTabIndicator || !fromTab || !toTab || fromTab === toTab) {
      return;
    }

    window.clearTimeout(tabGlideTimer);
    menuTabIndicator.style.transition = 'none';
    menuTabIndicator.style.width = fromTab.offsetWidth + 'px';
    menuTabIndicator.style.height = fromTab.offsetHeight + 'px';
    menuTabIndicator.style.transform =
      'translate3d(' + fromTab.offsetLeft + 'px, ' + fromTab.offsetTop + 'px, 0)';
    menuTabsWrap.classList.add('is-gliding');
    void menuTabIndicator.offsetWidth;
    menuTabIndicator.style.transition = '';

    window.requestAnimationFrame(function () {
      menuTabIndicator.style.width = toTab.offsetWidth + 'px';
      menuTabIndicator.style.height = toTab.offsetHeight + 'px';
      menuTabIndicator.style.transform =
        'translate3d(' + toTab.offsetLeft + 'px, ' + toTab.offsetTop + 'px, 0)';
    });

    tabGlideTimer = window.setTimeout(function () {
      menuTabsWrap.classList.remove('is-gliding');
    }, 330);
  }

  menuTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var prevTab = menuTabsWrap ? menuTabsWrap.querySelector('.menu-tab.is-active') : null;
      var filter = tab.getAttribute('data-filter');

      animateTabGlide(prevTab, tab);

      menuTabs.forEach(function (item) {
        var isSelected = item === tab;
        item.classList.toggle('is-active', isSelected);
        item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      });

      var visibleIndex = 0;
      menuCards.forEach(function (card) {
        var category = card.getAttribute('data-category');
        var matches = filter === 'Semua' || category === filter;
        card.classList.remove('is-filter-enter');
        card.style.animationDelay = '';
        card.hidden = !matches;

        if (matches && !prefersReduced) {
          var delayMs = Math.min(visibleIndex * 45, 200);
          visibleIndex += 1;
          void card.offsetWidth;
          card.style.animationDelay = delayMs + 'ms';
          card.classList.add('is-filter-enter');
          window.setTimeout(function () {
            card.classList.remove('is-filter-enter');
            card.style.animationDelay = '';
          }, 360 + delayMs);
        }
      });

      if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
        window.ScrollTrigger.refresh();
      }
    });
  });

  /* ------------------------------------------------------------------------
     Cart Drawer & WA Checkout
     ------------------------------------------------------------------------ */
  function createCartItemRow(item, qty) {
    var li = document.createElement('li');
    li.className = 'cart-item';

    var topRow = document.createElement('div');
    topRow.className = 'cart-item-top';

    var infoWrap = document.createElement('div');
    var titleEl = document.createElement('p');
    titleEl.className = 'cart-item-name';
    titleEl.textContent = item.name;

    var priceEl = document.createElement('p');
    priceEl.className = 'cart-item-price tabular-nums';
    priceEl.textContent = formatRupiah(item.price) + ' x ' + qty;

    infoWrap.appendChild(titleEl);
    infoWrap.appendChild(priceEl);

    var lineSubtotal = document.createElement('strong');
    lineSubtotal.className = 'tabular-nums';
    lineSubtotal.textContent = formatRupiah(item.price * qty);

    topRow.appendChild(infoWrap);
    topRow.appendChild(lineSubtotal);

    var ctrlRow = document.createElement('div');
    ctrlRow.className = 'cart-item-controls';

    var stepper = document.createElement('div');
    stepper.className = 'qty-stepper';

    var decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'qty-btn';
    decBtn.textContent = '-';
    decBtn.setAttribute('aria-label', 'Kurangi jumlah ' + item.name);
    decBtn.addEventListener('click', function () {
      updateCartQuantity(item.id, -1);
    });

    var qtySpan = document.createElement('span');
    qtySpan.className = 'qty-value tabular-nums';
    qtySpan.textContent = String(qty);

    var incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'qty-btn';
    incBtn.textContent = '+';
    incBtn.setAttribute('aria-label', 'Tambah jumlah ' + item.name);
    incBtn.addEventListener('click', function () {
      updateCartQuantity(item.id, 1);
    });

    stepper.appendChild(decBtn);
    stepper.appendChild(qtySpan);
    stepper.appendChild(incBtn);

    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'cart-remove-btn';
    removeBtn.textContent = 'Hapus';
    removeBtn.setAttribute('aria-label', 'Hapus ' + item.name + ' dari keranjang');
    removeBtn.addEventListener('click', function () {
      cart.delete(item.id);
      renderCart();
    });

    ctrlRow.appendChild(stepper);
    ctrlRow.appendChild(removeBtn);

    li.appendChild(topRow);
    li.appendChild(ctrlRow);
    return li;
  }

  function renderCart() {
    var totalCount = 0;
    var totalPrice = 0;

    if (cartItemsList) {
      while (cartItemsList.firstChild) {
        cartItemsList.removeChild(cartItemsList.firstChild);
      }
    }

    cart.forEach(function (qty, id) {
      var item = MENU_CATALOG[id];
      if (!item || qty <= 0) return;
      totalCount += qty;
      totalPrice += item.price * qty;
      if (cartItemsList) {
        cartItemsList.appendChild(createCartItemRow(item, qty));
      }
    });

    if (cartCountEl) {
      cartCountEl.textContent = String(totalCount);
    }
    if (cartTotalEl) {
      cartTotalEl.textContent = formatRupiah(totalPrice);
    }

    var isEmpty = totalCount === 0;
    if (cartEmptyState) cartEmptyState.hidden = !isEmpty;
    if (cartItemsList) cartItemsList.hidden = isEmpty;
    if (cartNoteWrap) cartNoteWrap.hidden = isEmpty;
    if (cartClearBtn) cartClearBtn.hidden = isEmpty;
    if (cartCheckoutBtn) cartCheckoutBtn.disabled = isEmpty;
  }

  function addToCart(id) {
    var item = MENU_CATALOG[id];
    if (!item) return;
    var nextQty = (cart.get(id) || 0) + 1;
    cart.set(id, nextQty);
    renderCart();
    showToast(item.name + ' ditambahkan ke keranjang.');
  }

  function updateCartQuantity(id, delta) {
    var current = cart.get(id) || 0;
    var next = current + delta;
    if (next <= 0) {
      cart.delete(id);
    } else {
      cart.set(id, next);
    }
    renderCart();
  }

  var cartBumpTimer = null;

  function bumpCartButton() {
    if (!cartOpenBtn || prefersReduced) return;
    window.clearTimeout(cartBumpTimer);
    cartOpenBtn.classList.remove('is-bumped');
    void cartOpenBtn.offsetWidth;
    cartOpenBtn.classList.add('is-bumped');
    cartBumpTimer = window.setTimeout(function () {
      cartOpenBtn.classList.remove('is-bumped');
    }, 300);
  }

  function launchCartDot(sourceBtn) {
    if (prefersReduced || !window.gsap || !cartOpenBtn || !sourceBtn) {
      bumpCartButton();
      return;
    }

    var startRect = sourceBtn.getBoundingClientRect();
    var endRect = cartOpenBtn.getBoundingClientRect();
    if (!startRect.width || !endRect.width) {
      bumpCartButton();
      return;
    }

    var startX = startRect.left + startRect.width / 2 - 5;
    var startY = startRect.top + startRect.height / 2 - 5;
    var endX = endRect.left + endRect.width / 2 - 5;
    var endY = endRect.top + endRect.height / 2 - 5;
    var midX = startX + (endX - startX) * 0.45;
    var midY = Math.min(startY, endY) - 28;

    var dot = document.createElement('div');
    dot.className = 'fly-dot';
    dot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot);

    window.gsap.set(dot, { x: startX, y: startY, scale: 1, opacity: 1 });
    window.gsap
      .timeline({
        onComplete: function () {
          if (dot.parentNode) dot.parentNode.removeChild(dot);
          bumpCartButton();
        }
      })
      .to(dot, {
        x: midX,
        y: midY,
        scale: 1.1,
        duration: 0.22,
        ease: 'power2.out'
      })
      .to(dot, {
        x: endX,
        y: endY,
        scale: 0.5,
        opacity: 0.2,
        duration: 0.26,
        ease: 'power2.in'
      });
  }

  function triggerAddMorph(btn) {
    var existingTimer = addBtnTimers.get(btn);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }
    btn.classList.add('is-added');
    var timerId = window.setTimeout(function () {
      btn.classList.remove('is-added');
      addBtnTimers.delete(btn);
    }, 750);
    addBtnTimers.set(btn, timerId);
  }

  document.querySelectorAll('[data-add-cart]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      addToCart(btn.getAttribute('data-add-cart'));
      triggerAddMorph(btn);
      launchCartDot(btn);
    });
  });

  if (cartOpenBtn) {
    cartOpenBtn.addEventListener('click', function () {
      openOverlay(cartDrawer, cartOpenBtn);
    });
  }

  if (cartClearBtn) {
    cartClearBtn.addEventListener('click', function () {
      cart.clear();
      if (cartNoteInput) cartNoteInput.value = '';
      renderCart();
      showToast('Keranjang dikosongkan.');
    });
  }

  if (cartCheckoutBtn) {
    cartCheckoutBtn.addEventListener('click', function () {
      if (cart.size === 0) return;
      var lines = [WA_PREFIX, 'Halo Kopi Senja, saya ingin memesan:'];
      var total = 0;

      cart.forEach(function (qty, id) {
        var item = MENU_CATALOG[id];
        if (!item) return;
        var subtotal = item.price * qty;
        total += subtotal;
        lines.push('- ' + item.name + ' x' + qty + ' (' + formatRupiah(subtotal) + ')');
      });

      lines.push('Total: ' + formatRupiah(total));
      var noteVal = cartNoteInput ? cartNoteInput.value.trim() : '';
      if (noteVal) {
        lines.push('Catatan: ' + noteVal);
      }

      var waUrl = buildWhatsAppUrl(lines.join('\n'));
      cartCheckoutBtn.setAttribute('data-wa-url', waUrl);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Nav & Reservation Modal
     ------------------------------------------------------------------------ */
  if (mobileNavOpenBtn && mobileNavDrawer) {
    mobileNavOpenBtn.addEventListener('click', function () {
      openOverlay(mobileNavDrawer, mobileNavOpenBtn);
    });
  }

  document.querySelectorAll('[data-mobile-nav-link]').forEach(function (link) {
    link.addEventListener('click', function () {
      closeOverlay(mobileNavDrawer, false);
    });
  });

  document.querySelectorAll('[data-open-reservation]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var closeBefore = btn.getAttribute('data-close-before-modal');
      if (closeBefore) {
        closeOverlay(document.getElementById(closeBefore), false);
      }

      var branch = btn.getAttribute('data-open-reservation');
      if (branch && resBranchSelect) {
        resBranchSelect.value = branch;
      }
      setDefaultReservationDate();
      openOverlay(resModal, btn);
    });
  });

  if (resForm) {
    resForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var branch = resBranchSelect ? resBranchSelect.value : 'Kopi Senja Kemang';
      var dateVal = resDateInput ? resDateInput.value : '';
      var timeVal = resTimeInput ? resTimeInput.value : '16:00';
      var guestsVal = resGuestsInput ? resGuestsInput.value : '2';
      var nameVal = resNameInput ? resNameInput.value.trim() : '';
      var noteVal = resNoteInput ? resNoteInput.value.trim() : '';

      var lines = [
        WA_PREFIX,
        'Halo Kopi Senja, saya ingin reservasi meja:',
        '- Cabang: ' + branch,
        '- Nama: ' + nameVal,
        '- Tanggal: ' + dateVal,
        '- Jam: ' + timeVal + ' WIB',
        '- Jumlah Tamu: ' + guestsVal + ' orang'
      ];

      if (noteVal) {
        lines.push('- Catatan: ' + noteVal);
      }

      var waUrl = buildWhatsAppUrl(lines.join('\n'));
      resForm.setAttribute('data-last-wa-url', waUrl);
      window.open(waUrl, '_blank', 'noopener,noreferrer');

      closeOverlay(resModal, true);
      showToast('Draft reservasi untuk ' + branch + ' siap dikirim via WhatsApp.');
      resForm.reset();
      if (resTimeInput) resTimeInput.value = '16:00';
      if (resGuestsInput) resGuestsInput.value = '2';
      setDefaultReservationDate();
    });
  }

  /* ------------------------------------------------------------------------
     Navbar Scroll State, Smooth Anchor Scroll & Header Scroll-Spy
     ------------------------------------------------------------------------ */
  var navLinks = document.querySelectorAll('.desktop-nav .nav-link');
  var scrollTicking = false;

  function syncHeaderScrollState() {
    if (siteHeader) {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    if (scrollProgressEl) {
      var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      var progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      scrollProgressEl.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }
    scrollTicking = false;
  }

  syncHeaderScrollState();
  window.addEventListener(
    'scroll',
    function () {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(syncHeaderScrollState);
    },
    { passive: true }
  );
  window.addEventListener(
    'resize',
    function () {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(syncHeaderScrollState);
    },
    { passive: true }
  );

  document.addEventListener('click', function (event) {
    var anchor = event.target ? event.target.closest('a[href^="#"]') : null;
    if (!anchor) return;
    var hash = anchor.getAttribute('href');
    if (!hash || hash.length < 2) return;
    var targetEl = document.querySelector(hash);
    if (!targetEl) return;

    event.preventDefault();
    targetEl.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start'
    });
  });

  if ('IntersectionObserver' in window && navLinks.length > 0) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var activeId = '#' + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === activeId);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    ['cerita', 'menu', 'ruang', 'cabang'].forEach(function (id) {
      var section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------------
     Desktop Pointer Micro-Interactions (3D Tilt + Sheen & Magnetic Pull)
     ------------------------------------------------------------------------ */
  function attachMagneticPull(el, maxPull) {
    var qX = window.gsap.quickTo(el, 'x', { duration: 0.34, ease: 'power3.out' });
    var qY = window.gsap.quickTo(el, 'y', { duration: 0.34, ease: 'power3.out' });

    el.addEventListener('pointermove', function (event) {
      var rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var relX = (event.clientX - rect.left) / rect.width - 0.5;
      var relY = (event.clientY - rect.top) / rect.height - 0.5;
      qX(relX * 2 * maxPull);
      qY(relY * 2 * maxPull);
    });

    el.addEventListener('pointerleave', function () {
      qX(0);
      qY(0);
    });
  }

  function initPointerInteractions() {
    if (prefersReduced || !window.gsap) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    menuCards.forEach(function (card) {
      window.gsap.set(card, { transformPerspective: 900 });
      var qRX = window.gsap.quickTo(card, 'rotateX', { duration: 0.35, ease: 'power2.out' });
      var qRY = window.gsap.quickTo(card, 'rotateY', { duration: 0.35, ease: 'power2.out' });
      var qLift = window.gsap.quickTo(card, 'y', { duration: 0.3, ease: 'power3.out' });

      card.addEventListener('pointerenter', function () {
        qLift(-4);
      });

      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        qRY((px - 0.5) * 4.2);
        qRX((0.5 - py) * 4.2);
      });

      card.addEventListener('pointerleave', function () {
        qRX(0);
        qRY(0);
        qLift(0);
      });
    });

    document.querySelectorAll('.btn-primary, .btn-outline').forEach(function (btn) {
      attachMagneticPull(btn, 3.5);
    });

    document.querySelectorAll('.btn-add').forEach(function (btn) {
      attachMagneticPull(btn, 2.5);
    });
  }

  /* ------------------------------------------------------------------------
     GSAP 3 + ScrollTrigger Editorial Choreography (Once-only, zero bounce)
     ------------------------------------------------------------------------ */
  function initMotion() {
    if (!window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      heroTl
        .from('.hero-copy .sage-pill', {
          opacity: 0,
          y: 10,
          duration: 0.4,
          clearProps: 'opacity,transform'
        })
        .from(
          '.hero-title .split-line-inner',
          {
            yPercent: 108,
            duration: 0.82,
            stagger: 0.11,
            ease: 'power4.out',
            clearProps: 'transform'
          },
          '-=0.28'
        )
        .from(
          '.hero-lead',
          {
            opacity: 0,
            y: 14,
            duration: 0.5,
            clearProps: 'opacity,transform'
          },
          '-=0.46'
        )
        .from(
          '.hero-cta-row > *',
          {
            opacity: 0,
            y: 12,
            duration: 0.45,
            stagger: 0.09,
            clearProps: 'opacity,transform'
          },
          '-=0.34'
        )
        .from(
          '.hero-metrics',
          {
            opacity: 0,
            y: 12,
            duration: 0.45,
            clearProps: 'opacity,transform'
          },
          '-=0.28'
        )
        .from(
          '.hero-frame',
          {
            clipPath: 'inset(12% 0% 0% 0% round 8px)',
            duration: 0.92,
            stagger: 0.14,
            ease: 'power3.out',
            clearProps: 'clipPath'
          },
          0.08
        )
        .from(
          '.hero-frame img',
          {
            scale: 1.09,
            duration: 0.95,
            stagger: 0.14,
            ease: 'power2.out',
            clearProps: 'transform'
          },
          0.08
        );

      gsap.from('#menu .menu-header', {
        opacity: 0,
        y: 16,
        duration: 0.5,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: '#menu',
          start: 'top 92%',
          once: true
        }
      });

      gsap.from('.menu-card', {
        opacity: 0,
        y: 22,
        scale: 0.985,
        duration: 0.55,
        stagger: 0.095,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: '#menu-grid',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from('#ruang .craft-copy > *', {
        opacity: 0,
        y: 18,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: '#ruang',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from('.craft-origins', {
        '--origins-line': 0,
        duration: 0.7,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: '--origins-line',
        scrollTrigger: {
          trigger: '.craft-origins',
          start: 'top 92%',
          once: true
        }
      });

      gsap.from('#ruang .craft-frame', {
        clipPath: 'inset(10% 0% 0% 0% round 8px)',
        duration: 0.85,
        stagger: 0.14,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'clipPath',
        scrollTrigger: {
          trigger: '#ruang .craft-media-grid',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from('#ruang .craft-frame-left', {
        y: 18,
        duration: 0.85,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '#ruang .craft-media-grid',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from('#ruang .craft-frame-right', {
        y: 30,
        duration: 0.85,
        delay: 0.1,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '#ruang .craft-media-grid',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from('#ruang .craft-frame img', {
        scale: 1.07,
        duration: 0.88,
        stagger: 0.14,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '#ruang .craft-media-grid',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from(['#cabang .branch-heading', '#cabang .branch-card'], {
        opacity: 0,
        y: 16,
        duration: 0.52,
        stagger: 0.1,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: '#cabang',
          start: 'top 92%',
          once: true
        }
      });

      gsap.from('#cabang .facility-tag', {
        opacity: 0,
        y: 8,
        duration: 0.35,
        stagger: 0.045,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: '#cabang .branch-grid',
          start: 'top 90%',
          once: true
        }
      });

      gsap.from(['#cabang .guest-notes-label', '#cabang .note-card'], {
        opacity: 0,
        y: 16,
        duration: 0.45,
        delay: 0.14,
        stagger: 0.08,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: '#cabang',
          start: 'top 92%',
          once: true
        }
      });
    });
  }

  renderCart();
  setDefaultReservationDate();
  initPointerInteractions();
  initMotion();
})();
