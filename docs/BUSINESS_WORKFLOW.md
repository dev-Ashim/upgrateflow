# Business workflow

## The problem

A company gets 8 leads from Facebook, 10 from Instagram and 12 from Google Ads in one day. To use those 30 leads, someone must:

1. Log in to each platform.
2. Find the right lead form.
3. Download a separate CSV file from each one.
4. Join the files together.
5. Upload the result into a CRM or ERP.

This is slow, and leads go cold while they wait. An agency repeats it for every client.

It cannot be solved by building one connection per CRM either. Every company uses different software, so that would never end.

## The solution

```
Facebook  ──┐                      ┌──> Customer's CRM
Instagram ──┼──>  UpgrateFlow  ────┼──> Customer's ERP
Google Ads ─┘                      └──> CSV file
```

1. The business connects its ad accounts once.
2. Leads from all of them arrive in one list.
3. Each lead goes on to the CRM or ERP, or is downloaded as a CSV.

## Pending and transferred leads

Every lead is in one of two groups:

| Group | Meaning |
| --- | --- |
| **Pending** | Collected, but not yet sent to the customer's own software |
| **Transferred** | Sent by API, or downloaded as a CSV |

The customer chooses how to transfer:

1. **API:** they give us the address of their CRM or ERP, and we send the leads there.
2. **CSV:** they download a file and upload it themselves.

If an API transfer fails, the leads stay Pending. A transferred lead can be moved back to Pending.

## How the parts relate

```
User
 └── Organization (a company or client)
      ├── Advertising account (Facebook, Instagram or Google Ads)
      │    └── Page or campaign group
      │         └── Lead form
      │              └── Lead
      └── Integration (the CRM or ERP that receives the leads)
```

Rules that always apply:

- One user can manage many organizations.
- One organization can have many accounts on each platform.
- An integration can receive leads from all accounts or only chosen ones.
- The user chooses which accounts and lead forms to collect from.
- **Every lead keeps its original platform, account, campaign and form.** These cannot be edited.
- If an account moves to another organization, its earlier leads stay where they were.
- Disconnecting an account never deletes leads.

## How we earn money

Connecting accounts is free. We charge for two things:

| Charge | Sample price |
| --- | --- |
| Each lead processed | ₹0.50 or ₹1.00 |
| Monthly maintenance | ₹999 |

**These prices are examples. Final prices are not decided.** They can be changed on the Usage & billing page.

Example: 800 leads at ₹0.50 is ₹400. With ₹999 maintenance, the month costs ₹1,399.

The prototype does not bill for duplicates, exports or delivery retries. A duplicate is the same person arriving again on the same account.
