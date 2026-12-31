"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, Battery, BatteryCharging, CircleDot, RefreshCw, Signal, Smartphone, Wifi, WifiOff } from "lucide-react";

type Device = { id: string; name: string; android_version: string; status: string };
type Telemetry = {
  device_id: string; observed_at: string; network_type: string; wifi_enabled: boolean;
  wifi_connected: boolean; wifi_ssid?: string | null; wifi_rssi?: number | null;
  battery_level?: number | null; charging: boolean; device_model: string; android_version: string;
};
const ago = (date?: string) => {
  if (!date) return "No report received";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  return seconds < 10 ? "Just now" : seconds < 60 ? `${seconds}s ago` : `${Math.floor(seconds / 60)}m ago`;
};

export default function NetworkMonitorPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selected, setSelected] = useState("");
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/devices", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || d.detail || "Cannot load devices");
      const list = Array.isArray(d) ? d : [];
      setDevices(list);
      setSelected(old => old || list[0]?.id || "");
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Device request failed"); }
    finally { setLoading(false); }
  }, []);
  const refresh = useCallback(async () => {
    if (!selected) { setTelemetry(null); return; }
    try {
      const r = await fetch(`/api/devices/${encodeURIComponent(selected)}/telemetry`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || d.detail || "Telemetry request failed");
      setTelemetry(d);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Telemetry request failed"); }
  }, [selected]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void refresh(); const id = setInterval(() => void refresh(), 5000); return () => clearInterval(id); }, [refresh]);
  const device = devices.find(d => d.id === selected);
  const connected = !!telemetry && Date.now() - new Date(telemetry.observed_at).getTime() < 45000;
  const signal = telemetry?.wifi_rssi == null ? "—" : telemetry.wifi_rssi >= -55 ? "Excellent" : telemetry.wifi_rssi >= -67 ? "Good" : telemetry.wifi_rssi >= -75 ? "Fair" : "Weak";
  return <main className="monitor-page">
    <header className="monitor-top"><Link href="/" className="monitor-back"><ArrowLeft size={17}/> Orbit OS</Link><span><Activity size={17}/> LIVE DEVICE MONITOR</span></header>
    <section className="monitor-wrap">
      <div className="monitor-heading"><small>ORBIT OS / CONNECTIVITY CENTER</small><h1>Network monitor</h1><p>Real phone telemetry from your paired Android companion agent.</p></div>
      <div className="monitor-select"><label htmlFor="device">Connected device</label><select id="device" value={selected} onChange={e => setSelected(e.target.value)}><option value="">Choose a device</option>{devices.map(d => <option value={d.id} key={d.id}>{d.name}</option>)}</select><button onClick={() => { void load(); void refresh(); }}><RefreshCw size={15}/> Refresh</button></div>
      <div className={connected ? "monitor-status live" : "monitor-status offline"}><span className="pulse-dot"/><div><b>{connected ? "Agent connected" : "Waiting for Android agent"}</b><small>{connected ? `Last update ${ago(telemetry?.observed_at)} · auto refresh every 5 seconds` : "Install and start Orbit Agent on your phone to send real telemetry."}</small></div></div>
      {error && <p className="monitor-error">{error}</p>}
      <div className="monitor-grid">
        <article className="monitor-card"><div className="monitor-card-title"><Wifi size={18}/> Wi-Fi connection</div><strong>{connected ? (telemetry?.wifi_connected ? "Connected" : "Not connected") : "—"}</strong><small>{connected ? (telemetry?.wifi_enabled ? "Wi-Fi enabled" : "Wi-Fi disabled") : "Waiting for device data"}</small></article>
        <article className="monitor-card"><div className="monitor-card-title"><Signal size={18}/> Signal strength</div><strong>{connected && telemetry?.wifi_rssi != null ? `${telemetry.wifi_rssi} dBm` : "—"}</strong><small>{connected ? signal : "Requires location permission on Android for Wi-Fi details"}</small></article>
        <article className="monitor-card"><div className="monitor-card-title"><Battery size={18}/> Battery</div><strong>{connected && telemetry?.battery_level != null ? `${telemetry.battery_level}%` : "—"}</strong><small>{connected ? (telemetry?.charging ? "Charging" : "Not charging") : "Waiting for device data"}</small></article>
        <article className="monitor-card"><div className="monitor-card-title"><CircleDot size={18}/> Network type</div><strong>{connected ? telemetry?.network_type || "Unknown" : "—"}</strong><small>{connected ? "Reported by Android" : "Waiting for device data"}</small></article>
      </div>
      <section className="monitor-detail"><h2><Smartphone size={18}/> Device details</h2><dl><div><dt>Device name</dt><dd>{device?.name || "—"}</dd></div><div><dt>Model</dt><dd>{connected ? telemetry?.device_model || "Unknown" : "—"}</dd></div><div><dt>Android version</dt><dd>{connected ? telemetry?.android_version || "Unknown" : device?.android_version || "—"}</dd></div><div><dt>Wi-Fi network name (SSID)</dt><dd>{connected ? telemetry?.wifi_ssid || "Hidden / unavailable" : "—"}</dd></div><div><dt>Last agent report</dt><dd>{ago(telemetry?.observed_at)}</dd></div></dl></section>
      <p className="monitor-note"><WifiOff size={15}/> This dashboard cannot read or change the phone's Wi-Fi by itself. The Android owner must install the companion agent and grant the requested permissions. SSID visibility is restricted by Android and may require location permission and Location services enabled.</p>
      {!devices.length && !loading && <p className="monitor-note">No device profiles found. Return to Orbit OS and create a device profile first.</p>}
    </section>
  </main>;
}
