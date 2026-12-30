# Paid media operations lab

Alderpath is a fictional demo site. Start with the operator guides before running a workflow. Some tests send real requests to external platforms.

## Find the operator guides

Open the authorized agency Google Drive account. Go to **My Drive → SOPs → Paid Media Operations → 00 - Start here**. The index links to 22 unbranded Google Docs. If the folder is missing, confirm the work account and ask the folder owner for access.

The Google Docs are the master operator instructions. This repository tracks technical setup and test evidence. Updates between them are manual. Keep client records, access links and secrets out of this public repository.

| Task | Guides | Local reference |
| --- | --- | --- |
| Take over an account and document access | SOP-01 and 02 | [Project checklist](PROJECT.md) |
| Check consent and first-touch campaign data | SOP-10 and 11 | [Browser walkthrough](docs/attribution.md) |
| Set up web GTM, GA4, Meta Pixel, Stape, server GTM, CAPI and Google Ads | SOP-03 through 09 | [Measurement evidence](PROJECT.md) |
| Connect n8n, Supabase and HubSpot | SOP-12 through 14 | [Manual workflow and webhook check](docs/wf01.md) |
| Rehearse offline conversions and release checks | SOP-15 and 16 | [Open phases](PROJECT.md) |
| Monitor, investigate, recover and hand off | SOP-17 through 22 | [Outstanding operational tests](PROJECT.md) |

## What has been demonstrated

- **Analytics** — The deployed lab sent consented events through Stape to GA4. Local tests also cover independent Meta consent.
- **Meta** — A manual browser and direct server test delivered matching Lead IDs. Final deduplication remains unconfirmed.
- **CRM** — Manual WF01 stored a synthetic lead and updated its existing HubSpot contact with the native node. It uses a fixed fixture.
- **Webhook** — The separate check sends only a synthetic ID and simulation flag. Local mock tests passed. Hosted authentication and automatic form-to-CRM storage remain pending.

## First safe exercise

This documentation snapshot describes the working lab. The local WF01 exports, webhook check, manual Meta test and related scripts are pending a separate implementation commit. If a referenced file is missing from your checkout, mark that exercise Blocked and use the walkthrough only.

1. Open the project directory in Terminal with Node 24 and dependencies installed.
2. Run `node --test tests/*.test.mjs` for local checks. Read the pass and fail counts at the end.
3. Follow [first-touch QA](docs/attribution.md) with the optional webhook test key unset. Use fictional inputs only.
4. Record the observed result in the restricted QA register from SOP-01. Mark untested paths as blocked. Do not use a successful simulation as evidence of live delivery.
