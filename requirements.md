# UpgrateFlow — React Static Website Requirements

## 1. Purpose of this document

This document is a build specification for recreating the **UpgrateFlow** product as a **static front-end React website** (no real backend — all data is local static mock data, mapped from JS files into components, same spirit as the existing React Native app).

It was produced by analyzing the existing React Native app at `/Users/abhishek/UpgrateFlow` (screens, components, navigation, theme, and mock data) so that the web version matches the same visual identity, information architecture, and interaction patterns, adapted to a responsive web layout.

This is a UI-only rebuild. No real authentication, no real API calls, no backend. Every number/list/status shown is sample/demo data, exactly like the current app (which literally has a reusable `SampleDataTag` component used everywhere to label demo numbers).

---

## 2. Product summary

**UpgrateFlow** ("All Integrations. One Platform. Complete Lead Visibility.") is a lead-management / marketing-integrations dashboard for a sales/marketing team. It lets a company:

- Log in with a company code + email + OTP (demo-only auth).
- See a dashboard of lead stats, integration health, and recent activity.
- Browse, search, and filter leads collected from multiple marketing platforms (Facebook, Instagram, WhatsApp, LinkedIn, Google Ads, Gmail, Google Sheets, OLX, Housing.com, Magicbricks, Square Yards, Justdial, IndiaMART, 99acres, Website).
- View analytics (conversion rate, leads by day, top sources).
- View per-platform integration detail pages (connect/disconnect, sync status, stats).
- Manage notifications, profile, and settings.

Target audience context: Indian real-estate / lead-gen SaaS, so copy uses INR-adjacent business language but current sample data uses `$` currency formatting — keep consistent with source (`formatCurrency` uses `$`).

---

## 3. Recommended tech stack

- **React** (Vite recommended for a static SPA) + **React Router** for routing.
- **Plain CSS / CSS Modules or styled-components** — the RN app uses a hand-rolled design-token system (colors/spacing/radius/typography objects), so port those 1:1 as JS/CSS variables rather than pulling in a heavy UI kit.
- No backend, no real API calls, no auth provider — everything reads from local static JS data files.
- No charting library needed — the existing bar chart/ring chart are simple enough to redo with plain divs (as the RN version does).

---

## 4. Folder structure (as requested by the user)

```
src/
  components/        # reusable, generic UI building blocks (buttons, cards, chips, icons, etc.)
    common/           # cross-cutting small atoms shared everywhere (Icon, Avatar, Badge, SampleDataTag, ScreenHeader...)
    integrations/     # brand/platform-specific pieces (BrandLogo, PlatformIcon, IntegrationDetailLayout)
  pages/              # one file per route/screen (Welcome, Login, OtpVerification, Dashboard, Leads, LeadDetails,
                      #   Integrations, IntegrationDetail, Analytics, Activity, Notifications, Profile, Settings, HelpSupport)
  routes/             # route definitions / route config (AppRoutes.jsx, route constants, maybe a ProtectedRoute wrapper)
  data/               # static demo data as .js files, mapped into components (see section 7)
  theme/              # design tokens ported from the RN app (colors.js, spacing.js, typography.js) or a single theme.css
  assets/             # logos, brand icons/pngs, illustrations
  App.jsx
  main.jsx
```

Notes:
- `common/` was explicitly requested as a folder for shared pieces; the above maps the RN project's `src/components/*.tsx` (generic) into `components/common/`, and `src/components/integrations/*` into `components/integrations/`.
- `data/` replaces the RN project's `src/utils/mockData.ts` and `src/utils/newBrandData.ts`; split those single files into topic-based `.js` files (see section 7) so each page/component imports only what it needs.
- `routes/` replaces the RN project's `src/navigation/*` (RootNavigator, AuthNavigator, MainTabNavigator, types.ts). On web this becomes React Router route definitions instead of stack/tab navigators.

---

## 5. Design system (color theme, typography, spacing)

Port these as exact design tokens — they are the entire visual identity of the app. Source: `src/theme/colors.ts`, `typography.ts`, `spacing.ts`.

### 5.1 Colors

