# Tasks: WhatsApp Order Bot Implementation

## Phase 1: Foundation (Week 1)

### T1.1: Setup Project Structure
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: None

- [x] Create module directory structure
- [x] Setup shared types and errors
- [ ] Configure database connection
- [ ] Create initial migration files

```
src/
├── modules/
│   ├── shared/
│   │   ├── types.ts
│   │   ├── errors.ts
│   │   └── events.ts
│   ├── catalog/
│   ├── orders/
│   ├── payments/
│   └── ...
```

**Acceptance Criteria**:
- Project compiles without errors
- Database connects successfully
- Module structure follows pattern established

---

### T1.2: Database Schema & Migrations
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T1.1

- [x] Create categories table
- [x] Create products table with JSONB modifier_groups
- [x] Create customers table
- [x] Create orders table with JSONB payment
- [x] Create order_items table with JSONB product_snapshot
- [x] Create payments table
- [x] Create business_config table
- [x] Add indexes on frequently queried columns

**SQL Files**:
- `migrations/001_initial_schema.sql`

**Acceptance Criteria**:
- All tables created successfully
- Foreign key constraints in place
- Indexes for phone_number, status, category_id

---

### T1.3: Shared Domain Types
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T1.1

- [x] Define Money type (cents-based)
- [x] Define PhoneNumber type with validation
- [x] Define base Entity and ValueObject classes
- [x] Define domain events structure
- [x] Define custom error classes (DomainError, ValidationError, NotFoundError)

**Files**:
- `src/modules/shared/types.ts`
- `src/modules/shared/errors.ts`
- `src/modules/shared/events.ts`

**Acceptance Criteria**:
- Types compile without errors
- Money handles calculations correctly
- PhoneNumber validates Colombian format (+57)

---

## Phase 2: Catalog Module (Week 1-2)

### T2.1: Product Domain Model
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T1.3

- [x] Create Product entity (Wabot pattern: extends Entity<IProductData>)
- [x] Create Category entity (Wabot pattern: extends Entity<ICategoryData>)
- [x] Create Modifier and ModifierGroup value objects
- [x] Implement price calculation with modifiers
- [x] Add validation for modifier combinations

**Note**: Following Wabot pattern - interfaces extend IStorableData, entities extend Entity<T>

**Files**:
- `src/modules/catalog/domain/Product.ts`
- `src/modules/catalog/domain/Category.ts`
- `src/modules/catalog/domain/Modifier.ts`
- `src/modules/catalog/domain/ModifierGroup.ts`

**Acceptance Criteria**:
- Product calculates total price with modifiers
- Modifier groups validate required/multiSelect constraints
- All domain objects immutable

---

### T2.2: Product Repository
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T2.1, T1.2

- [x] Implement ProductRepository (extends PgCrudRepository<Product>)
- [x] Implement CategoryRepository (extends PgCrudRepository<Category>)
- [x] Add findByCategory, findAvailable methods using JSONB queries
- [x] Add _type discriminator for queries
- [x] Add search and filter methods

**Files**:
- `src/modules/catalog/infrastructure/ProductRepository.ts` - With @singleton() decorator
- `src/modules/catalog/infrastructure/CategoryRepository.ts` - With @singleton() decorator

**Note**: Using Wabot PgCrudRepository pattern with JSONB queries:
- `(data->>'isAvailable')::boolean = true`
- `(data->>'categoryId') = $1`
- `(data->>'basePrice')::numeric BETWEEN $1 AND $2`

**Acceptance Criteria**:
- CRUD operations via PgCrudRepository working
- JSONB queries for filtering working
- _type discriminator set on create

---

### T2.3: Product Service
**Status**: ✅ Completed
**Priority**: Medium
**Dependencies**: T2.2

- [x] CreateProduct use case with validation
- [x] UpdateProduct use case with conflict detection
- [x] ListProducts use case with filters
- [x] ToggleProductAvailability use case
- [x] GetProductWithModifiers use case
- [x] CalculateProductPrice with modifier validation
- [x] DeleteProduct with cascade checks

**Files**:
- `src/modules/catalog/application/ProductService.ts` - With @singleton() decorator

**Note**: Service uses dependency injection via @singleton() decorator

**Files**:
- `src/modules/catalog/application/ProductService.ts`

**Acceptance Criteria**:
- Service methods tested
- Business rules enforced (unique names, valid prices)

---

## Phase 3: Orders Module (Week 2)

### T3.1: Order Domain Model
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T2.1, T1.3

