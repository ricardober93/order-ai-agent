## Context

The current `media` module already separates upload logic from the storage implementation through `StorageProvider`. Today the default provider is local filesystem, and `ImageService` assumes a public base URL from configuration. That makes the module a good candidate for a simple storage switch without a large refactor.

The goal is to keep the MVP implementation small:

- local remains the default provider
- Supabase is opt-in through environment configuration
- the public bucket is used for product images so the returned URLs stay simple
- the image API stays unchanged for callers

## Goals / Non-Goals

**Goals:**
- Allow `media` to write product images to either local filesystem or Supabase Storage.
- Keep `ImageService` and catalog usage stable.
- Add env-based configuration with a minimal set of variables.
- Add integration tests that exercise the real Supabase provider when credentials are present.

**Non-Goals:**
- No private bucket or signed URL flow for the MVP.
- No image CDN abstraction.
- No migration tool for moving existing local files into Supabase.
- No admin UI for choosing providers at runtime.

## Decisions

### 1) Keep the `StorageProvider` abstraction as the switch point

Use the existing storage abstraction instead of pushing provider logic into `ImageService` or catalog.

**Rationale:** The codebase already has the right seam. That keeps the change small and reduces the risk of leaking Supabase details into business logic.

**Alternatives considered:**
- Put Supabase logic directly in `ImageService`: rejected because it mixes orchestration with infrastructure.
- Introduce a new media facade service: unnecessary for the MVP.

### 2) Make local filesystem the default provider

If `MEDIA_STORAGE_PROVIDER` is missing, the app should continue using the filesystem provider.

**Rationale:** This preserves current developer experience and avoids forcing Supabase credentials for local work.

**Alternatives considered:**
- Require Supabase in every environment: rejected because it makes development and quick testing harder.

### 3) Use a public Supabase bucket for the MVP

Configure Supabase Storage as a public bucket so product URLs are easy to generate and share.

**Rationale:** The bot needs direct URLs for product images, and the MVP does not need private asset delivery.

**Alternatives considered:**
- Private bucket with signed URLs: more secure, but unnecessary complexity for the MVP.

### 4) Keep public URL generation outside the provider

Continue using `MEDIA_PUBLIC_BASE_URL` for URL composition, even when the underlying storage is Supabase.

**Rationale:** This keeps the provider focused on write/delete operations and lets the deployment decide what URL should be exposed.

**Alternatives considered:**
- Let each provider compute its own public URL: workable, but it creates extra branching and slightly more surface area.

### 5) Add real integration tests for Supabase, but skip them when env is missing

Create tests that write a file to the bucket, verify it exists or is reachable, and delete it afterwards. Skip those tests if Supabase env vars are not present.

**Rationale:** This gives us confidence in the real service without making the whole suite impossible to run locally.

**Alternatives considered:**
- Mock Supabase only: rejected because the point is to validate the real storage service.
- Always require Supabase in CI: too strict for the MVP and local developer flow.

## Environment Contract

Suggested variables for the MVP:

- `MEDIA_STORAGE_PROVIDER=local|supabase`
- `MEDIA_STORAGE_DIR=uploads/media`
- `MEDIA_PUBLIC_BASE_URL=http://localhost:3000/media`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_BUCKET_NAME=wabot-media-3a3058`

Notes:

- `SUPABASE_SERVICE_ROLE_KEY` is the sensitive value that should live in secret storage.
- `SUPABASE_URL` is required for the provider to initialize.
- `SUPABASE_BUCKET_NAME` can default to `wabot-media-3a3058` for the MVP, but the name should stay configurable.

## Testing Strategy

### Unit tests

- validate provider selection logic
- validate `MediaConfig` reads defaults and overrides correctly
- keep `ImageService` tests mocked so they do not depend on Supabase or the filesystem

### Integration tests

- filesystem provider test: save and delete a file locally
- Supabase provider test: save and delete a file in the configured bucket
- skip Supabase tests automatically when `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or `SUPABASE_BUCKET_NAME` are missing
- keep the generated asset path deterministic enough to assert the prefix, but not the UUID suffix

### Contract expectations

- provider `save()` must persist the raw bytes
- provider `delete()` must remove the object without crashing when called repeatedly
- `ImageService.uploadProductImage()` must still return a usable public URL

## Risks / Trade-offs

- [Public bucket exposure] -> simpler URLs, but less access control.
- [Two deployment modes] -> small config complexity, but much less future refactor risk.
- [Integration tests with real Supabase] -> stronger confidence, but requires credentials in CI or local setup.
- [Keeping URL generation in config] -> simple now, but if the public URL shape changes later we may need one more env value.

## Migration Plan

1. Add provider selection to `media` with filesystem as the default.
2. Implement the Supabase provider behind the same `StorageProvider` contract.
3. Add env variables and document how to configure local vs Supabase.
4. Add integration tests for the Supabase provider with skip logic.
5. Run the suite in both modes and verify `ImageService` still returns a public URL that catalog can persist.

## Open Questions

- Should the Supabase bucket stay public for the whole MVP, or do we want to revisit signed URLs later?
- Should `MEDIA_PUBLIC_BASE_URL` remain the source of truth for URLs, or should the Supabase provider eventually own URL generation?
- Do we want to keep the local filesystem provider as the default even in production-like staging?

