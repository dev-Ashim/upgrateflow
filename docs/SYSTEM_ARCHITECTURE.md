# System architecture

## Today: the prototype

Built with React 19, React Router 7 and Vite 8, in JavaScript. No packages were added for the portal.

```
src/
  config/brand.js           Name, logos, platforms, status labels
  data/                     Demo data
    mockOrganizations.js
    mockAccounts.js         Connected accounts, and accounts available to connect
    mockLeads.js            Builds about six months of leads
    mockIntegrations.js
    seedState.js            The starting state of the demo
  context/AppContext.jsx    All app state and actions
  utils/                    Dates, totals, filters, CSV
  components/
    ui/                     Shared parts: drawer, dialog, menu, form fields
    charts/                 Column chart, line chart, platform split
    layout/                 Sidebar and top bar
    accounts/ leads/ integrations/
  pages/
    auth/                   Login, register, forgot password
    portal/                 One file per page
  styles/portal.css         Portal styles, built on theme/theme.css
```

### How the numbers stay consistent

No page stores its own totals.

```
mockLeads + leads added in the demo + user edits
        └──> one list of leads
               └──> utils/metrics.js
                      └──> dashboard, reports, billing, exports
```

### What is saved

State is saved in the browser's `localStorage`. Generated leads are not saved, because the same day always produces the same leads. Only changes are stored.

Dates move forward automatically, so the demo always has leads for today.

### Older screens

The earlier version's screens are still in `src/pages/*Screen.jsx`, `src/routes/AppShell.jsx` and `src/components/common/`. Only the landing page and a few shared parts are still used. Nothing was deleted. Old addresses forward to the new pages.

## Later: the real product

```
Facebook / Instagram / Google Ads
        │  webhooks, plus scheduled checks
        ▼
Lead collector ──> Queue ──> Lead processor ──> Database
                              (clean, find          │
                               duplicates,          ├──> Portal (this app)
                               count usage)         │
                                                    ▼
                                             Delivery service ──> Customer's CRM / ERP
                                             (retry, log)
```

- **Queue:** a burst of leads, or a slow CRM, must not lose anything.
- **Encrypted token storage:** platform permissions are kept on the server only, never in the browser.
- **Organization separation:** every record carries its organization, and the server checks access on each request.

To connect this portal to a backend, replace the actions inside `context/AppContext.jsx` with API calls. The pages should need little change.