```js
// theme/colors.js
export const colors = {
  // Brand
  primary: '#006B4F',
  secondary: '#00865F',
  primaryDark: '#00503B',
  primarySoft: '#EAF6F0',
  accent: '#FFD600',
  accentSoft: '#FFF6CC',

  // Surfaces
  background: '#F5F7F6',
  surface: '#FFFFFF',
  surfaceAlt: '#EFF3F1',

  // Text
  textPrimary: '#172923',
  textSecondary: '#687B73',
  textInverse: '#FFFFFF',

  // Borders / dividers
  border: '#E4EAE6',

  // Status
  success: '#168653', successSoft: '#E3F3EA',
  warning: '#B7791F', warningSoft: '#FBF3E4',
  error: '#C43D3D',   errorSoft: '#FBEAEA',
  info: '#2563EB',    infoSoft: '#EAF1FE',

  // Lead status identity colors (always paired with a text label, never color alone)
  status: {
    new:       { fg: '#2563EB', bg: '#EAF1FE' },
    contacted: { fg: '#B7791F', bg: '#FBF3E4' },
    qualified: { fg: '#6D4AA6', bg: '#F1ECF9' },
    converted: { fg: '#168653', bg: '#E3F3EA' },
    lost:      { fg: '#C43D3D', bg: '#FBEAEA' },
  },

  // Integration status identity colors
  integrationStatus: {
    connected:    { fg: '#168653', bg: '#E3F3EA' },
    disconnected: { fg: '#68756F', bg: '#EFF3F1' },
    expired:      { fg: '#B7791F', bg: '#FBF3E4' },
    error:        { fg: '#C43D3D', bg: '#FBEAEA' },
  },

  // Platform identity colors (fixed order, always shown with name + glyph)
  platform: {
    facebook: '#3B5FBD',
    instagram: '#C13C76',
    whatsapp: '#2FA84F',
    linkedin: '#0A66C2',
    googleAds: '#C68A1E',
  },
};
```

Brand voice: deep forest-green (`#006B4F`) primary, soft mint backgrounds (`#EAF6F0`), warm yellow accent (`#FFD600`) used sparingly on the welcome screen headline. Overall feel: clean, airy, "fintech/SaaS light mode," generous whitespace, soft green-tinted neutral background (`#F5F7F6`) rather than pure white, white cards with hairline borders (no heavy shadows — shadows are very subtle, 4–16px blur at 4–8% opacity).

### 5.2 Typography

Single font stack (system default is fine — no custom font is loaded in the RN app). Scale:

| Token | Size | Weight |
|---|---|---|
| h1 | 26px | 700 |
| h2 | 20px | 700 |
| h3 | 17px | 600 |
| body | 14px | 400 |
| bodyMedium | 14px | 600 |
| caption | 12px | 400 (textSecondary color) |
| captionMedium | 12px | 600 (textSecondary color) |
| label | 11px | 600 (textSecondary color, often with letter-spacing for uppercase tags) |

### 5.3 Spacing & radius

```js
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };
export const radius  = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
export const screenPadding = 20; // page horizontal gutter
```

### 5.4 Visual motifs to preserve

- **Decorative soft "blob" circles**: large, low-opacity (6–45%) circular shapes in `primarySoft` / `accentSoft` / `primaryDark`, absolutely positioned bleeding off the edges of hero sections (Welcome, Login, OTP, Profile, Settings, Notifications headers). Recreate as blurred/soft circular `div`s behind the hero content — purely decorative background texture.
- **Cards**: white surface, 1px `border` colored border, `radius.lg`/`xl` corners, very subtle shadow. This is the dominant content container across every page.
- **Pill buttons**: primary CTA buttons are fully rounded (`radius.pill`), solid `primary` background, white text, centered icon+label.
- **Status badges/pills**: colored text on a tinted background (never color-only — always paired with text), used for lead status, integration status, sample-data tag.
- **Progress bars / horizontal bars**: thin (8px), fully rounded track in `surfaceAlt`, filled bar in brand/platform color — used for integration health %, platform breakdown.
- **Simple bar chart**: vertical bars, value label above, axis label below, tallest bar highlighted in solid `primary`, others at ~33% opacity primary.
- **Ring/donut-style stat**: a circle with a thick colored border (not a true chart) showing a centered percentage — used for "Conversion Rate."
- **Avatars**: circular, initials-based, deterministic background color chosen by hashing the person's name against a fixed palette.
- **"Sample data" tag**: small pill with a warning-colored dot + "Sample data for this demo" (or page-specific variant) label — show this near any data-driven section so the site is clearly understood as a demo/prototype, consistent with the source app's intent.
- **Subtle entrance animations** (nice-to-have on web): staggered fade+slide-up on first render of hero/welcome/login/OTP/notifications content. Not required for a static site but matches the source app's feel if implemented with CSS transitions.

---

## 6. Pages / routes

Map each React Native screen to a web route. Suggested paths in parentheses.

