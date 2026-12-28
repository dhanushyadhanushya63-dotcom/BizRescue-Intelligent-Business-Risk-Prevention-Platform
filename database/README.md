# BizRescue Database (MySQL 8)

Standalone MySQL 8 schema, seed data, and one-step setup scripts for **BizRescue — Intelligent Business Risk Prevention Platform**.

## Files
- `schema.sql` — Creates the `bizrescue` database and 10 normalized, `business_id`-scoped tables (`businesses`, `users`, `suppliers`, `inventory_items`, `invoices`, `expenses`, `sales`, `risks`, `risk_actions`, `audit_logs`).
- `seed.sql` — Sample demo records for `Apex Retail & Supply Co.`.
- `setup-db.ps1` — One-step Windows PowerShell setup script (prompts once for MySQL `root` password).
- `setup-db.sh` — One-step Bash setup script for macOS/Linux.

## Quick Setup
### Windows (PowerShell)
```powershell
.\database\setup-db.ps1
```
### macOS / Linux
```bash
chmod +x database/setup-db.sh
./database/setup-db.sh
```
