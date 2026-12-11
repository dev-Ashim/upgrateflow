# Project overview

UpgrateFlow collects leads from a business's advertising accounts, shows them in one list, and sends them to the software the business already uses.

> Connect your advertising accounts. Collect all your leads in one place. Send them anywhere.

## What it is, and what it is not

| It is | It is not |
| --- | --- |
| A place to collect leads from many ad accounts | A CRM |
| A monitor that shows which accounts are working | A tool to create or manage ads |
| A bridge that sends leads to any CRM or ERP | A replacement for the customer's software |

## Who it is for

- **Businesses that advertise**, such as real estate companies, car dealers and training institutes.
- **Marketing agencies** that run ads for many clients.

## What exists today

A frontend prototype with demo data. Nothing is connected to a real platform. See [PROTOTYPE_LIMITATIONS.md](PROTOTYPE_LIMITATIONS.md).

| Page | What you can do there |
| --- | --- |
| Overview | See today's leads, charts and account health |
| Connected accounts | Connect, sync, reconnect and disconnect accounts |
| All leads | Search, filter, edit, add notes, export |
| Organizations | Manage several companies |
| Lead sources | Choose which pages and lead forms to collect from |
| Integrations | Send leads to a CRM or ERP |
| Exports | Download leads as CSV |
| Reports | See leads by day, week, month, platform, account and organization |
| Usage & billing | See how charges are worked out |
| Settings | Edit the profile, or reset the demo |

## How to run it

```bash
npm install
npm run dev
```

Open the address shown, usually `http://localhost:5173`. The demo login is already filled in.

To start again from the beginning, go to **Settings > Demo data > Reset demo data**.

## Changing the name or logo

Edit `src/config/brand.js`. The portal and login pages read from it. The landing page (`src/pages/WelcomeScreen.jsx`) and the browser tab title (`index.html`) must be changed separately.
