# Working in paid-ad-ops

Use PROJECT.md as the running checklist. Work through one phase and one testable step at a time. Explain the business purpose, technical mechanism, work completed, manual actions and validation evidence. Record blockers and distinguish observed platform results from simulations. Verify each component before advancing. Consult current official integration docs.

## Engineering conventions

- Keep the Next.js, TypeScript and Tailwind page simple. Prefer native platform tools for inspection. Keep workflow exports sanitized and importable.
- Use synthetic contacts and isolated test accounts. Keep secrets in server environment variables or workflow credentials. Never commit secrets, paste tokens in chat or expose privileged keys to the browser. Document variable names in .env.example as needed.
- Gate collection and delivery on consent. Keep contact data out of analytics, URLs and diagnostic logs. Limit database privileges, enable RLS on exposed tables and test denied access.
- Preserve first-touch attribution where allowed. Emit generate_lead only on confirmed success. Reuse one logical event ID across corresponding deliveries and record attempts separately. Make CRM retries and MQL processing idempotent.
- Reconcile eligible events after allowing for latency and counting differences. Use deterministic alerts. Test failures only behind protected development settings. Establish a baseline, inject, detect, diagnose, correct, verify and document recovery.
- Maintain README.md and docs progressively with setup, measurement plan, QA, troubleshooting and demo instructions. Record expected and actual outcomes without sensitive data.

## Scope

Follow the agreed weekend plan. Discuss expansions first. No ad spend, production changes, custom dashboards, branding, multi-tenancy, custom auth UI, diagnostic agents, revenue charts, Salesforce, LinkedIn CAPI, programmatic integrations, audience sync, feeds, automatic remediation or failure controls in the UI.

Use the project-specific Supabase token and project reference from .env.local for management commands. Avoid the unrelated default connector. Never deploy the management token.
