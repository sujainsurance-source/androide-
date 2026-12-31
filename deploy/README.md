# Android runtime host (VPS)

Orbit OS is mobile-first and has two parts: the original Orbit Shell hosted on Vercel, and optional Android compatibility hosted on a Linux VPS. This folder starts the Android 15 container; it is not a complete browser viewer or runtime-agent implementation.

## Before provisioning

Use an Ubuntu 22.04/24.04 VPS whose provider explicitly permits privileged containers and whose host kernel exposes the Binder/BinderFS features required by Redroid. A practical starting point for one light device is 4 vCPU, 8 GB RAM and 50 GB SSD, but actual requirements vary. Verify kernel compatibility with the Redroid documentation before purchasing.

## Start the Android container

From this directory:

```bash
sudo docker compose pull
sudo docker compose up -d
sudo docker logs -f android15
```

Check the device locally:

```bash
adb connect 127.0.0.1:5555
adb devices
adb shell getprop ro.build.version.release
```

The compose file binds ADB to `127.0.0.1:5555` only. Do not change this to a public interface.

## Network and security

- Keep ADB and the runtime-agent ports on loopback or a private container network only.
- Never open TCP 5555 to the public internet.
- Do not expose the runtime agent directly. Put it on a private network and authenticate every request with a high-entropy token.
- Expose only an HTTPS/WSS viewer gateway protected by user/device authorization.
- Use firewall rules to deny inbound traffic by default.
- Keep API keys, Supabase service-role keys and runtime tokens server-side only.

## What is not implemented yet

The existing FastAPI control API can create device metadata and forward commands only after a private runtime URL has been assigned. It does not yet provision Redroid containers or provide a browser streaming service. The current Orbit OS browser interface is a shell/preview, not a live Android screen. Do not set a device to `ready` until Android boot, agent health, viewer connectivity and authorization have all passed.

## Required runtime-agent contract

The private agent should implement:
- `GET /health` — authenticated readiness and Android boot status.
- `POST /action` — allow-listed navigation, text and input actions.
- `POST /install-apk` — bounded APK upload and installation result.
- A private streaming endpoint or integration with a maintained WebRTC viewer.

The agent must validate device identity, reject arbitrary shell commands, sanitize uploads, enforce timeouts and report structured errors. ADB stays private.

## Vercel / Render

Keep the existing Vercel and Render deployments. Set `RUNTIME_AGENT_TOKEN` in Render and the private Android runtime agent. Set `DEVICE_AGENT_TOKEN` in Render and only in a private build of the owner's Orbit Agent APK. These are separate secrets. Never put either token in a `NEXT_PUBLIC_*` variable or browser code. The viewer needs a separate HTTPS/WSS endpoint and its own authentication.
