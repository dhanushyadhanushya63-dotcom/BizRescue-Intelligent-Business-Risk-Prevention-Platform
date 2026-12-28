# BizRescue — Intelligent Business Risk Prevention Platform

> Spot business risks early. Understand their impact. Turn warnings into trackable actions.

## Overview
**BizRescue** is an interactive early-warning business risk prevention frontend built with pure **HTML, CSS, and JavaScript** (zero build step required). It brings scattered business signals — late suppliers, low stock, overdue invoices, expense spikes, and declining sales — into one calm, explainable workspace.

## Features

### 1. Home / Landing Page (`index.html`)
- Interactive **radar sweep hero** with expanding sonar rings and clickable risk category nodes (`Supplier`, `Low Stock`, `Overdue Invoices`, `Expense Spike`, `Sales Dip`).
- Live **risk signal ticker** strip (pauses on hover).
- Before vs. After comparison ("Scattered signals" → "One early-warning workspace").
- 6 Core Module showcase cards with domain-tinted icons.
- Interactive **5-step pipeline** (`Capture → Analyse → Score → Alert → Act`) + live **Risk Rule Lab** (`Likelihood × Impact`, 1–25 score).
- Owner View preview with count-up KPIs and animated bars.

### 2. Authentication Pages (`register.html` & `login.html`)
- Split-screen layout with animated ambient scanline and floating risk preview cards.
- **Register**: Full Name, Business Name, Work Email, Industry selector, Password with live strength meter & show/hide toggle, inline validation, and `localStorage` account creation.
- **Login**: Validation, Remember Me, Forgot Password modal, and one-click **Demo Owner** shortcut (`owner@bizrescue.io` / `BizRescue@2026`).

### 3. Interactive Owner Dashboard (`dashboard.html`)
- **Overview**: Animated count-up KPI cards with SVG sparklines, circular Risk Score gauge, 6-month trend bars with filter pills (`All`, `Critical`, `Resolved`), interactive **5×5 Likelihood × Impact Heatmap**, live EKG monitoring badge, and `Ctrl+K` quick search.
- **Alerts & Risk Register**: Severity filters, explainable "Why flagged" reasoning, recommended actions, and one-click Resolve (with shield-check burst animation & chime!).
- **Action Tracker (Kanban)**: Move tasks across `Open → In Progress → Resolved` + `+ New Action` modal.
- **Risk Modules**:
  - **Suppliers**: Late delivery %, reliability bars, dependency badges, `+ Add Supplier` modal (auto-triggers risk alert when threshold exceeded).
  - **Inventory**: Stock vs safe buffer bars, `Low / Excess / Healthy` filters, and one-click Restock.
  - **Finance**: Monthly expense spike monitor + overdue customer invoices with Mark Paid.
  - **Sales**: Q3 vs Q4 branch revenue momentum chart.
- **What-If Risk Simulator**: 5 real-time sliders animating the circular gauge and breakdown bars, with "Save Scenario as Action".
- **Reports & Settings**: Print/PDF view, **Export Risks CSV**, Audit Log, configurable risk rule thresholds, Light/Dark theme toggle, and alert sound preferences.

### 4. Purposeful Alert Messages & Sounds
- Top-right incoming alert notifications with severity tags, timestamps, hover-pausable countdown progress bars, and bell ring animation.
- Zero-dependency **Web Audio API** notification chimes (`Critical`, `High`, `Medium`, `Resolved`) with topbar mute/unmute toggle and Settings sound preview buttons.
- Full support for `prefers-reduced-motion`.

## Project Structure
```text
├── README.md
└── frontend/
    ├── index.html          # Animated Home / Landing Page
    ├── register.html       # Business & Owner Registration Page
    ├── login.html          # Login Page (with Demo Owner shortcut)
    ├── dashboard.html      # Interactive Owner Dashboard & Modules
    ├── css/
    │   ├── theme.css       # Design tokens, dark mode, toasts, keyframes
    │   ├── landing.css     # Landing page, radar hero, ticker, rule lab
    │   ├── auth.css        # Split-screen auth pages & scanline
    │   └── dashboard.css   # Dashboard shell, charts, heatmap, Kanban
    └── js/
        ├── store.js        # Seed data, rules, auth helpers, localStorage state
        ├── ui.js           # Toasts, Web Audio sounds, count-up, theme toggle
        ├── landing.js      # Radar interactions, pipeline, Rule Lab
        ├── auth.js         # Validation, password strength meter, demo login
        └── dashboard.js    # Full SPA dashboard, CRUD modals, simulator, CSV
```

## Quick Start
Open `frontend/index.html` directly in any modern browser, or serve locally:
```bash
npx serve frontend
```
Use the **Try Owner Demo** / **Fill & Sign In** shortcut on `frontend/login.html` (`owner@bizrescue.io` / `BizRescue@2026`).

## Branching & Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) for branch naming (`feat/*`, `fix/*`, `style/*`, `docs/*`, `chore/*`), commit style, and the PR checklist.

## Deployment (GitHub Pages)
Pushing changes under `frontend/` to `main` triggers `.github/workflows/deploy-pages.yml`. Once GitHub Pages is enabled in **Settings → Pages → Source: GitHub Actions**, the live site will automatically deploy.

## Roadmap
- Connect `frontend/js/store.js` to **Java Spring Boot + MySQL** REST APIs (BCrypt + JWT/session auth, business-scoped tables, server-side risk rule engine).