- [x] Create Order entity with state machine (Wabot pattern)
- [x] Create OrderItem data interface (embedded in Order)
- [x] Implement state transitions with guards (OrderStateTransitions)
- [x] Add order expiration logic (30 min from confirmation)
- [x] Calculate totals with delivery fee

**Notes**: Following Wabot pattern - Order extends Entity<IOrderData>
**State Machine**: CART → PENDING_PAYMENT → PAID → PREPARING → READY → IN_TRANSIT → DELIVERED
**Terminal States**: DELIVERED, CANCELLED

**Files**:
- `src/modules/orders/domain/Order.ts`
- `src/modules/orders/domain/OrderItem.ts`
- `src/modules/orders/domain/OrderStateMachine.ts`

**State Machine**:
```
CART → PENDING_PAYMENT → PAID → PREPARING → READY → IN_TRANSIT → DELIVERED
  ↓         ↓
CANCELLED  EXPIRED
```

**Acceptance Criteria**:
- State transitions validate guards
- Totals calculate correctly with modifiers
- Expiration timestamp set for pending payments

---

### T3.2: Order Repository
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T3.1, T1.2

- [x] Implement OrderRepository (extends PgCrudRepository<Order>)
- [x] Add JSONB queries: findByCustomer, findByStatus, findPendingPayments
- [x] Add specialized queries: findToday, findActive, findByPaymentId
- [x] Add search: searchByPhone
- [x] Add statistics: getStatistics with aggregation

**Queries JSONB**:
- `(data->>'status') = 'pending_payment'`
- `(data->>'expiresAt')::timestamp < $1`
- `SUM((data->>'total')::numeric)` for revenue

**Files**:
- `src/modules/orders/infrastructure/OrderRepository.ts`
- `src/modules/orders/infrastructure/PostgresOrderRepository.ts`

**Acceptance Criteria**:
- Order with items saves atomically
- JSONB snapshots preserve product data at time of order
- Queries for admin dashboard working

---

### T3.3: Cart Service
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T3.2, T2.3

- [x] GetOrCreateCart for customer
- [x] AddItemToCart with modifiers validation
- [x] UpdateCartItemQuantity
- [x] RemoveItemFromCart
- [x] ClearCart
- [x] CalculateCartTotals

**Files**:
- `src/modules/orders/application/CartService.ts`

**Acceptance Criteria**:
- Cart persists across messages
- Modifiers validated against product groups
- Totals update correctly

---

### T3.4: Order Service
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T3.3

- [x] CreateOrderFromCart use case
- [x] ConfirmOrder use case (customer confirmation)
- [x] UpdateOrderStatus use case (admin)
- [x] CancelOrder use case
- [x] GetOrderHistory for customer
- [x] ListOrders for admin with filters

**Files**:
- `src/modules/orders/application/OrderService.ts`

**Acceptance Criteria**:
- Order creation validates cart not empty
- Status transitions fire domain events
- Order history returns chronological list

---

## Phase 4: Payments Module (Week 2-3)

### T4.1: Bold Integration Setup
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T1.3

- [x] Create Bold API client
- [x] Implement authentication with API key + secret
- [x] Define types for Bold API requests/responses
- [x] Setup webhook endpoint handler
- [x] Implement webhook signature verification

**Files**:
- `src/modules/payments/infrastructure/BoldClient.ts`
- `src/modules/payments/domain/BoldTypes.ts`
- `src/modules/payments/infrastructure/BoldWebhookHandler.ts`

**Acceptance Criteria**:
- API client creates payment links
- Webhook verification prevents spoofing
- Sandbox environment configurable

---

### T4.2: Payment Domain
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T4.1

- [x] Create Payment entity
- [x] Define PaymentRepository interface
- [x] Implement PostgresPaymentRepository
- [x] Handle Bold payment states mapping

**Files**:
- `src/modules/payments/domain/Payment.ts`
- `src/modules/payments/infrastructure/PaymentRepository.ts`

**Acceptance Criteria**:
- Payment states match Bold states
- Repository handles payment lifecycle

---

### T4.3: Payment Service
**Status**: 🟡 In Progress
**Priority**: High
**Dependencies**: T4.2, T3.4

- [x] CreatePaymentLink use case
- [x] ProcessPaymentWebhook use case
- [x] HandlePaymentExpired use case (cron)
- [ ] RetryFailedPayments (optional)

**Files**:
- `src/modules/payments/application/PaymentService.ts`

**Flow**:
```
1. CreatePaymentLink(order) → Bold API
2. Save checkout_url to payment
3. Return link to customer
4. Webhook received → Update order status to PAID
5. Notify customer and admin
```

