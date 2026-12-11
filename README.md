# UpgrateFlow Web

**All Integrations. One Platform. Complete Lead Visibility.**

UpgrateFlow is a lead-management dashboard that collects leads from many marketing
platforms into one portal. This repo is a **front-end-only prototype**: there is no
backend, and all data comes from local mock files.

## Tech stack
- React 19 + Vite 8
- React Router 7
- lucide-react icons
- oxlint for linting

## Getting started
```bash
npm install
npm run dev       # start the dev server
npm run build     # production build to dist/
npm run preview   # preview the production build
npm run lint      # run oxlint
```

## Features
**Customer portal**
- Overview dashboard, leads, lead transfers, reports and exports
- Connected accounts, sources and integrations
- Team management with role-based access
- Billing: plans, add-ons, subscriptions and invoices
- Webhooks with delivery logs and retries (simulated)
- API integrations
- Automation rules and run history
- Activity log and notifications
- Organization switcher for users in more than one organization

**Admin panel (`/admin`)**
- Organizations, users, roles, plans, add-ons, billing, integrations, webhooks,
  activity and platform settings

## Project structure
```
src/
  components/   reusable UI and feature components
  context/      app state (AppContext)
  data/         mock data (users, orgs, plans, webhooks…)
  pages/
    auth/       login, register, forgot password
    portal/     customer portal pages
    admin/      platform admin pages
  routes/       routing, auth context, protected routes
  services/     automation engine and scheduler
  utils/        access control, billing, webhook helpers
  styles/       CSS
docs/           product and architecture docs
```

## Documentation
- [Project overview](docs/PROJECT_OVERVIEW.md)
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Business workflow](docs/BUSINESS_WORKFLOW.md)
- [User journey](docs/USER_JOURNEY.md)
- [Future API integration](docs/FUTURE_API_INTEGRATION.md)
- [Prototype limitations](docs/PROTOTYPE_LIMITATIONS.md)
- [Requirements](requirements.md)

## Note
All numbers, leads and statuses are sample data. Login, payments, webhooks and
API calls are simulated.
