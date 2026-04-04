## ADDED Requirements

### Requirement: The media module can select a storage provider by environment
The system MUST choose the media storage provider from configuration so the same code can run with local filesystem or Supabase Storage.

#### Scenario: No storage provider is configured
- **WHEN** the application starts without `MEDIA_STORAGE_PROVIDER`
- **THEN** the system MUST use the local filesystem provider

#### Scenario: Supabase provider is configured
- **WHEN** `MEDIA_STORAGE_PROVIDER=supabase`
- **THEN** the system MUST initialize the Supabase storage provider

### Requirement: The Supabase storage provider writes media to a configured bucket
The system MUST be able to store and delete media objects in a Supabase bucket configured through environment variables.

#### Scenario: A valid file is uploaded with Supabase selected
- **WHEN** the media service receives a valid image file and Supabase is the active provider
- **THEN** the system MUST upload the file to the configured bucket and return a usable public URL

#### Scenario: A stored Supabase asset is removed
- **WHEN** a product image is deleted and Supabase is the active provider
- **THEN** the system MUST delete the object from the configured bucket

### Requirement: Media configuration exposes the Supabase runtime contract
The system MUST document and read the environment variables required to initialize Supabase storage.

#### Scenario: Supabase runtime variables are present
- **WHEN** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_BUCKET_NAME` are defined
- **THEN** the provider MUST initialize successfully

#### Scenario: A sensitive Supabase credential is missing
- **WHEN** the service starts with `MEDIA_STORAGE_PROVIDER=supabase` and a required Supabase variable is missing
- **THEN** the system MUST fail fast with a configuration error

### Requirement: Supabase storage has integration coverage
The system MUST include integration tests that validate the real Supabase provider contract when the required environment is available.

#### Scenario: Integration credentials are available
- **WHEN** the integration suite has `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_BUCKET_NAME`
- **THEN** it MUST upload an object, verify it can be addressed, and delete it afterward

#### Scenario: Integration credentials are missing
- **WHEN** the integration suite does not have the required Supabase variables
- **THEN** the Supabase integration tests MUST skip instead of failing the entire suite