**Acceptance Criteria**:
- Payment link generated with correct amount
- Webhook updates order and payment status
- Expired payments handled by cron job

## Phase 5: Notifications Module (Week 3)

### T5.1: Owner Notification Service
**Status**: ✅ Completed
**Priority**: Medium
**Dependencies**: T3.4

- [x] Create notification templates
- [x] Implement WhatsApp notification sender
- [x] NotifyNewOrder handler
- [x] NotifyPaymentReceived handler
- [x] NotifyStatusChange handler
- [x] Format order summary for WhatsApp

**Files**:
- `src/modules/notifications/NotificationService.ts`
- `src/modules/notifications/templates/OrderTemplates.ts`

**Templates**:
```
🆕 Nuevo pedido #{orderId}
💰 ${total}
📦 {items}
📍 {address}
⏱️ {status}

@admin order {orderId} status preparing
```

**Acceptance Criteria**:
- Notifications send to admin phone
- Messages formatted for mobile readability
- Include quick action commands

---

### T5.2: Customer Notification Service
**Status**: ✅ Completed
**Priority**: Medium
**Dependencies**: T5.1

- [x] OrderConfirmed template
- [x] PaymentReceived template
- [x] StatusUpdate template with visual progress
- [x] PaymentExpired template with new link option

**Files**:
- `src/modules/notifications/templates/CustomerTemplates.ts`

**Acceptance Criteria**:
- Status progress bar renders in WhatsApp
- Payment link clear and clickable
- Expiration warning sent 5 min before

---

## Phase 6: Admin Module (Week 3)

### T6.1: Admin Command Parser
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: None

- [ ] Parse @admin prefix
- [ ] Route commands to handlers
- [ ] Validate admin phone number
- [ ] Help command with available commands
- [ ] Error handling for invalid commands

**Files**:
- `src/modules/admin/AdminCommandRouter.ts`
- `src/modules/admin/commands/index.ts`

**Commands**:
```
@admin help
@admin add-product
@admin list-products
@admin update-price <id> --price=<amount>
@admin disable-product <id>
@admin orders [--today]
@admin order <id> status
@admin order <id> status <new-status>
```

**Acceptance Criteria**:
- Only admin phone can execute commands
- Invalid commands show help
- Commands are case-insensitive

---

### T6.2: Product Management Commands
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T6.1, T2.3

- [ ] AddProduct command (multi-step conversation)
- [ ] ListProducts command with pagination
- [ ] UpdatePrice command
- [ ] ToggleProductAvailability command
- [ ] Handle image upload for products

**Files**:
- `src/modules/admin/commands/ProductCommands.ts`

**Acceptance Criteria**:
- Multi-step product creation works via conversation
- Image saved and linked to product
- Price updates reflect immediately

---

### T6.3: Order Management Commands
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T6.1, T3.4

- [ ] ListOrders command with filters
- [ ] GetOrderDetails command
- [ ] UpdateOrderStatus command
- [ ] Format order list for mobile view

**Files**:
- `src/modules/admin/commands/OrderCommands.ts`

**Acceptance Criteria**:
- Admin can see today's orders
- Status update triggers customer notification
- Order details show all items with modifiers

---

## Phase 7: Scheduling Module (Week 3)

### T7.1: Business Schedule
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T1.2

- [ ] Create Schedule value object
- [ ] Implement isOpen() check with timezone
- [ ] GetNextOpenTime() for closed periods
- [ ] SaveSchedule command

**Files**:
- `src/modules/scheduling/domain/Schedule.ts`
- `src/modules/scheduling/ScheduleService.ts`

**Config Format**:
```json
{
  "monday": {"open": "08:00", "close": "18:00"},
  "tuesday": {"open": "08:00", "close": "18:00"},
  ...
}
```

**Acceptance Criteria**:
- Correctly identifies if business is open
- Returns next open time for closed periods
- Handles holidays (future feature)

---

### T7.2: Schedule Integration
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T7.1

- [ ] Check schedule before allowing orders
- [ ] Show "closed" message with next open time
- [ ] Schedule order for later option

**Files**:
- `src/modules/scheduling/ScheduleMiddleware.ts`

**Acceptance Criteria**:
- Orders blocked outside hours with helpful message
- Next open time calculated correctly

---

## Phase 8: Media Module (Week 3-4)

### T8.1: Image Handling
**Status**: 🔲 Pending
**Priority**: Low
**Dependencies**: T1.3

