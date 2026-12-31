# Android 15 VPS deployment

This is a starting configuration, not a guarantee that every VPS kernel supports Redroid.

## 1. Choose a compatible VPS

Use Ubuntu 22.04 or 24.04 on a provider that explicitly permits privileged containers and supports the required Android binder kernel interfaces. A practical starting point for one device is 4 vCPU, 8 GB RAM and 50 GB SSD; heavier apps or multiple devices need more.

Before purchasing, ask the provider whether the host kernel exposes binder/binderfs and whether privileged Docker containers are allowed. Many managed VPS/container platforms do not.

## 2. Install Docker

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-v2 adb curl
sudo systemctl enable --now docker
docker version
docker compose version
```

## 3. Check binder support

```bash
uname -r
ls -la /dev/binderfs /dev/binder /dev/hwbinder /dev/vndbinder 2>/dev/null
```

Redroid requires compatible binder support from the host kernel. Follow the current Redroid documentation for your distribution and kernel. Do not blindly install random kernel modules on a production VPS. If binder is unavailable, change to a compatible host/provider before continuing.

Official docs: https://github.com/remote-android/redroid-doc

## 4. Start Android 15

From this directory:

```bash
sudo docker compose pull
sudo docker compose up -d
sudo docker logs -f android15
```

Check the container:

```bash
sudo docker ps
```

## 5. Verify ADB locally

The compose file publishes ADB only on 127.0.0.1:5555.

```bash
adb connect 127.0.0.1:5555
adb devices
adb shell getprop ro.build.version.release
```

The Android release should report 15 after a successful boot. If ADB cannot connect, inspect container logs and verify binder/kernel compatibility.

## 6. Browser viewer and HTTPS

This repository does not bundle a remote viewer. Deploy a maintained browser streaming solution separately on the same VPS or private network. It must connect to the private ADB endpoint and provide authenticated screen streaming plus input forwarding.

Put the viewer behind a reverse proxy with HTTPS and authentication (for example, an identity-aware access gateway). Restrict inbound firewall access to the viewer's HTTPS port only.

**Never expose ADB port 5555 publicly.** Do not publish an unauthenticated VNC/noVNC/scrcpy endpoint to the internet. Do not embed a viewer URL that bypasses authentication.

## 7. Connect Vercel

Set this environment variable in Vercel:

```env
NEXT_PUBLIC_ANDROID_VIEWER_URL=https://your-authenticated-viewer.example.com
```

Redeploy after changing environment variables. The dashboard embeds this viewer URL. Configure the viewer's allowed origins and frame-ancestors/CSP policy to permit your exact Vercel domain. If the viewer blocks iframe embedding, use the dashboard's Open viewer link instead.

## Notes

- Redroid does not automatically include Google Play Store or guarantee Google certification.
- APK installation can be performed through ADB after the device boots.
- Persistent data is stored in `deploy/android-data`; back it up securely.
- A single VPS instance is not a multi-tenant service. Add authentication, isolation, quotas and per-user containers before allowing multiple users.
