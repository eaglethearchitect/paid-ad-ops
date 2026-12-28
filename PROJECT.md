# Paid media operations lab

Trace one synthetic demo request from a simulated ad click to a qualified CRM lead. Explain which systems counted it and why. The [Understory role](https://www.understoryagency.com/careers/paid-media-operations-manager) makes measurement reliability, CRM feedback and incident diagnosis the priorities.

## Phase 01 · Readiness

- [x] Review role and scope. Use the connected repository name paid-ad-ops.
- [x] Verify GitHub admin access and fetch from origin. Initial remote empty. Local main, Node 24.20.0 and npm 11.19.0. Docker, n8n, Supabase and Vercel CLIs absent from PATH. Hosted setup can proceed without them.
- [x] Verify the local token against the Supabase Management API. The configured reference matches a healthy project. Database connectivity and write privileges remain untested.
- [x] Document operating rules and proposed hosting.
- [ ] Select or create an isolated Supabase project. Verify healthy status and a read-only SELECT 1 before schema work.
- [ ] Confirm account access below. Record any unavailable integration and agree on test substitutes.

## Account checklist

All rows below remain unverified. Use dedicated test resources. A connector listing alone does not establish account access.

| Service | Setup and evidence to collect |
| --- | --- |
| Vercel | Confirm permission to import this GitHub repo. Verify preview URL after the page exists. |
| GTM and GA4 | Confirm edit and publish access to lab web and server containers and editor access to a test GA4 property with a web stream. Record where to open Preview and DebugView. |
| Consent | Choose banner configuration and document allowed destinations for denied and granted states before tagging. |
| Google Ads | Check conversion action access. Simulate offline payloads only. |
| Meta | Confirm test dataset, Pixel, Test Events and CAPI credential access. Use labeled mock deliveries if unavailable. |
| Stape | Confirm server container hosting access and endpoint. Check DNS access if using a custom domain. |
| n8n | Confirm workflow editing, HTTPS webhooks and schedules. Test with synthetic input. |
| HubSpot | Identify a test portal with contact read/write, attribution properties and lifecycle change access. |
| Slack | Choose a private test channel and confirm webhook or app permissions before alert testing. |

## Proposed hosting

Use [Vercel Hobby](https://vercel.com/docs/plans/hobby) for an eligible personal demo, hosted Supabase for persistence, [n8n Cloud trial](https://n8n.io/pricing/) for webhooks and schedules, and [Stape Free](https://stape.io/pricing) for server GTM within its request allowance. This avoids maintaining a public tunnel or VM. Start the trial when workflows are ready. Export them before expiry. Recheck quotas before deployment. No hosting provisioned or paid plans selected.

## Build and validation sequence

- [ ] 02 · Create leads, events and incidents in PostgreSQL with constraints, indexes and restricted access. Build a responsive fictional B2B demo form with success confirmation.
- [ ] 03 · Test consent choices, first-touch UTMs, click IDs, landing page, referrer and timestamp across navigation. Inspect the data layer.
- [ ] 04 · Route page_view, form_start and generate_lead through web GTM. Check GA4 key events and eligible Ads tags. Failed forms must produce zero lead events.
- [ ] 05 · Inspect browser requests in server GTM Preview and log destination outcomes.
- [ ] 06 · Compare Meta Pixel and CAPI deliveries. Verify shared event name and ID for deduplication. Evaluate matching separately from delivery and attribution.
- [ ] 07 · WF01 validates submissions, stores leads and upserts HubSpot contacts. WF02 checks MQL eligibility and produces one simulated Google Ads offline record even on replay.
- [ ] 08 · WF03 compares successful submissions, browser and server deliveries, GA4, CRM and offline records. Account for consent, delays, missing IDs and duplicate attempts. Open one incident per unresolved issue, notify Slack and verify recovery.
- [ ] 09 · Independently mismatch Meta IDs, suppress GA4 leads and interrupt CRM sync in development. Capture evidence before and after each fix. Verify CRM retry creates no duplicate.
- [ ] 10 · Walk through a synthetic click to MQL, demonstrate an alert and recovery, and explain the business impact and root cause in plain language.

Next action is to confirm lab isolation and test database connectivity. No application code, migrations or tracking have been deployed.
