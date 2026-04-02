## Context

The repo already has the core commerce flow for catalog, orders, payments, notifications, admin commands, and business hours. The two gaps that still block a cleaner MVP are:

- customer identity is only partially modeled, with a repository but no application-level service or chat wiring
- product images have a data field in catalog, but there is no media module that can validate, store, and manage those assets

This change is cross-cutting because it touches chat entrypoints, product management, storage, and the customer data model.

## Goals / Non-Goals

**Goals:**
- Persist and resolve a customer record from WhatsApp identity on every inbound conversation.
- Keep a default customer name and delivery address available to sales and order flows.
- Add a media module that can upload, validate, store, replace, and delete product images.
- Reuse the existing `imageUrl` field on products instead of introducing a new product image model.
- Keep the MVP implementation simple and local-first for storage.

**Non-Goals:**
- No web admin panel.
- No cloud storage provider in the MVP.
- No OCR, image analysis, or AI generation of product photos.
- No separate CRM or customer segmentation system.
- No new order/payment business rules beyond wiring the new modules into the existing flow.

## Decisions

- **Use the existing `customers` table and repository instead of introducing a new data model.**
  - Rationale: the schema already exists, so the fastest safe path is to add an application service around it.
  - Alternatives considered:
    - Store customer state inside chat sessions: rejected because order and payment flows need durable identity and address data.
    - Add a new customer aggregate/table: unnecessary for the MVP because the current schema already matches the required fields.

- **Create a `CustomerService` as the application entrypoint for customer resolution and profile updates.**
  - Rationale: controllers should not talk to the repository directly, and the sales flow needs a single place for normalize-or-create logic.
  - Alternatives considered:
    - Put resolution logic in controllers: rejected because it spreads business rules across entrypoints.
    - Embed it in order services: rejected because customer lifecycle is broader than a single order.

- **Implement media storage with a local filesystem adapter first.**
  - Rationale: it keeps the MVP deployable without external dependencies and is enough for product photos.
  - Alternatives considered:
    - Store blobs in Postgres: rejected because media payloads do not belong in the primary OLTP database for this use case.
    - Use Cloudinary or S3 now: rejected because it adds integration and credential complexity before product-market fit is proven.

- **Keep product image ownership in catalog and let media return the public URL.**
  - Rationale: catalog already owns `imageUrl`, so media should only manage the asset lifecycle and hand back a URL.
  - Alternatives considered:
    - Add a separate product image table: rejected because it duplicates the existing product field and complicates the MVP.
    - Store base64 inside the product entity: rejected because it bloats records and makes delivery to WhatsApp awkward.

- **Resolve customer identity at chat entry before continuing sales logic.**
  - Rationale: the system needs a durable customer record available early in the flow for address, name, and order creation.
  - Alternatives considered:
    - Resolve only when the user checks out: rejected because the bot needs customer context earlier for a better conversational experience.

## Risks / Trade-offs

- [Local filesystem storage] → Works well for MVP, but needs a later migration if images must be shared across multiple app instances.
- [Implicit customer creation] → Reduces friction, but can create sparse customer records if users send only one message.
- [No media cloud provider] → Keeps setup simple, but requires a future storage migration for production scale.
- [Image replacement deletes old assets] → Prevents orphan files, but a failed replacement flow could temporarily leave the product without an image if not ordered carefully.
- [Customer normalization assumptions] → WhatsApp sender IDs may vary by source format, so normalization must be strict and well-tested.

## Migration Plan

- Keep the existing customer table and product schema intact.
- Add application and infrastructure code for `customers` and `media`.
- Wire customer resolution into chat controllers behind the existing bot bootstrap.
- Introduce media storage configuration with safe defaults for local development.
- Roll out with feature flags or environment-based enablement only if image upload is exposed to real users immediately.
- Rollback is straightforward: remove the new wiring and leave the existing tables/data untouched.

## Open Questions

- Should media expose only file/URL services in the MVP, or also include a thin upload endpoint for future admin tooling?
- Should customer updates prefer the WhatsApp profile name when present, or keep the first known name unless explicitly changed?
- Should image uploads be limited to admin-originated actions only, or can support staff reuse the same service from other entrypoints?
