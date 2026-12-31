# Android runtime host

This component is intentionally separate from Vercel and Render. Run it only on a Linux VM whose host kernel supports Android binder/binderfs and whose provider permits privileged containers. Render web services and Vercel serverless functions are not Android device hosts.

## Android 15 container (single-device proof of concept)

The repository's `deploy/docker-compose.yml` starts Redroid Android 15 and binds ADB to loopback. On a compatible Ubuntu host:

1. Install Docker Engine and verify binder support (`/dev/binder` or binderfs).
2. Start the container from `deploy/` with `docker compose up -d`.
3. Keep ADB bound to `127.0.0.1:5555`; never publish it to the public internet.
4. Deploy a separately secured WebRTC/noVNC-style viewer and a runtime agent on the same VM/private network.
5. Register the private runtime URL and HTTPS viewer URL for each device in Supabase `devices` table.

The runtime agent must implement authenticated `/action` and `/install-apk` endpoints. The control API forwards only a small allowlist of actions. Do not expose a Docker socket or arbitrary shell command endpoint to the public API.

## Multi-device

Use one isolated Redroid container, data volume, ADB port and viewer session per device. Allocate CPU/RAM/disk quotas per container. Store runtime/viewer URLs server-side. A single container is one Android device; multiple devices require multiple containers and sufficient VM resources.

## Google Play

Redroid/AOSP does not automatically include licensed Google Mobile Services or Play certification. Do not bundle Google Play binaries from unofficial sources. If Play Store is a hard requirement, use a properly licensed/certified Android image or a commercial cloud-device provider that explicitly supports Google Play.
