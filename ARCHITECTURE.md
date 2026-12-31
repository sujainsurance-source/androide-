# DroidCloud architecture

## Components

- **Vercel / Next.js**: dashboard, device selector, phone viewer frame, file/APK controls and settings UI. It never boots Android.
- **Render / FastAPI control API**: authenticated device registry and control-plane proxy. It stores no Android disk images and does not run privileged containers.
- **Supabase Postgres**: persistent device metadata (`backend/schema.sql`). Keep the service-role key only in Render secrets.
- **Android runtime host**: compatible Linux VM running one Redroid Android 15 container per device. Requires binder/binderfs and privileged container support.
- **Viewer + runtime agent**: separately secured HTTPS browser streaming/control gateway. The viewer is not included in this starter and must be deployed on the runtime host/private network.

## Feature mapping

| Feature | Implementation |
|---|---|
| Play Store | Requires licensed/certified GMS image or provider; not promised by vanilla Redroid |
| Install APK | Upload endpoint forwards APK to private runtime agent; agent must run `adb install` after validation |
| File Manager | Android Files app inside the guest, or a file-browser UI backed by scoped runtime APIs |
| Browser | Browser installed in the guest image; internet access policy controlled by runtime host |
| Settings | Android Settings app inside the guest |
| Virtual Keyboard | Viewer input bridge / Android IME; host page may show an on-screen keyboard |
| Camera Simulation | Runtime agent must provide a virtual camera source; support varies by image/kernel |
| Multiple Devices | One isolated container + volume + viewer session per device |

## Deploy

1. Create a Supabase project; run `backend/schema.sql` in its SQL editor.
2. Deploy this repo to Render using `render.yaml`; set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS` (your Vercel domain), and keep generated secrets private.
3. Deploy the Next.js app to Vercel. Set `NEXT_PUBLIC_API_URL` to the Render API URL. Do not put service-role keys or runtime tokens in `NEXT_PUBLIC_*` variables.
4. Provision a compatible Linux VM for Redroid. The previous `deploy/docker-compose.yml` is a single-device base, not a multi-tenant production orchestrator.
5. Deploy an authenticated viewer/runtime agent. Add each device's private `runtime_url` and HTTPS `viewer_url` to the Supabase `devices` table.
6. Connect the dashboard to the API and viewer. Test with non-sensitive APKs first.

## Security requirements

- Use HTTPS for all browser-facing endpoints.
- Keep ADB, Docker, runtime agent and database service-role credentials private.
- Add real user authentication and per-user device ownership before public launch; this starter uses a shared API bearer token and is suitable only for a controlled prototype.
- Enforce upload limits, malware scanning, APK signature checks, quotas and audit logs before production.
- Do not provide arbitrary shell/ADB access to unauthenticated clients.

## Current implementation boundary

The FastAPI control API, Supabase device registry schema, and Render blueprint are included. A compatible Android VM, browser viewer, runtime agent, Google Play certification, and production user-auth system are not provisioned by this repository. Android device operations return an explicit unavailable response until a runtime agent is attached.
