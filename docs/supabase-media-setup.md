# Supabase Media Setup

This guide shows how to configure the `media` module to use a Supabase bucket for product images.

## Prerequisites

- Supabase CLI installed
- You are logged in with `supabase login`
- The project is linked with `supabase link`
- The linked project has a public Storage bucket for product images

## Step by Step

### 1. Check the linked project

The linked project is stored in `supabase/.temp/project-ref`.

```bash
cat supabase/.temp/project-ref
```

### 2. Create or update the bucket

The MVP bucket name is `wabot-media-3a3058`.

The storage bucket should be public so product image URLs can be shared directly.

### 3. Generate the environment values

Run the helper script:

```bash
./scripts/bootstrap-supabase-env.sh
```

The script will:

- read the linked project ref from the Supabase CLI state
- fetch the `service_role` key for that project
- update `.env` with the correct media and Supabase variables

### 4. Verify the runtime configuration

After the script finishes, the `.env` file should contain:

- `MEDIA_STORAGE_PROVIDER=supabase`
- `SUPABASE_URL=https://<project-ref>.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY=<service_role_key>`
- `SUPABASE_BUCKET_NAME=wabot-media-3a3058`
- `MEDIA_PUBLIC_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public/wabot-media-3a3058`

### 5. Run the integration test

```bash
set -a && source .env >/dev/null 2>&1 && set +a && node --import=@yucacodes/ts --test tests/integration/media/SupabaseStorageProvider.int.test.ts
```

## Notes

- If the project changes, rerun the script so the `.env` values stay aligned.
- The bucket name can be changed later, but the script uses the MVP default by design.
- The script updates the live `.env` file and keeps `.env.example` as the template.

