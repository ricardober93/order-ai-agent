## 1. Core Scheduling Model

- [x] 1.1 Define the `Schedule` value object and weekly day-window types.
- [x] 1.2 Implement open/closed evaluation for a given timestamp and timezone.
- [x] 1.3 Implement next-open-time calculation for same-day and next-day closures.
- [x] 1.4 Add unit tests for boundary cases around midnight, weekends, and empty schedules.

## 2. Application Service and Persistence

- [x] 2.1 Create `ScheduleService` with `isOpen`, `getNextOpenTime`, and `assertBusinessOpen`.
- [x] 2.2 Add a repository for loading and saving the current business schedule.
- [x] 2.3 Add schedule validation for malformed hours, overlapping windows, and invalid timezone values.
- [x] 2.4 Add integration tests for storing and reading schedule configuration.

## 3. Flow Enforcement and Integration

- [x] 3.1 Add a middleware or guard that blocks customer-facing sales flows when the business is closed.
- [x] 3.2 Update the mindset/chat flow to return a helpful closed-state message instead of continuing the sale.
- [x] 3.3 Reuse `BusinessHoursError` so all closed-state failures share the same contract.
- [x] 3.4 Wire the scheduling service into the bot bootstrap and runtime entrypoints.

## 4. Verification and Rollout

- [x] 4.1 Add tests for closed-state messages and next-open-time wording.
- [x] 4.2 Add tests for schedule enforcement in order creation and payment initiation paths.
- [x] 4.3 Document the default schedule behavior and migration assumptions for the first deployment.
