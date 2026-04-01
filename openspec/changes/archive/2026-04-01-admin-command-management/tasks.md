## 1. Command Routing and Authorization

- [x] 1.1 Define the admin command router and command parsing grammar.
- [x] 1.2 Add admin authorization based on `ADMIN_PHONE_NUMBERS`.
- [x] 1.3 Add help output and invalid-command handling.
- [x] 1.4 Add unit tests for routing and authorization.

## 2. Product Commands

- [x] 2.1 Add product list command and WhatsApp-friendly formatting.
- [x] 2.2 Add product update command wiring to the catalog service.
- [x] 2.3 Add availability toggle command for products.
- [x] 2.4 Add tests for product command parsing and service calls.

## 3. Order Commands

- [x] 3.1 Add order list and order detail commands.
- [x] 3.2 Add order status update command wiring to the order service.
- [x] 3.3 Add order summary formatting for mobile use.
- [x] 3.4 Add tests for order command parsing and status transitions.

## 4. Integration and Bootstrap

- [x] 4.1 Route `@admin` messages away from the sales mindset.
- [x] 4.2 Wire admin services into the application bootstrap and load `ADMIN_PHONE_NUMBERS`.
- [x] 4.3 Add integration tests for admin command execution.
- [x] 4.4 Document the supported admin command set and configuration.
