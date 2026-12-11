# Prototype limitations

## What really works

- All pages, search, filters and menus
- Editing leads, notes, statuses and follow-ups
- Adding organizations
- **CSV downloads, which are real files**
- Moving leads between Pending and Transferred
- Dashboard, report and billing numbers, calculated from the demo leads
- Saving changes in the same browser

## What is simulated

| Feature | What happens now |
| --- | --- |
| Login and registration | Any details are accepted. No account is created and no password is saved. |
| Forgot password | No email is sent. |
| Connecting an account | Shows sample accounts. Does not contact any platform. |
| Sync now | Waits a moment, then may add made-up leads. |
| Account status | Expired and error accounts are examples. |
| Test connection | Always passes, unless the address contains "fail" or "error". |
| Sending to a CRM or ERP | Nothing is sent. The lead moves to Transferred, unless the address contains "fail" or "error". |
| Notifications | A fixed list of examples. Preferences are saved but send nothing. |
| Billing | An estimate only. No payments. |

## About the demo data

- All companies, people and accounts are invented.
- Phone numbers start with 5, so they cannot be real Indian mobile numbers.
- Emails use `example.com`, which cannot receive mail.

## Known limits

- Data stays in one browser. It is not shared between people or devices.
- There are no user roles or permissions.
- Anyone who opens the app can see the demo. It is not secure, so **do not enter real customer data or real API keys.**
- Pages are not updated live. Leads arrive only when you sync, connect or reconnect.
- Past leads are not re-imported when a lead form is switched back on.
- Fonts load from Google Fonts. Without internet, a standard font is used.
