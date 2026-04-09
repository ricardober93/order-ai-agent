## 1. Domain Layer - Order Types

- [x] 1.1 Add `AWAITING_DEPOSIT` to `ORDER_STATUS` constant in `OrderTypes.ts`
- [x] 1.2 Add `depositAmount`, `depositPaid`, and `remainingAmount` fields to `IOrderData` interface
- [x] 1.3 Add `awaiting_deposit` to `OrderStateTransitions` with valid transitions to `PENDING_PAYMENT`, `CANCELLED`

## 2. Domain Layer - Order Entity

- [x] 2.1 Add getter methods for `depositAmount`, `depositPaid`, `remainingAmount`
- [x] 2.2 Modify `confirmOrder()` to set initial deposit state and calculate amounts
- [x] 2.3 Add `markDepositAsPaid()` method that transitions to `PENDING_PAYMENT`
- [x] 2.4 Add `validateDepositAmount(amount: Money)` method to verify payment matches expected deposit
- [x] 2.5 Add `canModifySize()` method that returns `false` when `depositPaid` is `true`

## 3. Application Layer - SalesAssistantModule

- [x] 3.1 Modify `confirmOrder()` to create order in `AWAITING_DEPOSIT` state
- [x] 3.2 Modify `createPaymentLink()` to generate link for `depositAmount` when in `AWAITING_DEPOSIT` state
- [x] 3.3 Add validation to block flavor/size selection before deposit is paid
- [x] 3.4 Add method to generate remaining payment link at delivery

## 4. Application Layer - Payment Service

- [x] 4.1 Modify `createPaymentLink()` to accept optional `amountOverride` parameter
- [x] 4.2 Update webhook handling to detect deposit vs full payment
- [x] 4.3 Add logic to handle overpayment (apply excess to remaining amount)

## 5. Tests - Unit Tests

- [x] 5.1 Add test for `AWAITING_DEPOSIT` state transitions in `Order.unit.test.ts`
- [x] 5.2 Add test for deposit amount calculation (exactly 50%)
- [x] 5.3 Add test for deposit validation (correct amount, wrong amount, overpayment)
- [x] 5.4 Add test for blocking size changes after deposit paid
- [x] 5.5 Add test for `SalesAssistantModule` confirming order creates deposit state

## 6. Integration Considerations

- [ ] 6.1 Verify database migration adds new columns (run existing migrations)
- [ ] 6.2 Verify Bold webhook payload includes amount for deposit detection
