# Orbit OS architecture

Orbit OS is a mobile-first web operating system shell with an optional Android compatibility runtime.

## Product layers

1. **Orbit Shell (Next.js on Vercel):** launcher, window/app lifecycle, lock screen, settings, notifications, accessibility, responsive mobile viewport.
2. **Orbit System Services (Next.js API + FastAPI):** device profiles, authenticated device commands, APK upload hand-off, runtime health and metadata.
3. **Android Runtime (Linux VPS):** one isolated Android container per virtual device. Redroid is the initial runtime candidate; it requires a compatible Linux kernel and Binder support.
4. **Viewer/Control Gateway (VPS):** authenticated browser streaming and input relay. The gateway must keep ADB private and must never expose port 5555 publicly.
5. **Data:** Supabase stores device metadata only. User files and app data need a separately designed storage policy and per-user authorization before production.

## Own OS vs Android compatibility

Orbit Shell is the original operating-system experience. It is not an Android fork or a replacement Android kernel. Android compatibility is supplied by a separately deployed Android runtime. APK execution, Play Store, hardware sensors and native Android APIs are unavailable until that runtime and its viewer/agent are deployed and tested. Google Mobile Services/Play Store require appropriate Google licensing and device certification; do not bundle unofficial GMS images.

## Runtime lifecycle

- Create: API creates a device record in `provisioning` state.
- Provision: trusted VPS orchestrator allocates an isolated Android container and private runtime agent.
- Ready: health checks succeed; API stores private runtime URL and viewer URL and changes status to `ready`.
- Control: browser talks to the authenticated API; API forwards allow-listed commands to the private runtime agent.
- Delete: stop and remove the container, revoke viewer credentials, then remove metadata.

## Security requirements

- Keep Supabase service-role key, API keys and runtime tokens server-side only.
- Do not expose ADB or runtime-agent ports publicly.
- Use per-device authorization, short-lived viewer credentials, HTTPS/WSS, rate limits and upload limits.
- Validate APK size/type and never execute uploaded packages on the API host.
- Add user authentication and ownership checks before making this a multi-user service. The current shared API key is a project bootstrap mechanism, not end-user authentication.

## Deployment boundaries

- Vercel hosts the Next.js shell and API proxy.
- Render hosts the control API and Supabase metadata integration.
- A Linux VPS with compatible kernel support hosts Android containers and the viewer gateway.
- Vercel and Render are not Android virtualization hosts.

## Milestones

1. Orbit Shell and device-profile management (current foundation).
2. Persistent system settings, lock screen, notifications and browser-side file import/export.
3. VPS runtime agent with strict authentication and health reporting.
4. Android container provisioning and lifecycle orchestration.
5. Secure browser streaming and touch/keyboard input.
6. APK installation, per-device storage and multi-device isolation.
7. User accounts, quotas, audit logs, backups and operational monitoring.
