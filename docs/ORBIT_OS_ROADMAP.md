# Orbit OS implementation roadmap

## Phase 1 — Shell foundation
- Mobile-first Orbit OS launcher and dock.
- Built-in app surfaces: Store, Files, Browser, Camera, Gallery, Messages, Settings and About.
- Theme/wallpaper and simulated quick settings.
- Supabase-backed virtual-device profiles through the Render API.

## Phase 2 — Local browser system services
- Lock screen and PIN stored using a secure design (never plaintext PIN).
- Notification center and app lifecycle state.
- Browser file picker, download/export and local gallery import.
- Settings persistence and keyboard/accessibility support.

## Phase 3 — Android runtime
- Validate VPS Binder support.
- Implement private runtime agent and container provisioner.
- Add runtime health, lifecycle and resource limits.
- Add secure WebRTC viewer with touch/keyboard forwarding.

## Phase 4 — Compatibility
- APK install through authenticated API and private agent.
- Android shared storage bridge and per-device isolation.
- Multiple concurrent devices with quotas and cleanup.
- Google Play only if the required licensing and certification are obtained.

## Current honest capability
The existing web UI is an Orbit OS shell/preview. Device records are metadata; they are not booted Android devices. Wi-Fi and Bluetooth toggles in the current UI are visual simulations. Browser iframe and camera preview use browser capabilities, not Android hardware emulation. APK install and live Android screen control remain unavailable until Phase 3 is deployed.
