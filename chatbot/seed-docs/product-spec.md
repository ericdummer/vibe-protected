# Product Features & Specifications

## Resident Portal — app.dummer.us

The resident portal is a web application for property residents and owners to manage their tenancy.

### Resident Features

- **Dashboard:** Overview of upcoming payments, open maintenance requests, and recent announcements.
- **Rent payment:** ACH and card payments accepted. Autopay enrollment available. Payment history downloadable as PDF.
- **Maintenance requests:** Submit, track, and close requests with photo attachments. Real-time status updates via in-app notifications.
- **Lease documents:** View and download signed lease, addenda, and move-in inspection reports.
- **Move-out checklist:** Interactive checklist for end-of-tenancy cleaning and repair requirements.
- **Chat support:** AI-powered chatbot for policy questions, document search, and FAQ answers (this feature).

### Property Manager Features

- **Unit overview:** Vacancy status, lease expiration calendar, and rent roll.
- **Maintenance queue:** Prioritized work orders with assignment and scheduling tools.
- **Resident communications:** Broadcast announcements and direct messaging.
- **Financial reporting:** Monthly income statements, expense summaries, and late-payment tracking.
- **Owner reports:** Automated monthly PDF statements sent to property owners.

### Owner Features

- **Portfolio summary:** Aggregate occupancy rates, revenue, and maintenance spend.
- **Document vault:** Inspection reports, insurance certificates, and compliance filings.
- **Vendor invoices:** Approved vendor invoices with payment status.

## Technical Specifications

- **Authentication:** AWS Cognito (email/password). SSO via Google available on enterprise plans.
- **Mobile:** Responsive web application. Native iOS and Android apps planned for Q3.
- **Availability SLA:** 99.9% monthly uptime for the resident portal.
- **Data residency:** All data stored in us-west-2 (Oregon, USA).
- **Accessibility:** WCAG 2.1 AA compliant.

## Pricing

| Plan | Units | Monthly Price |
|---|---|---|
| Starter | 1–10 | $49/month |
| Growth | 11–50 | $149/month |
| Professional | 51–200 | $349/month |
| Enterprise | 200+ | Custom |

All plans include unlimited residents and maintenance requests. Overage pricing applies for SMS notifications above 500/month.