- [ ] Receive image from WhatsApp
- [ ] Validate image (size, format)
- [ ] Store image (local or cloud storage)
- [ ] Generate URL for product
- [ ] Handle image deletion/update

**Files**:
- `src/modules/media/ImageService.ts`
- `src/modules/media/StorageProvider.ts`

**Storage Options**:
- Local filesystem (MVP)
- Cloudinary (future)
- S3 (future)

**Acceptance Criteria**:
- Images saved with product ID reference
- URLs accessible from WhatsApp
- Invalid images rejected with message

---

## Phase 9: AI Mindset (Week 4)

### T9.1: Buen Mozo Mindset
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T2.3, T3.3, T4.3

- [ ] Create BuenMozoMindset class
- [ ] Implement dynamic context loading
- [ ] Load catalog summary for AI context
- [ ] Load business config (name, schedule)
- [ ] Define conversation workflow

**Files**:
- `src/mindsets/BuenMozoMindset.ts`
- `src/mindsets/config/MindsetConfig.ts`

**Context Injection**:
```typescript
async context(): Promise<string> {
  const catalog = await this.catalogService.getSummary()
  const schedule = await this.scheduleService.getCurrent()
  return `
    Negocio: ${config.businessName}
    Horario: ${schedule.today}
    Catálogo: ${catalog.categories}
    Productos destacados: ${catalog.featured}
  `
}
```

**Acceptance Criteria**:
- AI knows current catalog and prices
- AI respects business hours
- AI follows sales workflow
- AI uses "usted" consistently

---

### T9.2: Intent Recognition
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T9.1

- [ ] Define intents: ORDER, STATUS, HELP, HOURS, CATALOG
- [ ] Intent classifier in mindset
- [ ] Route to appropriate handlers
- [ ] Handle out-of-scope requests gracefully

**Files**:
- `src/mindsets/intents/IntentClassifier.ts`
- `src/mindsets/intents/handlers/`

**Acceptance Criteria**:
- Correctly identifies order intent
- Falls back to conversation for unclear intents
- Handles small talk appropriately

---

## Phase 10: Integration & Wiring (Week 4)

### T10.1: Chat Controller
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T9.2, T6.1, T5.1

- [ ] Create OrderChatController
- [ ] Integrate with Wabot framework
- [ ] Route admin commands
- [ ] Route customer messages to AI
- [ ] Handle image uploads

**Files**:
- `src/controllers/OrderChatController.ts`

**Flow**:
```
Message received
  ↓
Is from admin? → Route to AdminCommandRouter
  ↓ No
Check business hours → Return closed message if needed
  ↓
Load/create customer
  ↓
Check active cart/order
  ↓
Send to AI with context
  ↓
Process AI response (may trigger actions)
```

**Acceptance Criteria**:
- Controller handles all message types
- Admin commands bypass AI
- Images handled correctly

---

### T10.2: Application Bootstrap
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T10.1

- [ ] Wire all dependencies in container
- [ ] Register repositories
- [ ] Register services
- [ ] Setup webhook endpoints
- [ ] Configure environment variables

**Files**:
- `src/run.ts`
- `src/container.ts`

**Acceptance Criteria**:
- Application starts without errors
- Dependency injection working
- Webhooks registered

---

### T10.3: Webhook Endpoints
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T10.2, T4.1

- [ ] Create REST controller for Bold webhooks
- [ ] Create REST controller for Wabot webhooks (if needed)
- [ ] Implement webhook security verification
- [ ] Handle webhook errors gracefully

**Files**:
- `src/controllers/WebhookController.ts`

**Endpoints**:
```
POST /webhooks/bold
  → Verify signature
  → Process payment update
  → Update order status
  → Notify customer

POST /webhooks/wabot (if needed for media)
```

**Acceptance Criteria**:
- Webhooks verify signatures
- Payment updates process correctly
- Duplicate webhooks handled idempotently

---

## Phase 10.4: Sales Orchestration Wiring

### T10.4: Mindset Sales Module
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T9.1, T10.2

- [x] Create sales assistant mindset module with catalog, cart, order, and payment actions
- [x] Register the sales module in `MyMindset` so Wabot exposes tools to the LLM
- [x] Add request models with descriptions and validation for module arguments

**Files**:
- `src/modules/sales-assistant/SalesAssistantModule.ts`
- `src/modules/sales-assistant/index.ts`
- `src/mindsets/MyMindset.ts`

**Acceptance Criteria**:
- Module functions are discoverable by the framework
- Module methods resolve customer context from the active chat
- Sales actions can browse catalog, update cart, confirm orders, and create payment links

