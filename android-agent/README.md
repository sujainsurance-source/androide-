# Orbit Agent (Android companion)

Orbit Agent is an opt-in companion app for the owner's Android phone. It reports Wi-Fi state, available SSID/RSSI, active network type, battery level, charging state and basic device model every 15 seconds while its foreground service is running.

## Important security note

This is an initial private prototype. It uses the shared `DEVICE_AGENT_TOKEN` from Render, compiled into the APK, which can be extracted from an APK. **Do not distribute this APK publicly or reuse a production secret.** Before public use, replace the shared token with one-time pairing and unique revocable per-device credentials. Rotate the shared token after private testing if the APK is shared.

## Build

1. Install Android Studio and open this `android-agent` folder.
2. In your user-level Gradle properties file (do not commit it), set:
   ```properties
   ORBIT_API_BASE_URL=https://androide.onrender.com
   ORBIT_DEVICE_AGENT_TOKEN=YOUR_RENDER_DEVICE_AGENT_TOKEN
   ```
3. In Orbit OS, create a device profile and copy its UUID.
4. Build and install the debug APK on your own Android phone.
5. Open Orbit Agent, paste the device UUID and tap **Start real-time monitoring**.
6. Grant location permission (and notifications on Android 13+) if you want Wi-Fi SSID/RSSI reporting.
7. Open `https://androide-bay.vercel.app/monitor`. Data refreshes every five seconds.

## Android permission behavior

- Wi-Fi enabled/connected and network transport are reported while the service is active.
- Android may hide SSID unless Location permission is granted and system Location services are enabled. Some Android versions/OEMs may still return an unknown SSID.
- The app does not switch Wi-Fi on/off, scan nearby networks, capture traffic, read messages, or silently monitor other devices.
- Tap Stop in the companion app to stop telemetry uploads.

## Backend prerequisites

Apply `supabase/orbit_os_telemetry.sql` in Supabase SQL Editor. Set the same private token in Render as `DEVICE_AGENT_TOKEN` and in the local Gradle properties used to build the private APK. The backend must be redeployed after the telemetry API commit.
