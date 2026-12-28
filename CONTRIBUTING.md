# Contributing to BizRescue

Thanks for contributing to **BizRescue — Intelligent Business Risk Prevention Platform**!

## Branch Naming Convention
Create a descriptive branch from `main` for every change:

- `feat/<short-description>` — new features or pages (e.g., `feat/supplier-csv-import`)
- `fix/<short-description>` — bug fixes (e.g., `fix/heatmap-cell-filter`)
- `style/<short-description>` — UI/CSS/motion polish (e.g., `style/dark-mode-contrast`)
- `docs/<short-description>` — documentation updates (e.g., `docs/api-endpoints`)
- `chore/<short-description>` — tooling, CI, or repo setup (e.g., `chore/github-pages-setup`)

## Commit Message Style
Write short, imperative, meaningful commit messages:
- `Add GitHub Pages workflow for frontend deployment`
- `Fix overdue invoice aging filter calculation`
- `Improve dashboard keyboard navigation (Ctrl+K, Esc)`

## Pull Request Checklist
Before opening a Pull Request into `main`:
- [ ] All frontend pages open cleanly (`index.html`, `register.html`, `login.html`, `dashboard.html`).
- [ ] JavaScript files pass syntax check (`node --check frontend/js/*.js`).
- [ ] Light mode, dark mode, and `prefers-reduced-motion` are respected.
- [ ] No secrets, `.env` files, or local database credentials are committed.
- [ ] PR title and description clearly explain **what** changed and **why**.
