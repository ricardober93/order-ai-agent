## 1. Media Provider Selection

- [x] 1.1 Add `MEDIA_STORAGE_PROVIDER` to the media config with `local` as the default.
- [x] 1.2 Keep the existing filesystem provider as the local implementation.
- [x] 1.3 Wire provider selection in bootstrap so the app resolves the correct storage backend at startup.

## 2. Supabase Storage Provider

- [x] 2.1 Add a Supabase storage provider that implements the existing `StorageProvider` contract.
- [x] 2.2 Read `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_BUCKET_NAME` from the environment.
- [x] 2.3 Implement save and delete operations against Supabase Storage using the configured bucket.
- [x] 2.4 Keep the provider public-bucket friendly so returned product URLs remain simple.

## 3. Verification

- [x] 3.1 Add unit tests for provider selection and media config defaults.
- [x] 3.2 Add integration tests for the filesystem provider save/delete contract.
- [x] 3.3 Add integration tests for the Supabase provider that upload and delete a real object.
- [x] 3.4 Skip Supabase integration tests automatically when the required env vars are missing.

## 4. Documentation and Handoff

- [x] 4.1 Update `README.md` with local and Supabase media setup instructions.
- [x] 4.2 Add or update `/.env.example` with the new media and Supabase variables.
- [x] 4.3 Document the generated bucket name `wabot-media-3a3058` as the MVP default example.
- [x] 4.4 Cross-link the implementation with the MVP readiness and verification gate docs.
