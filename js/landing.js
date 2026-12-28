/* =========================================================
   BizRescue — Landing Page Interactions
   Radar Nodes • Pipeline Switcher • Live Rule Lab • Preview
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  // Sticky nav elevation on scroll
  const nav = document.getElementById('siteNav');
  window.addEventListener('scroll', () => {
    nav?.classList.toggle('is-scrolled', window.scrollY > 12);
  }, { passive: true });

  // Mobile nav menu toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  menuBtn?.addEventListener('click', () => {
    navLinks?.classList.toggle('is-open');
  });
  navLinks?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => navLinks.classList.remove('is-open'));
  });

  // Interactive Radar Nodes
  const radarNodes = document.querySelectorAll('.radar-node');
  const radarTitle = document.getElementById('radarTitle');
  const radarDesc = document.getElementById('radarDesc');

  radarNodes.forEach((node) => {
    const activate = () => {
      radarNodes.forEach((n) => n.classList.remove('is-active'));
      node.classList.add('is-active');
      if (radarTitle) radarTitle.textContent = node.dataset.title;
      if (radarDesc) radarDesc.textContent = node.dataset.desc;
    };
    node.addEventListener('mouseenter', activate);
    node.addEventListener('click', () => {
      activate();
      const sev = node.classList.contains('critical') ? 'critical'
        : node.classList.contains('high') ? 'high'
        : node.classList.contains('medium') ? 'medium' : 'brand';
      BizUI.showToast({
        title: node.dataset.title,
        message: node.dataset.desc,
        severity: sev
      });
    });
    node.addEventListener('focus', activate);
  });

  // Home page live alert demo button with message sound
  document.getElementById('homeAlertDemoBtn')?.addEventListener('click', () => {
    const active = document.querySelector('.radar-node.is-active');
    const sev = active?.classList.contains('critical') ? 'critical'
      : active?.classList.contains('high') ? 'high'
      : active?.classList.contains('medium') ? 'medium' : 'brand';
    BizUI.showToast({
      title: active?.dataset.title || 'Supplier Risk • Score 20 (Critical)',
      message: active?.dataset.desc || 'MetroPack Industries: 4 of 10 deliveries arrived late (40% vs 30% rule limit).',
      severity: sev
    });
  });

  // Interactive 5-Step Pipeline
  const stepNotes = [
    'Step 01 Capture: Enter or import supplier deliveries, stock counts, invoices, expenses, and sales in one structured workspace.',
    'Step 02 Analyse: Transparent, configurable rules compare each metric against safe business thresholds you control.',
    'Step 03 Score: Multiply Likelihood (1–5) by Business Impact (1–5) to get a simple, explainable score from 1 to 25.',
    'Step 04 Alert: High and critical warnings trigger colour-coded alerts with context and recommended next actions.',
    'Step 05 Act: Assign an owner and due date, track resolution status, and review your risk history over time.'
  ];
  const pipeSteps = document.querySelectorAll('.pipe-step');
  const pipeNote = document.getElementById('pipelineNote');

  pipeSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      pipeSteps.forEach((s) => s.classList.remove('is-active'));
      btn.classList.add('is-active');
      const idx = Number(btn.dataset.step || 0);
      if (pipeNote) pipeNote.textContent = stepNotes[idx];
    });
  });

  // Interactive Rule Lab (Supplier Late Delivery Calculator)
  const labLate = document.getElementById('labLate');
  const labImpact = document.getElementById('labImpact');
  const labLateVal = document.getElementById('labLateVal');
  const labImpactVal = document.getElementById('labImpactVal');
  const labScoreNum = document.getElementById('labScoreNum');
  const labScoreBar = document.getElementById('labScoreBar');
  const labSeverityBadge = document.getElementById('labSeverityBadge');
  const labFormula = document.getElementById('labFormula');

  function updateLab() {
    if (!labLate || !labImpact) return;
    const late = Number(labLate.value);
    const impact = Number(labImpact.value);
    const rate = Math.round((late / 10) * 100);
    // Map late rate (0-100%) to Likelihood (1-5)
    const likelihood = late === 0 ? 1 : late <= 2 ? 2 : late <= 3 ? 3 : late <= 5 ? 4 : 5;
    const score = likelihood * impact;

    let sev = 'low', label = 'Low Risk', color = 'var(--risk-low)';
    if (score >= 17) { sev = 'critical'; label = 'Critical Risk'; color = 'var(--risk-critical)'; }
    else if (score >= 10) { sev = 'high'; label = 'High Risk'; color = 'var(--risk-high)'; }
    else if (score >= 5) { sev = 'medium'; label = 'Medium Risk'; color = 'var(--risk-medium)'; }

    labLateVal.textContent = `${late} / 10 (${rate}%)`;
    labImpactVal.textContent = `${impact} / 5`;
    labScoreNum.innerHTML = `${score}<span style="font-size:1.1rem;color:var(--text-muted);font-weight:600;"> / 25</span>`;
    labScoreBar.style.width = `${Math.max(4, (score / 25) * 100)}%`;
    labScoreBar.style.background = color;
    labSeverityBadge.className = `badge badge-${sev}`;
    labSeverityBadge.innerHTML = `<span class="badge-dot"></span>${label}`;

    const verdict = rate > 30
      ? 'Exceeds the 30% threshold — supplier flagged for manager review.'
      : 'Within your 30% safe delivery threshold — keep monitoring.';
    labFormula.innerHTML = `<strong>Why it scored ${score}:</strong> ${late} late / 10 total = <strong>${rate}% late rate</strong> → Likelihood <strong>${likelihood}</strong> × Impact <strong>${impact}</strong> = <strong>${score}</strong>. ${verdict}`;
  }

  labLate?.addEventListener('input', updateLab);
  labImpact?.addEventListener('input', updateLab);
  updateLab();

  // Animate Preview KPIs & Bars when scrolled into view
  const previewShell = document.getElementById('previewShell');
  if (previewShell) {
    let animated = false;
    const runPreviewAnim = () => {
      if (animated) return;
      animated = true;
      document.querySelectorAll('.preview-count').forEach((el) => {
        BizUI.animateCount(el, el.dataset.target, {
          duration: 950,
          padZero: el.dataset.pad === 'true'
        });
      });
      document.querySelectorAll('#previewBars .preview-bar').forEach((bar, i) => {
        setTimeout(() => {
          bar.style.height = bar.dataset.h;
        }, i * 85);
      });
    };

    if (BizUI.prefersReduced() || !('IntersectionObserver' in window)) {
      runPreviewAnim();
    } else {
      const obs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          runPreviewAnim();
          obs.disconnect();
        }
      }, { threshold: 0.25 });
      obs.observe(previewShell);
    }
  }
});
