# Virtual Android Cloud

A browser dashboard for a remotely hosted Android 15 device.

## Architecture

- **Vercel:** Next.js dashboard only.
- **Cloud VPS:** Ubuntu + Docker + Redroid Android 15.
- **Remote viewer:** A separately secured browser-streaming service connected to the private ADB endpoint.
- **Important:** Vercel does not run Android. Android runs on the VPS.

## Requirements

- Ubuntu 22.04/24.04 VPS with Docker support.
- At least 4 vCPU, 8 GB RAM and 50 GB SSD as a starting point for one device (actual needs depend on workload).
- Host kernel configured for binder support required by Redroid. Confirm the provider permits privileged containers and required kernel devices before paying for a VPS.
- A domain and HTTPS reverse proxy/access-control layer for the viewer.

## Deploy the dashboard to Vercel

1. Import this repository into Vercel.
2. Set the environment variable `NEXT_PUBLIC_ANDROID_VIEWER_URL` to the HTTPS URL of your secured remote viewer.
3. Deploy.

Without that variable, the dashboard displays setup instructions instead of attempting an insecure connection.

## Android VPS setup

See [deploy/README.md](deploy/README.md). Do not expose ADB (port 5555) or an unauthenticated viewer directly to the public internet.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Current scope

This repository provides the web dashboard and a starting Redroid deployment configuration. A successful Android boot depends on host kernel/binder compatibility. Browser screen streaming and touch/keyboard forwarding require a separately deployed viewer service; setting an iframe URL alone does not create that service. Google Play services are not included or guaranteed.