---

### T10.5: Bootstrap Module Registration
**Status**: ✅ Completed
**Priority**: High
**Dependencies**: T10.4

- [x] Import catalog, orders, payments, and notifications modules during application bootstrap
- [x] Keep admin, customer, media, and scheduling modules registered at startup

**Files**:
- `src/run.ts`

**Acceptance Criteria**:
- Shared business services are registered in the DI container at startup
- Sales assistant tools can resolve their dependencies when invoked

---

### T10.6: Sales Assistant Smoke Test
**Status**: ✅ Completed
**Priority**: Medium
**Dependencies**: T10.4, T10.5

- [x] Add a unit test that exercises catalog, cart, order confirmation, and payment link orchestration

**Files**:
- `src/modules/sales-assistant/SalesAssistantModule.unit.test.ts`

**Acceptance Criteria**:
- The orchestration module compiles and passes a focused smoke test

---

## Phase 11: Testing & Polish (Week 5)

### T11.1: Unit Tests
**Status**: 🟡 In Progress
**Priority**: Medium
**Dependencies**: All above

- [x] Test domain models (Product, Order)
- [ ] Test domain model (Payment)
- [x] Test state machine transitions
- [x] Test price calculations with modifiers
- [ ] Test repository methods

**Files**:
- `src/**/*.test.ts`

**Coverage Targets**:
- Domain: 90%
- Application: 80%
- Infrastructure: 60%

---

### T11.2: Integration Tests
**Status**: 🟡 In Progress
**Priority**: Medium
**Dependencies**: T11.1

- [ ] Test Bold API integration (sandbox)
- [x] Test database operations
- [ ] Test full order flow

**Files**:
- `tests/integration/`

**Acceptance Criteria**:
- [x] Integration tests run in CI
- [ ] Sandbox environment for payments

---

### T11.3: End-to-End Testing
**Status**: 🔲 Pending
**Priority**: High
**Dependencies**: T10.3

- [ ] Test complete order flow manually
- [ ] Test admin commands
- [ ] Test edge cases (expired payments, out of stock)
- [ ] Test with real WhatsApp number

**Test Scenarios**:
1. Happy path: Order → Pay → Deliver
2. Expired payment: Order → Wait → Expire → New link
3. Out of hours: Message → "We're closed"
4. Admin flow: Add product → Create order → Update status

**Acceptance Criteria**:
- All scenarios working
- Error messages clear
- Recovery paths functional

---

### T11.4: Documentation
**Status**: 🔲 Pending
**Priority**: Low
**Dependencies**: All above

- [ ] Write setup guide for new businesses
- [ ] Document admin commands
- [ ] Document environment variables
- [ ] Create troubleshooting guide

**Files**:
- `README.md`
- `docs/SETUP.md`
- `docs/ADMIN_GUIDE.md`

---

## Phase 12: Deployment (Week 6)

### T12.1: Docker Configuration
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T10.2

- [ ] Optimize Dockerfile
- [ ] Setup production environment variables
- [ ] Configure health checks
- [ ] Setup logging

**Files**:
- `Dockerfile`
- `docker-compose.yml`
- `.env.example`

---

### T12.2: Deployment
**Status**: 🔲 Pending
**Priority**: Medium
**Dependencies**: T12.1

- [ ] Deploy to staging environment
- [ ] Run E2E tests in staging
- [ ] Deploy to production
- [ ] Setup monitoring

**Acceptance Criteria**:
- Application running in production
- Webhooks receiving correctly
- Database migrated
- Logs flowing

---

## Summary

| Phase | Tasks | Duration | Priority |
|-------|-------|----------|----------|
| 1. Foundation | 3 | Week 1 | Critical |
| 2. Catalog | 3 | Week 1-2 | Critical |
| 3. Orders | 4 | Week 2 | Critical |
| 4. Payments | 3 | Week 2-3 | Critical |
| 5. Notifications | 2 | Week 3 | High |
| 6. Admin | 3 | Week 3 | High |
| 7. Scheduling | 2 | Week 3 | Medium |
| 8. Media | 1 | Week 3-4 | Low |
| 9. AI Mindset | 2 | Week 4 | Critical |
| 10. Integration | 3 | Week 4 | Critical |
| 11. Testing | 4 | Week 5 | High |
| 12. Deployment | 2 | Week 6 | Medium |

**Total**: 35 tasks over 6 weeks

**Critical Path**: T1.1 → T2.1 → T3.1 → T4.1 → T9.1 → T10.1 → T10.2 → T12.2