### Auth flow (public, unauthenticated)
1. **Welcome / Landing** (`/`) — logo, headline "Grow Every Lead. Build Every Connection.", growth illustration, 3 feature bullets (integrations in one place / real-time insights / turn opportunities into growth), primary "Get Started" button, "Already have an account? Sign in" link.
2. **Login** (`/login`) — hero illustration with platform brand badges (Facebook/WhatsApp/LinkedIn/Google Drive corners + center card), step indicator (1 Email → 2 Verify OTP), form fields: Company code, Registered email, terms checkbox, "Send OTP" button, trust row ("Secure & Trusted"), demo disclaimer note.
3. **OTP Verification** (`/verify-otp`) — shows masked destination email + company code, step indicator (Email done → Verify OTP active), 4-digit code boxes, "Verify & continue" button, resend countdown (30s), "Back to Login" link, demo disclaimer.
   - *(Splash screen is a mobile-only loading screen — skip it on web, or optionally reuse its wordmark/tagline as a loading state.)*

> On submit of OTP, treat the user as authenticated (demo-only, no real validation — any 4 digits works) and route to the Dashboard.

### Main app (behind a simple client-side "authenticated" state — can be a mock/local flag, no real auth)
4. **Dashboard / Home** (`/dashboard`) — top bar (logo, search icon, notifications bell w/ dot, avatar), greeting, date-range filter chips (Today/Yesterday/Last 7 Days/Last 30 Days/Custom), "sample insight" card (top-scoring lead callout), 4 stat tiles (Total leads / Leads worked on / Pending leads / Converted), integration health progress bar, "Today's lead activity" bar chart, platform breakdown bars, integration alerts list, recent activity list (last 3, "View all" link).
5. **Leads** (`/leads`) — search bar, status filter chips (All/New/Contacted/Qualified/Converted/Lost), "N more filters applied · Clear" affordance, filter modal/drawer (Platform, Assigned employee, Received date range), list of lead cards, empty state.
6. **Lead Details** (`/leads/:leadId`) — avatar, name, company, deal value, call/email action buttons, status badge (tap/click to open status-change picker), contact info rows (email, phone, source platform, last contact, assigned to), editable notes block, recent activity timeline for this lead.
7. **Integrations** (`/integrations`) — subtitle, 5 primary platform rows (icon, name, connected/disconnected status + today's lead count, toggle switch) that link to detail pages, "More lead sources" grid of 10 additional brand tiles (connected badge overlay) that also link to detail pages.
8. **Integration Detail** (`/integrations/:platform`) — one shared layout reused for all 15 platforms: platform icon, connected/disconnected status pill, account name/ID card, Today/Yesterday/Total stat row, Leads Worked/Pending/Converted stat row, last sync + "Sync Now" button, API health row, Connect/Disconnect action button.
9. **Analytics** (`/analytics`) — tab chips (Overview/Sources/Conversion), conversion-rate ring stat, "Leads by day" bar chart, "Top sources" ranked list with % share per platform.
10. **Activity** (`/activity`) — filter chips (All/Leads/Syncs/Alerts), chronological activity feed (lead received, status updates, sync completed/failed, integration disconnected/reconnect-required), each row clickable through to the related platform or Leads page.
11. **Notifications** (`/notifications`) — "Mark all as read" action, list of notification cards (icon by status, unread dot/highlight, title, description, relative timestamp).
12. **Profile** (`/profile`) — avatar, name, email, role + organization badges, menu rows (My Account, Connected Accounts → Integrations, Activity Summary → Activity, Help & Support, About UpgrateFlow), Log Out button, demo disclaimer.
13. **Settings** (`/settings`) — profile summary header, Organization card (org name, allowed domains), Notification preferences card (3 toggles: new lead alerts, sync/connection alerts, weekly summary), App information card (version/build), Help & support row, Log out button (opens confirm modal).
14. **Help & Support** (`/help`) — search FAQs bar, Contact us card (Email support, Sales & demo requests, WhatsApp support — each with purpose text + value), security warning note, FAQ accordion list (8 Q&As, filterable by search), demo disclaimer.

### Navigation shell
- **Bottom tab bar on mobile / persistent sidebar or top nav on desktop** with 5 primary sections: **Home, Integrations, Analytics, Activity, Profile** (icons: home, connect/plug, trend-up, activity/pulse, user). This is the primary nav once "logged in."
- Secondary pages (Leads, Lead Details, Settings, Help & Support, Notifications, all Integration Detail pages) are reached via links/clicks from the primary pages and use a header with a back button + page title (`ScreenHeader` pattern: back arrow left, centered title, optional right-side icon action).

---

## 7. Data layer (`data/*.js` static files)

Recreate the RN app's `src/utils/mockData.ts` and `src/utils/newBrandData.ts` as separate topic files so components import only what they need:

- `data/leads.js` — array of lead objects + `employees` list + helper functions (`getLeadById`, `daysSince`, `formatCurrency`).
  ```js
  // shape per lead
  { id, name, company, email, phone, platform, status, value, score, receivedAt, lastActivityLabel, assignedTo, notes }
  ```
- `data/leadLabels.js` — `platformLabels`, `platformGlyphs`, `statusLabels`, lookup maps keyed by platform/status.
- `data/activity.js` — `recentActivity` array + `getLeadActivity(lead)` helper.
  ```js
  { id, type, title, description, timestampLabel, platform?, status: 'success'|'warning'|'error'|'neutral' }
  ```
- `data/notifications.js` — `notifications` array.
  ```js
  { id, title, description, timestampLabel, isRead, status, platform? }
  ```
- `data/dashboard.js` — `dashboardByFilter` keyed by `today | yesterday | last7 | last30 | custom`, each with `totalLeads, workedOn, pending, converted, connectedIntegrations, totalIntegrations, platformBreakdown[], hourlyActivity[]`; plus `dateFilterLabels`.
- `data/integrations.js` — `integrationDetails` (the 5 primary platforms) and `integrationAlerts`.
  ```js
  { connected, accountName, accountId, today, yesterday, total, workedOn, pending, converted, lastSyncLabel, apiHealthy }
  ```
- `data/extraIntegrations.js` — the additional 10 "more lead sources" brands (gmail, googleSheets, olx, housing, magicbricks, squareYards, justdial, indiamart, acres99, website) in the same `IntegrationDetailStats` shape, plus `NEW_BRAND_ORDER` and `newBrandLabels`.
- `data/user.js` — `currentUser` object: `{ name, initials, email, role, organization }`.
- `data/faqs.js` — the 8 FAQ entries used on Help & Support (`{ id, question, answer }`), plus contact info constants (support email, business email, support phone placeholder).

All values in these files are placeholder/sample data — keep the exact same numbers/names as the source app unless the user wants new copy, so the demo stays internally consistent (e.g., total leads, conversion math, per-platform counts already add up correctly in the source).

---

## 8. Shared components to build (`components/common/` and `components/integrations/`)

| Component | Responsibility | Key props (from source) |
|---|---|---|
| `Icon` | Small dependency-free icon set (home, connect, leads, activity, settings, search, bell, chevronRight/Left, phone, mail, calendar, trendUp, edit, close, check, warning, plus, logout, filter, more, shieldCheck, arrowRight, info, user, puzzle, rocket). On web, prefer a real icon library (e.g., lucide-react) mapped to the same name set, or recreate as inline SVGs — exact glyph fidelity isn't required, just consistent stroke weight/size. | `name, size, color` |
| `Avatar` | Circular initials avatar, deterministic color per name (hash → fixed palette of 6 colors). | `name, size` |
| `Badge` | Colored pill label (fg text color + bg tint), used for lead status / integration status. | `label, fg, bg` |
| `Card` | Generic white bordered rounded container, the base wrapper for most sections. | `children, style/className` |
| `SectionHeader` | Row with a title + optional right-aligned action link ("View all", "Manage", "View Integrations"). | `title, actionLabel?, onActionPress?` |
| `SampleDataTag` | Small pill: dot + "Sample data for this demo" (customizable label) — show near any demo numbers. | `label?` |
| `FilterChip` | Pill toggle button, active/inactive state, used for date/status/platform/tab filters everywhere. | `label, active, onPress` |
| `StatTile` | Icon + big number + label card, used in the 2x2 dashboard stat grid; optionally clickable. | `icon, value, label, tint?, onPress?` |
| `PlatformBar` | Labeled horizontal bar for per-platform counts. | `platform, count, maxCount, color` |
| `MiniBarChart` | Simple vertical bar chart with value-above/label-below per column, tallest bar highlighted. | `data: {label, value}[], height?` |
| `AlertBanner` | Inline warning/error banner row with icon + message, tinted background. | `message, severity: 'warning'|'error'` |
| `ActivityListItem` | Card row for one activity/timeline event: status icon, title, description, timestamp, optional platform tag, optional chevron if clickable. | `event, onPress?` |
| `NotificationListItem` | Card row for one notification: status icon, title (+ unread dot), description, timestamp, unread highlight styling. | `item` |
| `LeadCard` | Card summarizing one lead in a list: avatar, name/company, value, platform/last-activity/score meta row, status badge + assignee footer. | `lead, onPress` |
| `ScreenHeader` | Page header bar: optional back button (left), centered title, optional right icon action. | `title, showBack?, rightIcon?, onRightPress?` |
| `GrowthIllustration` | Decorative SVG/illustration used on the Welcome screen. | `height` |
| **`components/integrations/BrandLogo`** | Renders a platform/brand mark (png or svg) at a given size, with optional tint for monochrome marks. | `brand, size, tint?` |
| **`components/integrations/PlatformIcon`** | Square/circular badge wrapper around `BrandLogo` for list rows and detail hero. | `platform, size` |
| **`components/integrations/IntegrationDetailLayout`** | The one shared template reused for all 15 integration detail pages (hero + account card + stat rows + sync row + connect/disconnect button). | `brand, title` |

Also recreate simple presentational pieces used inline in pages rather than as standalone files if preferred: step indicators (1-2 step "Email → Verify OTP"), OTP digit boxes, toggle/switch rows (label+description+native-style switch), confirm/logout modal, filter bottom-sheet/drawer, FAQ accordion item.

---

## 9. Brand/platform catalog

Primary 5 platforms (always shown first, with toggle switches on Integrations page):
`facebook, instagram, whatsapp, linkedin, googleAds` — brand colors: `#3B5FBD, #C13C76, #2FA84F, #0A66C2, #C68A1E`.

Additional 10 "more lead sources" (grid tiles): `gmail, googleSheets, olx, housing, magicbricks, squareYards, justdial, indiamart, acres99, website`.

Plus one decorative-only brand mark: `googleDrive` (used only in the Login hero illustration, not a real integration).

Every brand needs: its logo asset (png preferred/available from the source app's `src/assets/brands/`, copy them over), a display label, and — for the 15 real integrations — a full `IntegrationDetailStats` record in the data layer so its detail page renders real-looking numbers.

---

## 10. Interaction notes / behaviors to replicate

- Date-range filter chips on Dashboard swap the entire stats snapshot (`dashboardByFilter[key]`) — no page reload, just re-render with the selected slice.
- Leads page: search is client-side substring match on name/company; status chips, platform/assignee/date filters (in a modal/drawer) all AND together; show "N more filters applied · Clear" when any advanced filter is active; empty state when nothing matches.
- Lead Details: status badge opens a small picker (modal/dropdown) to change status client-side only (no persistence needed beyond local state); Notes block toggles between read view and an editable textarea.
- Integrations list: each of the 5 primary rows has its own connect/disconnect toggle switch (local state only); tapping the row (not the switch) navigates to that platform's detail page.
- Integration Detail: "Sync Now" is a no-op demo action (can show a toast/alert); Connect/Disconnect button flips local connected state and the status pill color.
- Notifications: "Mark all as read" clears all unread dots/highlighting client-side.
- Help & Support: FAQ search filters by question+answer text; each FAQ question expands/collapses its answer (accordion, single or multi-expand is fine).
- Settings: Log Out opens a confirm dialog before actually logging out (which should just route back to `/` or `/login`).
- Every page/section that shows numbers pulled from `data/*.js` should carry a visible `SampleDataTag` nearby, matching the source app's transparency pattern (e.g., "Sample leads for this demo," "Sample integration data for this demo," "Sample analytics for this demo (last 7 days)").

---

## 11. Responsive behavior

The source is a mobile app; the web version must adapt:
- Single-column, mobile-first layouts translate directly for small screens.
- On tablet/desktop widths, consider: a persistent left sidebar nav (replacing the bottom tab bar) with the same 5 sections; widen stat-tile grids to more columns; cap main content width (e.g., max 1100–1200px) and center it on very large screens; the Integrations "more lead sources" grid can grow from 3–4 columns (mobile) to 6–8 columns (desktop).
- Keep card-based, generously-padded, soft-cornered aesthetic at every breakpoint.

---

## 12. Explicitly out of scope

- Real authentication/OTP delivery, real backend/API integration, real OAuth connect flows for any platform — all demo-only, as in the source app.
- Push notifications, real-time sync, persistence beyond the current browser session (local component state is enough; localStorage is optional nice-to-have for things like "mark all read" or toggle states, not required).
- Pixel-perfect icon recreation — use a real web icon library mapped to the same semantic icon names instead of hand-rolled View-based icons.
