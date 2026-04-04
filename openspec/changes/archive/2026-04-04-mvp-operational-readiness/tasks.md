# Tasks: MVP Operational Readiness

## 1. Documentation Baseline

- [x] 1.1 Publish the root `README.md` with startup, commands, and validation steps.
- [x] 1.2 Expand `/.env.example` so it matches the real runtime contract.
- [x] 1.3 Record channel-specific requirements for `cmd` and `whatsapp` in the guide.
- [x] 1.4 Add a Bold variable acquisition guide that explains where each payment variable comes from.

## 2. Validation Guide

- [x] 2.1 Document the verification sequence for `tsc`, unit tests, integration tests, and the manual smoke flow.
- [x] 2.2 Document when `NEON_TEST_DATABASE_URL` is required and what happens when it is absent.
- [x] 2.3 Document the fallback behavior for Bold callback URLs and media configuration.
- [x] 2.4 Document the default webhook signature header and the `BOLD_WEBHOOK_SIGNATURE_HEADER` override.

## 3. Operator Handoff

- [x] 3.1 Review the guide for clarity and remove any stale or duplicated env entries.
- [x] 3.2 Confirm the OpenSpec proposal references the readiness checklist as the source of truth for handoff.
- [x] 3.3 Confirm the Bold setup guide separates provider credentials from app-owned configuration.
