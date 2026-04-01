# Tasks: MVP Operational Readiness

## 1. Documentation Baseline

- [ ] 1.1 Publish the root `README.md` with startup, commands, and validation steps.
- [ ] 1.2 Expand `/.env.example` so it matches the real runtime contract.
- [ ] 1.3 Record channel-specific requirements for `cmd` and `whatsapp` in the guide.

## 2. Validation Guide

- [ ] 2.1 Document the verification sequence for `tsc`, unit tests, integration tests, and the manual smoke flow.
- [ ] 2.2 Document when `NEON_TEST_DATABASE_URL` is required and what happens when it is absent.
- [ ] 2.3 Document the fallback behavior for Bold callback URLs and media configuration.

## 3. Operator Handoff

- [ ] 3.1 Review the guide for clarity and remove any stale or duplicated env entries.
- [ ] 3.2 Confirm the OpenSpec proposal references the readiness checklist as the source of truth for handoff.
