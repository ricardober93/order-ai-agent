#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ROOT_DIR}/.env"
PROJECT_REF_FILE="${ROOT_DIR}/supabase/.temp/project-ref"
BUCKET_NAME="${SUPABASE_BUCKET_NAME:-wabot-media-3a3058}"

command -v supabase >/dev/null 2>&1 || {
  echo "supabase CLI is required" >&2
  exit 1
}

command -v jq >/dev/null 2>&1 || {
  echo "jq is required" >&2
  exit 1
}

if [[ ! -f "${PROJECT_REF_FILE}" ]]; then
  echo "Missing linked project ref at ${PROJECT_REF_FILE}. Run 'supabase link' first." >&2
  exit 1
fi

PROJECT_REF="$(tr -d '[:space:]' < "${PROJECT_REF_FILE}")"
if [[ -z "${PROJECT_REF}" ]]; then
  echo "Linked project ref is empty." >&2
  exit 1
fi

API_KEYS_JSON="$(supabase projects api-keys --project-ref "${PROJECT_REF}" --output json)"
SERVICE_ROLE_KEY="$(printf '%s' "${API_KEYS_JSON}" | jq -r '.[] | select(.id=="service_role") | .api_key' | head -n 1)"

if [[ -z "${SERVICE_ROLE_KEY}" || "${SERVICE_ROLE_KEY}" == "null" ]]; then
  echo "Could not resolve a service_role key for project ${PROJECT_REF}." >&2
  exit 1
fi

SUPABASE_URL="https://${PROJECT_REF}.supabase.co"
PUBLIC_BASE_URL="${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}"

tmp_env="$(mktemp)"
awk '
BEGIN {
  split("MEDIA_STORAGE_PROVIDER|MEDIA_STORAGE_DIR|MEDIA_PUBLIC_BASE_URL|MEDIA_MAX_FILE_SIZE_BYTES|MEDIA_ALLOWED_MIME_TYPES|SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_BUCKET_NAME", keys, "|")
  for (i in keys) drop[keys[i]] = 1
}
{
  if ($0 == "# Media storage." || $0 == "# Supabase media.") next
  if ($0 ~ /^([A-Z0-9_]+)=/) {
    key = $0
    sub(/=.*/, "", key)
    if (drop[key]) next
  }
  print
}
' "${ENV_FILE}" > "${tmp_env}"

{
  printf '\n# Media storage.\n'
  printf 'MEDIA_STORAGE_PROVIDER=supabase\n'
  printf 'MEDIA_STORAGE_DIR=uploads/media\n'
  printf 'MEDIA_PUBLIC_BASE_URL=%s\n' "${PUBLIC_BASE_URL}"
  printf 'MEDIA_MAX_FILE_SIZE_BYTES=5242880\n'
  printf 'MEDIA_ALLOWED_MIME_TYPES=image/jpeg,image/png,image/webp\n'
  printf '\n# Supabase media.\n'
  printf 'SUPABASE_URL=%s\n' "${SUPABASE_URL}"
  printf 'SUPABASE_SERVICE_ROLE_KEY=%s\n' "${SERVICE_ROLE_KEY}"
  printf 'SUPABASE_BUCKET_NAME=%s\n' "${BUCKET_NAME}"
} >> "${tmp_env}"

mv "${tmp_env}" "${ENV_FILE}"

echo "Updated ${ENV_FILE}"
echo "Project ref: ${PROJECT_REF}"
echo "Bucket name: ${BUCKET_NAME}"
echo "Public base URL: ${PUBLIC_BASE_URL}"
