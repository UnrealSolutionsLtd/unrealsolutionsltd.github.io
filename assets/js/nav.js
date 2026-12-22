/**
 * Shared Navigation Component
 * Include this script and add <div id="site-nav"></div> where you want the nav to appear.
 * 
 * Usage:
 *   <div id="site-nav" data-logo-path="./assets/logo.png"></div>
 *   <script src="/assets/js/nav.js"></script>
 */

(function() {
  'use strict';

  const NAV_ITEMS = [
    { href: '/products/', label: 'Products' },
    { href: '/training/', label: 'Training' },
    { href: '/licensing.html', label: 'Pricing' },
    { href: '/docs/', label: 'Docs' },
    { href: '/insights/', label: 'Insights' },
    { href: 'https://discord.com/invite/pBDSCBcdgv', label: 'Support', isExternal: true }
  ];

  const FILMAGENT_URL = 'https://bytedance.sg.larkoffice.com/docx/RcRydBRtOotIjKxCTrklxOP2gFc';

  function createNav(logoPath) {
    const currentPath = window.location.pathname;
    
    // Determine if we're on a specific page to highlight it
    const isActive = (href) => {
      if (href === '/') return currentPath === '/' || currentPath === '/index.html';
      return currentPath.startsWith(href.replace('.html', '').replace(/\/$/, ''));
    };

    const navLinks = NAV_ITEMS.map(item => {
      const active = isActive(item.href);
      
      if (item.isExternal) {
        return `
          <a href="${item.href}" target="_blank" rel="noopener noreferrer" class="text-indigo-400 hover:text-indigo-300 transition-colors text-sm font-medium">${item.label}</a>`;
      } else {
        const colorClass = active ? 'text-white' : 'text-gray-400 hover:text-white';
        return `
          <a href="${item.href}" class="${colorClass} transition-colors text-sm font-medium">${item.label}</a>`;
      }
    }).join('');

    return `
      <div class="flex items-center justify-between sm:px-6 sm:py-3">
        <!-- Logo + FilmAgent badge -->
        <div class="flex items-center gap-3 min-w-0">
          <a href="/" class="flex-shrink-0">
            <img 
              src="${logoPath}" 
              alt="Unreal Solutions Logo" 
              title="Unreal Solutions Logo"
              class="h-12 sm:h-14 w-auto drop-shadow-[0_0_0.3rem_#ffffff70] cursor-pointer hover:opacity-80 transition-opacity"
            >
          </a>
          <a href="${FILMAGENT_URL}" target="_blank" rel="noopener" data-funnel-event="select_promotion" data-promotion="filmagent" data-cta-location="nav_badge"
             class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-400/40 bg-amber-400/10 text-amber-300 text-xs font-medium hover:bg-amber-400/20 hover:border-amber-400/70 transition-colors truncate">
            <span class="px-1.5 rounded-full bg-amber-400 text-gray-900 text-[10px] font-bold leading-4">New</span>
            <span class="truncate">FilmAgent<span class="hidden md:inline"> - AI co-pilot for filmmakers</span></span>
          </a>
        </div>
        <!-- Navigation Links -->
        <nav class="hidden sm:flex items-center gap-6">
          ${navLinks}
        </nav>
        <!-- Mobile Menu Button -->
        <button id="mobile-menu-btn" class="sm:hidden text-gray-400 hover:text-white p-2" aria-label="Open menu">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
          </svg>
        </button>
      </div>
      <!-- Mobile Menu (hidden by default) -->
      <div id="mobile-menu" class="hidden sm:hidden bg-gray-900/95 border-t border-gray-800">
        <div class="px-4 py-4 space-y-3">
          ${NAV_ITEMS.map(item => {
            if (item.isExternal) {
              return `<a href="${item.href}" target="_blank" rel="noopener noreferrer" class="block text-indigo-400 hover:text-indigo-300 text-sm font-medium">${item.label}</a>`;
            }
            return `<a href="${item.href}" class="block text-gray-400 hover:text-white text-sm font-medium">${item.label}</a>`;
          }).join('')}
        </div>
      </div>`;
  }

  function initNav() {
    const navContainer = document.getElementById('site-nav');
    if (!navContainer) {
      console.warn('Navigation container #site-nav not found');
      return;
    }

    // Get logo path from data attribute or use default
    const logoPath = navContainer.dataset.logoPath || '/assets/logo.png';
    
    // Apply container styling
    navContainer.className = 'mb-4 sm:mb-0 sm:fixed sm:top-0 sm:left-0 sm:right-0 z-50 sm:bg-gray-900/80 sm:backdrop-blur-md sm:border-b sm:border-gray-800';
    
    // Insert navigation HTML
    navContainer.innerHTML = createNav(logoPath);

    // Setup mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
      mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
      });
    }
  }

      // ==========================================
      // FOOTER LINKS (uses same NAV_ITEMS)
      // ==========================================
      function createFooterLinks() {
        return NAV_ITEMS.map(item => {
          const extra = item.isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `
            <a href="${item.href}"${extra} class="inline-flex items-center text-indigo-400 hover:text-indigo-300 transition-colors">
              ${item.label}
            </a>`;
        }).join('');
      }

      function initFooterNav() {
        const footerNav = document.getElementById('footer-nav');
        if (!footerNav) return;
        
        footerNav.innerHTML = createFooterLinks();
      }

      // ==========================================
      // BOOTSTRAP SHARED SITE SCRIPTS
      // Loaded everywhere nav.js is, so the funnel + content CTAs roll out
      // site-wide without editing every page. Each target script self-guards
      // against double-execution, so pages that include it directly are fine.
      // ==========================================
      function loadSharedScript(src) {
        if (document.querySelector('script[src="' + src + '"]')) return;
        var s = document.createElement('script');
        s.src = src;
        s.defer = true;
        document.head.appendChild(s);
      }
      loadSharedScript('/assets/js/funnel-analytics.js?v=3');
      loadSharedScript('/assets/js/content-cta.js');

      // Initialize when DOM is ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          initNav();
          initFooterNav();
        });
      } else {
        initNav();
        initFooterNav();
      }
    })();
