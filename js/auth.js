/* =========================================================
   BizRescue — Auth Form Validation & Micro-interactions
   Password Strength Meter • Show/Hide • Demo Auto-Login
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  // Password visibility toggles
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.togglePw);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.innerHTML = show
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    });
  });

  function shakeCard(cardEl) {
    if (!cardEl) return;
    cardEl.classList.remove('shake');
    void cardEl.offsetWidth;
    cardEl.classList.add('shake');
  }

  function showAlert(el, msg, type = 'error') {
    if (!el) return;
    el.textContent = msg;
    el.className = `auth-alert is-${type}`;
  }

  function clearAlert(el) {
    if (!el) return;
    el.className = 'auth-alert';
    el.textContent = '';
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  // ===== REGISTER PAGE =====
  const regForm = document.getElementById('registerForm');
  if (regForm) {
    const regPw = document.getElementById('regPassword');
    const pwBars = document.querySelectorAll('#pwBars span');
    const pwLabel = document.getElementById('pwLabel');

    regPw?.addEventListener('input', () => {
      const val = regPw.value;
      let score = 0;
      if (val.length >= 6) score++;
      if (val.length >= 10) score++;
      if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val)) score++;

      const colors = ['var(--risk-critical)', 'var(--risk-high)', 'var(--risk-medium)', 'var(--risk-low)'];
      const labels = ['Weak', 'Fair', 'Good', 'Strong'];

      pwBars.forEach((bar, i) => {
        bar.style.background = i < score ? colors[score - 1] : 'var(--surface-muted)';
      });
      pwLabel.textContent = val ? labels[Math.max(0, score - 1)] : '—';
      pwLabel.style.color = val ? colors[Math.max(0, score - 1)] : 'var(--text-muted)';
    });

    regForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('regName');
      const bizEl = document.getElementById('regBusiness');
      const emailEl = document.getElementById('regEmail');
      const indEl = document.getElementById('regIndustry');
      const pwEl = document.getElementById('regPassword');
      const cfEl = document.getElementById('regConfirm');
      const termsEl = document.getElementById('regTerms');
      const alertEl = document.getElementById('registerAlert');
      const btn = document.getElementById('registerBtn');
      const card = document.getElementById('registerCard');

      clearAlert(alertEl);
      let ok = true;

      const setErr = (input, id, msg) => {
        const errEl = document.getElementById(id);
        if (errEl) errEl.textContent = msg;
        if (input) {
          input.classList.toggle('is-invalid', !!msg);
          input.classList.toggle('is-valid', !msg && input.value.trim().length > 0);
        }
        if (msg) ok = false;
      };

      setErr(nameEl, 'errName', nameEl.value.trim().length < 2 ? 'Please enter your full name.' : '');
      setErr(bizEl, 'errBusiness', bizEl.value.trim().length < 2 ? 'Please enter your business name.' : '');
      setErr(emailEl, 'errEmail', !isValidEmail(emailEl.value) ? 'Enter a valid email address.' : '');
      setErr(pwEl, 'errPassword', pwEl.value.length < 6 ? 'Password must be at least 6 characters.' : '');
      setErr(cfEl, 'errConfirm', cfEl.value !== pwEl.value ? 'Passwords do not match.' : '');
      setErr(null, 'errTerms', !termsEl.checked ? 'Please confirm to continue.' : '');

      if (!ok) {
        shakeCard(card);
        return;
      }

      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Creating workspace...`;

      setTimeout(() => {
        const result = BizStore.registerUser({
          name: nameEl.value,
          businessName: bizEl.value,
          industry: indEl.value,
          email: emailEl.value,
          password: pwEl.value
        });

        if (!result.ok) {
          btn.disabled = false;
          btn.textContent = 'Create Business Account';
          showAlert(alertEl, result.error, 'error');
          shakeCard(card);
          return;
        }

        showAlert(alertEl, 'Workspace created! Opening your dashboard...', 'success');
        BizUI.showToast({
          title: 'Welcome to BizRescue',
          message: `${result.user.businessName} workspace is ready.`,
          severity: 'success'
        });

        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 650);
      }, 650);
    });
  }

  // ===== LOGIN PAGE =====
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    const emailEl = document.getElementById('loginEmail');
    const pwEl = document.getElementById('loginPassword');
    const alertEl = document.getElementById('loginAlert');
    const btn = document.getElementById('loginBtn');
    const card = document.getElementById('loginCard');

    function performLogin(email, password) {
      clearAlert(alertEl);
      let ok = true;
      const errEmail = document.getElementById('errLoginEmail');
      const errPw = document.getElementById('errLoginPassword');

      if (!isValidEmail(email)) {
        errEmail.textContent = 'Enter a valid email address.';
        emailEl.classList.add('is-invalid');
        ok = false;
      } else {
        errEmail.textContent = '';
        emailEl.classList.remove('is-invalid');
      }

      if (!password) {
        errPw.textContent = 'Please enter your password.';
        pwEl.classList.add('is-invalid');
        ok = false;
      } else {
        errPw.textContent = '';
        pwEl.classList.remove('is-invalid');
      }

      if (!ok) {
        shakeCard(card);
        return;
      }

      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Signing in...`;

      setTimeout(() => {
        const result = BizStore.loginUser(email, password);
        if (!result.ok) {
          btn.disabled = false;
          btn.textContent = 'Sign In to Dashboard';
          showAlert(alertEl, result.error, 'error');
          shakeCard(card);
          return;
        }

        showAlert(alertEl, `Welcome back, ${result.user.name}! Redirecting...`, 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 500);
      }, 550);
    }

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      performLogin(emailEl.value, pwEl.value);
    });

    // Demo shortcut button
    document.getElementById('fillDemoBtn')?.addEventListener('click', () => {
      emailEl.value = BizStore.DEMO_USER.email;
      pwEl.value = BizStore.DEMO_USER.password;
      performLogin(emailEl.value, pwEl.value);
    });

    // Forgot Password modal
    const modal = document.getElementById('forgotModal');
    const openModal = () => modal?.classList.add('is-open');
    const closeModal = () => modal?.classList.remove('is-open');

    document.getElementById('forgotPwBtn')?.addEventListener('click', openModal);
    document.getElementById('closeForgotBtn')?.addEventListener('click', closeModal);
    document.getElementById('cancelForgotBtn')?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.getElementById('sendResetBtn')?.addEventListener('click', () => {
      const rEmail = document.getElementById('resetEmail').value.trim();
      if (!isValidEmail(rEmail)) {
        BizUI.showToast({ title: 'Invalid email', message: 'Please enter a valid email address.', severity: 'high' });
        return;
      }
      closeModal();
      BizUI.showToast({
        title: 'Reset link simulated',
        message: `Password reset instructions queued for ${rEmail}.`,
        severity: 'success'
      });
    });
  }
});
