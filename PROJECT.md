# Lead Daemon paid media operations lab

Trace one synthetic demo request from a simulated ad click to a qualified CRM lead. Explain which systems counted it and why. The [Understory role](https://www.understoryagency.com/careers/paid-media-operations-manager) makes measurement reliability, CRM feedback and incident diagnosis the priorities.

## Phase 01 · Readiness

- [x] Review role and scope. Use the connected repository name paid-ad-ops.
- [x] Verify GitHub admin access and fetch from origin. Initial remote empty. Local main, Node 24.20.0 and npm 11.19.0. Docker, n8n, Supabase and Vercel CLIs absent from PATH. Hosted setup can proceed without them.
- [x] Verified Pay Per Lead is healthy and read-only SQL works. Public has 11 tables including leads. The paid_ad_ops schema is available.
- [x] Document operating rules and proposed hosting.
- [x] Checked existing tables for naming conflicts. Use separate lab tables in a proposed paid_ad_ops schema. Leave business data untouched.
- [ ] Confirm account access below. Record any unavailable integration and agree on test substitutes.

## Account checklist

Unless marked verified, access remains unconfirmed. Use dedicated test resources. A connector listing alone does not establish account access.

| Service | Setup and evidence to collect |
| --- | --- |
| Vercel | Verified GitHub import listing for eaglethearchitect/paid-ad-ops on main. Commit 1f5fece deployed at https://paid-ad-ops-ashy.vercel.app. Synthetic form acceptance verified. |
| GTM and GA4 | Verified Lead Daemon web GTM workspace and GA4 property (US Eastern, USD). Alderpath - Web stream created for the Vercel URL. Measurement ID verified. Tag installation and GA4 delivery verified. Web v3 and server v2 verified through Stape for GA4. |
| Consent | Local browser tests verified independent analytics and Meta choices, denial and withdrawal. The deployed analytics gate was tested separately. See docs/attribution.md. |
| Google Ads | Lead Daemon signup started. Account-only setup selected. Selected United States, New York time and USD. User completed billing. Account overview accessible. All campaigns showed zero with two filters active. Check for campaign skip and conversion action access. No ad spend. Simulate offline payloads only. |
| Meta | User created Testing and confirmed the dataset ID and token option are visible. Local checks found a numeric Pixel ID and a CAPI token. Test code present and format checked locally. Keep Meta actions manual. Manual test confirmed browser and server delivery. Use labeled mock deliveries if unavailable. |
| Stape | Hosted endpoint health and GA4 forwarding verified. Custom domain and persistent delivery logging unverified. |
| n8n | User confirmed n8n is self-hosted on a paid Render instance. The API returned HTTP 200 for an authenticated workflow listing. Hosted manual WF01 and native HubSpot update verified. Restart persistence, authenticated webhook delivery and schedules remain unverified. |
| HubSpot | Service key verified. Contacts and contact properties returned HTTP 200. Lifecycle stage includes MQL. Synthetic contact creation verified. Native existing contact update verified. Attribution mapping remains untested. |
| Slack | User confirmed channel setup. Use the n8n Slack node and store bot credentials in n8n. Verify chat:write and private channel membership before testing incident and recovery messages. Delivery unverified. |

## Proposed hosting

Use [Vercel Hobby](https://vercel.com/docs/plans/hobby) for an eligible personal demo, hosted Supabase for persistence, the existing paid Render instance running n8n for webhooks and schedules, and [Stape Free](https://stape.io/pricing) for server GTM within its request allowance. This avoids maintaining a public tunnel or VM. Verify workflows survive a restart before relying on scheduled alerts. Recheck quotas before deployment. No additional hosting provisioned.

## Build and validation sequence

- [x] 02 · Created paid_ad_ops.leads, events and incidents in Pay Per Lead. Applied SQL directly via Management API outside CLI migration history. Do not replay on this project. Rollback tests passed for submission and offline MQL uniqueness, shared event IDs, alert suppression and recurrence. All three tables empty with RLS enabled and no anon or authenticated access.
- [x] 02 · Verified the Alderpath procurement demo on Vercel. Lead Daemon manages measurement only. Form validation is simulated with no lead storage.
- [x] 03 · Local consent and first-touch logic implemented. Four storage tests passed. See docs/attribution.md for browser QA. No live tags enabled.
- [x] 03 · Verified first touch across navigation, mobile denial, withdrawal, simulated success, failed submission and retry in local Chrome. Three browser tests passed. No deployment or platform delivery.
- [x] 04 · Deployed consent-gated loader (1076d3c). Eight tests passed. Live synthetic submission produced all three data layer events once despite GTM DNS failure.
- [x] 04 · Created GTM configuration with GA4 initialization, explicit event trigger, simulated flag and event ID. Disabled automatic contact and event detection. Disabled GA4 enhanced form detection.
- [x] 04 · DNS recovered after VPN change. Preview and GA4 DebugView confirmed two loads, one form start and one simulated lead. GTM version 2 published. Fresh Chrome outside Preview saw no Google requests before consent and one HTTP 204 per expected event after opt-in, with IDs and simulation flags.
- [x] 04 · GA4 generate_lead enabled as a key event, counted once per event. Google Ads showed initial conversion setup. No synthetic event import or bidding changes. Post-change key event reporting pending.
- [x] 05 · Alderpath - Server on Stape Free, US East. Auto-upgrade deselected. Dashboard Running and /healthy returned HTTP 200 ok. Browser routing verified.
- [x] 05 · Server v2 and web v3 live. Server Preview showed GA4 client and 204 for each forwarded event. Fresh Chrome context saw one Stape HTTP 200 per event and no direct GA4 duplicates. Include service workers in network QA. Persistent delivery logging pending.
- [ ] 06 · Compare Meta Pixel and CAPI deliveries. Verify shared event name and ID for deduplication. Evaluate matching separately from delivery and attribution.
  - [x] Local simulation verified a shared Lead name and ID across mock Pixel and CAPI payloads. See manual delivery results below.
  - [x] Offline synthetic request preview passed with local settings. Repeat with `node --env-file=.env.local scripts/meta-preview.mjs`. No network delivery. Separate advertising consent is still needed for site events.
  - [x] Local Alderpath preferences separate Google Analytics and Meta advertising. Meta defaults off. Tested Meta-only persistence and withdrawal with analytics off. Live Meta delivery requires the separate local manual test below.
  - [x] Local form preview pairs browser trackSingle and server Lead using the accepted request UUID. Playwright uses synthetic settings. No Pixel SDK or Graph API call. See manual delivery results below.
- [ ] 07 · WF01 validates submissions, stores leads and upserts HubSpot contacts. WF02 checks MQL eligibility and produces one simulated Google Ads offline record even on replay.
  - [x] Local webhook transport check and inactive export prepared. Mocked receipt, rejection, network failure and production bypass checks passed. Hosted Header Auth validation and form persistence still pending.
  - [x] WF01 manual intake draft in workflows/wf01.json. Local validation passed. Pay Per Lead SQL replay produced one pending row from two attempts, zero after rollback. Verified the initial inactive four-node draft in hosted n8n with existing Pay-Per-Lead Postgres credential. Two hosted manual runs succeeded. Read-only verification found exactly one pending fixture with expected attribution and consent. Broader Postgres credential scope unverified. Webhook pending.
  - [x] Manual CRM sync confirmed. HubSpot rejected .invalid, then accepted a unique example.com fixture alias. Verified contact ID, first name and company against one synced lab row. Zero eligible retries. Forced retry verified below. Automatic skip tested locally.
  - [x] Replaced HTTP upsert with native HubSpot Contact Create/Update. Verified inactive hosted configuration and local receipt tests. Previous live sync used HTTP. Approved native test requeued only the synced fixture. HubSpot returned isNew=false. Verified one contact before and after, same ID, one synced lab row and refreshed sync timestamp.
- [ ] 08 · WF03 compares successful submissions, browser and server deliveries, GA4, CRM and offline records. Account for consent, delays, missing IDs and duplicate attempts. Open one incident per unresolved issue, notify Slack and verify recovery.
- [ ] 09 · Independently mismatch Meta IDs, suppress GA4 leads and interrupt CRM sync in development. Capture evidence before and after each fix. Verify CRM retry creates no duplicate.
- [ ] 10 · Walk through a synthetic click to MQL, demonstrate an alert and recovery, and explain the business impact and root cause in plain language.

Next action for Phase 07 is the [isolated webhook check](docs/wf01.md#local-webhook-transport-check) using SOP-12. Verify a matching receipt and rejection of invalid authentication before connecting storage. This check cannot write a lead.

### Phase 06 manual delivery check

Run `npm run meta:test` locally and open http://127.0.0.1:3271/ without query parameters. Use only the Testing dataset, synthetic details and a browser profile intended for testing. Save Meta advertising consent and submit the form. Only the separate **Send live Meta test** button initiates delivery. Stop with Control-C.

The local server sends a synthetic Lead directly to Graph API v25.0 with the server test code. It uses a fixed hashed synthetic email and browser user agent. After one acknowledged event, the browser requests a Pixel Lead with the same UUID. This bypasses Stape. Pixel traffic is real and has no server test code. Check both sources and deduplication in Events Manager before retrying. An acknowledgement does not establish matching, attribution or deduplication.

Local verification passed with mocked transports. Manual retest observed both Lead events with the same UUID, server first by one second. Both still showed Processed after refresh in Test Events. Dataset Overview showed no events at that check. Deduplication remains unverified. Normal development and production disable the send endpoint.

## Operator documentation

See the [operator starting guide](README.md) for the Drive location, SOP sequence and distinction between manual tests and automatic delivery.

- [x] Updated all 22 native Google Docs in place with numbered beginner instructions and a linked first-shift index. Checked the document text and navigation links. Independent operator walkthrough and untested platform procedures remain pending.
