# Customers and Media MVP

## Runtime Assumptions

- WhatsApp inbound messages provide a sender identifier that can be normalized into a Colombian phone number.
- Customer records are created lazily the first time a sender interacts with the bot.
- Product images are stored locally in the MVP environment and exposed through a public base URL.
- The application can read and write the local media storage directory at runtime.

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string.
- `WHATSAPP_BUSINESS_NUMBER`: WhatsApp business number used by the production controller.
- `ADMIN_PHONE_NUMBERS`: Comma-separated allow-list for admin commands.
- `MEDIA_STORAGE_DIR`: Local directory where uploaded images are stored.
- `MEDIA_PUBLIC_BASE_URL`: Public base URL used to generate product image links.
- `MEDIA_MAX_FILE_SIZE_BYTES`: Maximum allowed upload size for product images.
- `MEDIA_ALLOWED_MIME_TYPES`: Comma-separated MIME types allowed for product images.
- `MEDIA_STORAGE_PROVIDER`: `local` or `supabase`.
- `SUPABASE_URL`: Supabase project URL when `MEDIA_STORAGE_PROVIDER=supabase`.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key used for media writes.
- `SUPABASE_BUCKET_NAME`: Bucket name for product images, default example `wabot-media-3a3058`.

See also: [Supabase Media Setup](./supabase-media-setup.md)
