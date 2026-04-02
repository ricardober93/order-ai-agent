## Why

The MVP already has the sales, orders, payments, and scheduling foundation, but it is still missing two business-critical pieces: a durable customer profile layer and a first-class media layer for product images. Without them, the bot cannot reliably recognize returning buyers, preserve delivery details, or manage product visuals in a structured way.

## What Changes

- Add a `customers` capability to persist and enrich WhatsApp customer profiles.
- Add a `media` capability to upload, validate, store, replace, and remove product images.
- Connect customer identity resolution into the WhatsApp flow so every conversation can start from a normalized customer record.
- Add application services for customer lookup, profile updates, and default address management.
- Add a storage abstraction for media with an MVP filesystem implementation.
- Reuse the existing `imageUrl` field on products so media becomes the source of truth for catalog images.
- Add validation, tests, and wiring for both modules.
- **BREAKING**: customer-facing flows will now depend on a persisted customer record instead of treating every message as anonymous.

## Capabilities

### New Capabilities
- `customers`: customer identity resolution, profile persistence, default address management, and chat-friendly customer context.
- `media`: product image upload, validation, storage, replacement, removal, and URL generation.

### Modified Capabilities
- None

## Impact

- New application and infrastructure code under `src/modules/customers/` and `src/modules/media/`.
- Updates to chat controllers and bootstrapping so customer records are created or loaded before sales flows continue.
- Product management paths will use the media service to attach image URLs to products.
- New tests for customer lookup/update behavior and image upload/storage behavior.
- Environment configuration for media storage path and public base URL.
