# TDD Strict Policy

This repository follows a strict test-first workflow for functional changes.

## Core Rules

1. Write the failing test first.
2. Implement the smallest change that makes the test pass.
3. Refactor only after the green run is stable.
4. Do not mark a task complete without test evidence.
5. Do not merge when the required CI gates are red or missing.

## Definition of Done

A task is only done when all of the following are true:

- The behavior is covered by a new or updated test.
- The test fails before the implementation and passes after it.
- `npm run tsc` passes when the change affects TypeScript code.
- The required CI checks pass.
- The PR checklist includes the evidence used to validate the change.

## What Requires Which Evidence

| Change type | Minimum evidence |
| --- | --- |
| Domain logic | Unit tests + typecheck |
| Application services | Unit tests + typecheck |
| Documentation only | No code tests required, but CI must stay green |
| Payments, webhooks, persistence, infrastructure, bootstrapping | Unit tests + `Integration Tests (Neon)` when the gate marks the change as sensitive |

## Sensitive Change Matrix

The `Integration Tests (Neon)` gate becomes mandatory when the diff touches any of these areas:

- `src/modules/payments/**`
- `src/controllers/*Webhook*.ts`
- `src/modules/**/infrastructure/**`
- `tests/integration/**`
- `src/bootstrap.ts`
- `src/run.ts`

If `NEON_TEST_DATABASE_URL` is missing for a sensitive change, the change is not considered fully validated.

## Exceptions

Exceptions are allowed only for urgent production incidents.

When an exception is needed:

- Link the incident or follow-up issue.
- Name the person approving the bypass.
- Document the rollback or remediation plan.
- Revisit the skipped gate before the change is considered finished.

## PR Checklist

Every PR should confirm:

- [ ] Test added first (RED)
- [ ] Implementation kept minimal (GREEN)
- [ ] Refactor did not break the tests
- [ ] `npm run tsc` passed when the change affected TypeScript code
- [ ] `Unit Tests` passed
- [ ] `Integration Tests (Neon)` passed or were not required by the gate matrix
- [ ] The PR description includes the test evidence

## Branch Protection Checklist

Use this when reviewing or updating `main` protection in GitHub:

- [ ] Require a pull request before merging
- [ ] Require status checks to pass before merging
- [ ] Required checks:
  - [ ] `Unit Tests`
  - [ ] `Integration Tests (Neon)`
- [ ] Require conversation resolution before merging
- [ ] Dismiss stale pull request approvals when new commits are pushed
- [ ] Restrict who can push to matching branches
- [ ] Do not allow bypassing the above settings

## Current High-Risk Backlog

The first areas to keep under the strict gate are:

- `src/modules/payments/**`
- `src/controllers/BoldWebhookController.ts`
- `src/modules/orders/infrastructure/**`
- `src/modules/catalog/**` if persistence or external contracts are added
- `src/modules/notifications/**` if delivery adapters are changed

## Flakiness Baseline

Neon-backed integration runs are serialized and guarded by three consecutive executions in CI.
That makes transient failures visible before merge and avoids false negatives from concurrent DDL on the same database.

## Verification Commands

```bash
npm run tsc
npm run test:unit
npm run test:integration:neon
```
