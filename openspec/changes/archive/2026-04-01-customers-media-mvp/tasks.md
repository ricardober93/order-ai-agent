## 1. Module Foundations

- [x] 1.1 Create the `src/modules/customers/application` and `src/modules/media` module structure with public `index.ts` exports.
- [x] 1.2 Add environment/config plumbing for media storage path and public base URL.
- [x] 1.3 Define the customer and media service interfaces needed by controllers and product flows.

## 2. Customers Module

- [x] 2.1 Implement `CustomerService` to resolve-or-create a customer from WhatsApp sender data.
- [x] 2.2 Add customer profile updates for name, default address, and address clearing.
- [x] 2.3 Add customer context helpers for chat and order flows.
- [x] 2.4 Wire customer resolution into the WhatsApp/chat controllers before the sales flow continues.
- [x] 2.5 Add unit tests for normalization, idempotent creation, updates, and missing-customer handling.

## 3. Media Module

- [x] 3.1 Implement a storage provider abstraction and a filesystem MVP provider.
- [x] 3.2 Implement image validation for MIME type, extension, and size.
- [x] 3.3 Implement `ImageService` for upload, replace, delete, and URL generation.
- [x] 3.4 Reuse the existing product `imageUrl` field when attaching media to catalog products.
- [x] 3.5 Add tests for successful upload, invalid files, replacement, and cleanup behavior.

## 4. Integration and Verification

- [x] 4.1 Wire the new services into application bootstrap and dependency injection.
- [x] 4.2 Update product-management paths to call the media service when changing product images.
- [x] 4.3 Add integration tests for customer resolution in the chat flow and product image handling end to end.
- [x] 4.4 Document the required environment variables and runtime assumptions for local development.
