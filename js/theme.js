/* ==========================================================================
   JKLU CONNECT - Theme controller (light / dark)

   - Loaded in <head> of every page so the saved theme is applied before the
     page paints (no white flash when you open a page in dark mode).
   - The choice is remembered in localStorage and shared by all pages.
   - Any element with the attribute  data-theme-toggle  becomes a toggle
     button. If a page has none, a floating one is added automatically.
   - Other scripts can listen for the change:
       window.addEventListener('themechange', e => console.log(e.detail.theme));
   ========================================================================== */

/* ==========================================================================
   JKLU CONNECT - Theme & Preloader Controller
   - Pure Light Theme enforcement
   - Official JKLU Dual-Dot Loading Screen (Blue & Orange Dots + Serif Title)
   ========================================================================== */

(function () {
  var STORAGE_KEY = 'jklu-connect-theme';
  var root = document.documentElement;

  // Always enforce Light Theme
  try {
    localStorage.setItem(STORAGE_KEY, 'light');
  } catch (e) {}

  root.setAttribute('data-theme', 'light');

  function currentTheme() {
    return 'light';
  }

  function syncButtons() {
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].style.display = 'none';
    }
  }

  /* --------------------------------------------------------------------------
     Official JKLU Brand Preloader / Loader
     Matches JKLU Identity: Dual animated dots (Royal Blue & Orange)
     and serif typography: "JK Lakshmipat University, Jaipur"
     -------------------------------------------------------------------------- */
  function getPreloaderEl() {
    return document.getElementById('jklu-preloader');
  }

  function createPreloaderHTML() {
    if (getPreloaderEl() || !document.body) return;
    var preloader = document.createElement('div');
    preloader.id = 'jklu-preloader';
    preloader.className = 'jklu-preloader';
    preloader.innerHTML = [
      '<div class="jklu-loader-content">',
      '  <div class="jklu-dots-stage">',
      '    <div class="jklu-dots-spinner">',
      '      <div class="jklu-dot-blue"></div>',
      '      <div class="jklu-dot-orange"></div>',
      '    </div>',
      '  </div>',
      '  <div class="jklu-loader-text" id="jkluLoaderTitle">JK Lakshmipat University, Jaipur</div>',
      '  <div class="jklu-loader-subtext" id="jkluLoaderSubtext" style="display: none;"></div>',
      '</div>'
    ].join('\n');
    document.body.prepend(preloader);
  }

  function showLoader(subtext) {
    var el = getPreloaderEl();
    if (!el && document.body) {
      createPreloaderHTML();
      el = getPreloaderEl();
    }
    if (el) {
      el.style.display = 'flex';
      // Force repaint
      void el.offsetWidth;
      el.classList.remove('fade-out');

      var subtextEl = document.getElementById('jkluLoaderSubtext');
      if (subtextEl) {
        if (subtext) {
          subtextEl.textContent = subtext;
          subtextEl.style.display = 'block';
        } else {
          subtextEl.style.display = 'none';
        }
      }
    }
  }

  function hideLoader() {
    var el = getPreloaderEl();
    if (el) {
      el.classList.add('fade-out');
      setTimeout(function () {
        if (el.classList.contains('fade-out')) {
          el.style.display = 'none';
        }
      }, 360);
    }
  }

  // Auto-dismiss initial page load preloader
  var startTime = Date.now();
  function autoDismiss() {
    var elapsed = Date.now() - startTime;
    var minDisplay = 450; // brief display time ensures user sees the branded loading experience
    var delay = Math.max(0, minDisplay - elapsed);
    setTimeout(hideLoader, delay);
  }

  // Intercept internal page navigation for smooth transitions
  function attachLinkInterceptors() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      var href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (a.getAttribute('target') === '_blank' || a.hasAttribute('download')) return;

      // Internal page link
      if (href.endsWith('.html') || (href.indexOf('://') === -1 && !href.startsWith('//'))) {
        showLoader();
      }
    });
  }

  // Lifecycle bindings
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      createPreloaderHTML();
      syncButtons();
      attachLinkInterceptors();
    });
    window.addEventListener('load', autoDismiss);
  } else {
    createPreloaderHTML();
    syncButtons();
    attachLinkInterceptors();
    autoDismiss();
  }

  // Fallback safety timeout so page is never blocked
  setTimeout(autoDismiss, 1800);

  // Global APIs
  window.showJKLULoader = showLoader;
  window.hideJKLULoader = hideLoader;

  // Theme API
  window.AlumniTheme = {
    get: currentTheme,
    set: function () { root.setAttribute('data-theme', 'light'); },
    toggle: function () { root.setAttribute('data-theme', 'light'); }
  };
})();
