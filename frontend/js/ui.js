/* =========================================================
   BizRescue — Shared UI & Motion Utilities
   Toasts • Count-up Animator • Theme Toggle • Scroll Reveal
   ========================================================= */

(function () {
  const THEME_KEY = 'bizrescue_theme_v1';
  const SOUND_KEY = 'bizrescue_sound_v1';
  let audioCtx = null;

  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sound Preferences & Web Audio Notification Synthesizer
  function isSoundEnabled() {
    const saved = localStorage.getItem(SOUND_KEY);
    return saved === null ? true : saved === 'on';
  }

  function setSoundEnabled(enabled) {
    localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
    updateSoundIcons(enabled);
  }

  function toggleSound() {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next) playAlertSound('brand');
    return next;
  }

  function updateSoundIcons(enabled) {
    document.querySelectorAll('[data-sound-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', enabled ? 'Mute alert sounds' : 'Unmute alert sounds');
      btn.setAttribute('title', enabled ? 'Alert sound: ON (click to mute)' : 'Alert sound: OFF (click to unmute)');
      btn.innerHTML = enabled
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
    });
  }

  function getAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(ctx, { freq, start, duration, type = 'sine', gain = 0.16, slideTo = null }) {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }
    vol.gain.setValueAtTime(0.0001, start);
    vol.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    vol.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  function playAlertSound(severity = 'brand') {
    if (!isSoundEnabled()) return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const t = ctx.currentTime;

      if (severity === 'critical') {
        // Urgent double-chime alert (distinct & crisp)
        playTone(ctx, { freq: 880, start: t, duration: 0.14, type: 'triangle', gain: 0.22 });
        playTone(ctx, { freq: 660, start: t + 0.16, duration: 0.16, type: 'triangle', gain: 0.20 });
        playTone(ctx, { freq: 988, start: t + 0.36, duration: 0.24, type: 'triangle', gain: 0.22 });
      } else if (severity === 'high') {
        // Attention two-note warning chime
        playTone(ctx, { freq: 659, start: t, duration: 0.15, type: 'sine', gain: 0.18 });
        playTone(ctx, { freq: 523, start: t + 0.16, duration: 0.24, type: 'sine', gain: 0.16 });
      } else if (severity === 'medium') {
        // Soft single notification ding
        playTone(ctx, { freq: 587, start: t, duration: 0.28, type: 'sine', gain: 0.15 });
      } else if (severity === 'success' || severity === 'low') {
        // Pleasant uplifting message pop
        playTone(ctx, { freq: 523, start: t, duration: 0.12, type: 'sine', gain: 0.14 });
        playTone(ctx, { freq: 784, start: t + 0.11, duration: 0.22, type: 'sine', gain: 0.15 });
      } else {
        // Crisp modern message ping
        playTone(ctx, { freq: 698, start: t, duration: 0.11, type: 'sine', gain: 0.14, slideTo: 880 });
        playTone(ctx, { freq: 1046, start: t + 0.12, duration: 0.20, type: 'sine', gain: 0.10 });
      }
    } catch (e) {
      // Gracefully ignore if browser blocks autoplay before user gesture
    }
  }

  // Apply saved theme immediately
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const theme = saved || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcons(theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    updateThemeIcons(next);
  }

  function updateThemeIcons(theme) {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.innerHTML = theme === 'dark'
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
    });
  }

  // Slide-in Toast Notifications
  function ensureToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast({ title, message, severity = 'brand', duration = 4800, sound = true }) {
    const container = ensureToastContainer();
    const el = document.createElement('div');
    el.className = `toast severity-${severity}`;

    const icons = {
      critical: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4m0 4h.01"/></svg>`,
      high: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>`,
      medium: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 9v4m0 4h.01"/><circle cx="12" cy="12" r="10"/></svg>`,
      success: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>`,
      low: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>`,
      brand: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>`
    };

    const tags = {
      critical: 'Critical Alert',
      high: 'High Warning',
      medium: 'Alert Notice',
      success: 'Resolved',
      low: 'Good Update',
      brand: 'BizRescue Alert'
    };

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    el.innerHTML = `
      <div class="toast-icon">${icons[severity] || icons.brand}</div>
      <div class="toast-body">
        <div class="toast-meta">
          <span class="toast-tag">${tags[severity] || tags.brand}</span>
          <span class="toast-time">${timeStr}</span>
        </div>
        <div class="toast-title">${escapeHtml(title)}</div>
        <div class="toast-msg">${escapeHtml(message)}</div>
      </div>
      <button class="toast-close" aria-label="Dismiss">&times;</button>
      ${duration > 0 ? `<div class="toast-progress" style="animation-duration:${duration}ms;"></div>` : ''}
    `;

    // Trigger notification chime & ring dashboard bell if present
    if (sound) playAlertSound(severity);
    const bell = document.getElementById('notifBellBtn');
    if (bell) {
      bell.classList.remove('bell-ring');
      void bell.offsetWidth;
      bell.classList.add('bell-ring');
    }

    let timer = null;
    let remaining = duration;
    let startedAt = Date.now();

    const dismiss = () => {
      if (timer) clearTimeout(timer);
      if (el.classList.contains('is-leaving')) return;
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 260);
    };

    el.querySelector('.toast-close').addEventListener('click', dismiss);
    container.appendChild(el);

    if (duration > 0) {
      timer = setTimeout(dismiss, remaining);
      el.addEventListener('mouseenter', () => {
        if (timer) clearTimeout(timer);
        remaining -= (Date.now() - startedAt);
      });
      el.addEventListener('mouseleave', () => {
        startedAt = Date.now();
        timer = setTimeout(dismiss, Math.max(400, remaining));
      });
    }
  }

  // Smooth Number Count-up
  function animateCount(el, target, { duration = 700, padZero = false, prefix = '', suffix = '' } = {}) {
    if (!el) return;
    const end = Number(target) || 0;
    if (prefersReduced()) {
      el.textContent = prefix + (padZero && end < 10 && end >= 0 ? '0' + end : end) + suffix;
      return;
    }
    const start = Number(el.dataset.lastVal || 0);
    el.dataset.lastVal = end;
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(start + (end - start) * eased);
      el.textContent = prefix + (padZero && val < 10 && val >= 0 ? '0' + val : val) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Scroll Reveal Observer
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    items.forEach((el) => obs.observe(el));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(num) {
    return '₹' + Number(num || 0).toLocaleString('en-IN');
  }

  // Wire global theme & sound toggle buttons
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    updateSoundIcons(isSoundEnabled());
    initScrollReveal();
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });
    document.querySelectorAll('[data-sound-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const on = toggleSound();
        showToast({
          title: on ? 'Alert Sounds Enabled' : 'Alert Sounds Muted',
          message: on ? 'You will hear a chime when new risk alerts arrive.' : 'Incoming alerts will remain silent.',
          severity: on ? 'success' : 'neutral',
          duration: 2400,
          sound: false
        });
      });
    });
  });

  // Run immediately to avoid theme flash
  initTheme();

  function showResolveBurst() {
    if (prefersReduced()) return;
    const el = document.createElement('div');
    el.className = 'resolve-burst';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 860);
  }

  window.BizUI = {
    prefersReduced,
    initTheme,
    toggleTheme,
    isSoundEnabled,
    setSoundEnabled,
    toggleSound,
    playAlertSound,
    showToast,
    showResolveBurst,
    animateCount,
    initScrollReveal,
    escapeHtml,
    formatINR
  };
})();
