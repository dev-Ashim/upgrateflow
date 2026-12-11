# Future API integration

What is needed to turn the prototype into a real product. Platform rules change often, so check the current official documentation before starting.

## 1. Backend first

Nothing below can be done safely in the browser. The backend needs:

- user accounts and roles
- a database for organizations, accounts, leads, integrations and logs
- encrypted storage for access tokens
- a queue for incoming leads and outgoing deliveries

## 2. Connecting platforms

**Use each platform's official sign-in (OAuth). Never ask for, store or reuse a user's password or browser session.**

```
User clicks Connect
  -> the platform's own sign-in page opens
  -> the user approves access
  -> the platform returns a code to our server
  -> our server swaps it for an access token and stores it encrypted
```

Tokens expire. The server should renew them early where the platform allows it, and otherwise mark the account **Expired** and alert the user.

| Platform | Main API | How leads arrive |
| --- | --- | --- |
| Facebook | Meta Graph API, Lead Ads | Webhook when a form is submitted |
| Instagram | Meta Graph API, the same Lead Ads system | Same webhook as Facebook |
| LinkedIn | LinkedIn Marketing API, Lead Gen Forms | Webhook or a scheduled check |
| WhatsApp | WhatsApp Business Platform (Meta) | Webhook when a customer starts a chat |
| Google Ads | Google Ads API, lead form data | Lead form webhook, or a scheduled check |

### Start these approvals early

They can take weeks and may block launch:

- **Meta:** business verification and app review for lead permissions
- **LinkedIn:** access approval for its lead API
- **Google:** a Google Ads API developer token and sign-in (OAuth) verification

Both require a public privacy policy.

## 3. Receiving leads

1. Check that the webhook really came from the platform.
2. Save the raw message, then reply quickly.
3. Fetch the full lead, and match it to an account and organization.
4. Ignore a lead that was already received, using the platform's own lead ID.
5. Run a regular check for anything the webhooks missed.

## 4. Sending leads to a CRM or ERP

One general system covers every customer. Each stores an address, a method, credentials and a field map. This is already designed on the Integrations page.

- Retry failures with growing gaps, then mark as **Failed**.
- Sign each message so the customer can verify it.
- Send a unique ID so a retry does not create a second lead.
- Block private and internal network addresses, so the feature cannot be used to attack our own servers.

A read API (`GET /v1/leads`) can be added for customers who prefer to fetch leads themselves.

## 5. Billing

Count each billable lead once, when it is stored. Keep that record separate, so editing or deleting a lead never changes a past bill. Add a payment provider only after prices are final.

## 6. Privacy

Leads are personal data. Before launch, get legal advice on India's Digital Personal Data Protection Act and the platforms' own data rules. Plan for consent, deletion requests, how long data is kept, and who can see it.

## Where this touches the code

| Prototype file | Replace with |
| --- | --- |
| `context/AppContext.jsx` | API calls |
| `routes/AuthContext.jsx` | Real login session |
| `components/accounts/ConnectWizard.jsx`, first step | A redirect to the platform's sign-in |
| `data/mock*.js` | Remove |

## Suggested order

1. Backend, login and database
2. Facebook and Instagram, which share one system
3. CRM and ERP delivery
4. Google Ads
5. Billing
