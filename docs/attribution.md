# Alderpath first-touch QA

Use synthetic campaign labels only. Never put contact details into a URL, including UTM values.

1. Run `npm run dev` and open a fresh browser profile at `http://localhost:3000/?utm_source=search&utm_medium=cpc&utm_campaign=pilot&gclid=test123`.
2. Inspect Application → Local Storage for the site. Before a choice there should be no `alderpath.measurement.v2` entry. Decline should store only the decision and expiry.
3. Reopen privacy preferences and accept on that URL. Inspect first_touch for search, cpc, pilot, test123, a timestamp, consent, the landing origin and path, and only the referring origin if available.
4. Visit `/?utm_source=social` in the same browser. The original source should still be search. Reopening preferences and accepting again should not replace it.
5. Decline through preferences. Verify first_touch disappears. Localhost never loads GTM. The Vercel site loads GTM only after opt-in. Advertising permissions remain denied.

This measures the first page where the visitor opts in. A direct visit counts. Earlier unconsented visits cannot be reconstructed. The 30-day window is a lab default. An expired record is removed on the next read. Browser storage can be cleared or blocked and is not authoritative for conversion eligibility. The prior labConsent flag does not grant this new permission.

Run `node --test tests/attribution.test.mjs` with Node 24 for simulated storage checks. These checks do not prove browser or platform delivery.

## Browser data layer

Run `npm run build && npx playwright test` with Chrome installed. Inspect `window.dataLayer` in DevTools on localhost. Acceptance produces one page_view per page load. The first input produces form_start once per form attempt, including retries until success. A successful simulated response produces generate_lead using the server response ID. A new request after success starts a fresh attempt. Declining prevents future pushes. Withdrawal does not erase events already observed on that page.

Each event carries event_id, simulated=true, page_path without query or fragment, and form_id (demo_request or null). Attribution stays in local storage. Never forward simulated events to production destinations. Before connecting GTM, configure consent defaults, avoid duplicate automatic page and form events, and restrict test routing to isolated destinations. Do not replay historical events after consent changes.
