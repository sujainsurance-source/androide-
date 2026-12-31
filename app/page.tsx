"use client";

import { useEffect, useState } from "react";
import {
  Activity, ArrowUpRight, BatteryFull, ChevronDown, CircleHelp, Cloud,
  ExternalLink, HardDrive, LayoutDashboard, Maximize2, ShieldCheck,
  Smartphone, Wifi, Zap, Cpu
} from "lucide-react";

const viewerUrl = process.env.NEXT_PUBLIC_ANDROID_VIEWER_URL;

type Device = { id: string; name: string; android_version: string; status: string; viewer_url?: string | null; created_at?: string };

export default function Home() {
  const [activeTab, setActiveTab] = useState("Device");
  const [showHelp, setShowHelp] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceName, setDeviceName] = useState("My Android");
  const [loadingDevices, setLoadingDevices] = useState(true);
  const [creatingDevice, setCreatingDevice] = useState(false);
  const [deviceMessage, setDeviceMessage] = useState("");

  async function loadDevices() {
    try {
      const response = await fetch("/api/devices", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load devices");
      setDevices(Array.isArray(data) ? data : []);
      setDeviceMessage("");
    } catch (error) {
      setDeviceMessage(error instanceof Error ? error.message : "Device loading failed");
    } finally {
      setLoadingDevices(false);
    }
  }

  async function createDevice() {
    if (!deviceName.trim()) { setDeviceMessage("Device name enter pannunga."); return; }
    setCreatingDevice(true);
    setDeviceMessage("");
    try {
      const response = await fetch("/api/devices", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deviceName.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || data.error || "Device create failed");
      setDevices((current) => [data, ...current]);
      setDeviceMessage("Device record created. Android runtime is not started yet.");
    } catch (error) {
      setDeviceMessage(error instanceof Error ? error.message : "Device create failed");
    } finally {
      setCreatingDevice(false);
    }
  }

  useEffect(() => { loadDevices(); }, []);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Smartphone size={21} /></div>
          <div><strong>DroidCloud</strong><span>ANDROID LAB</span></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          <button className="nav-item active"><LayoutDashboard size={17} /> Overview</button>
          <button className="nav-item" onClick={() => setActiveTab("Device")}><Smartphone size={17} /> Virtual device</button>
          <button className="nav-item" onClick={() => setActiveTab("Resources")}><Activity size={17} /> Resources</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-card">
            <ShieldCheck size={18} />
            <strong>Private by design</strong>
            <p>Keep ADB and device control endpoints private. Use HTTPS and authentication for remote access.</p>
          </div>
          <div className="profile-row">
            <div className="avatar">DC</div>
            <div><strong>Cloud workspace</strong><span>Personal device</span></div>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="slash">/</span><strong>Overview</strong></div>
          <div className="top-actions">
            <span className="region-pill"><span className="live-dot" /> Cloud environment</span>
            <button className="icon-button" aria-label="Help" onClick={() => setShowHelp(!showHelp)}><CircleHelp size={18} /></button>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow">YOUR CLOUD DEVICE</div>
              <h1>Virtual Android <span>15</span></h1>
              <p className="subtitle">A remote Android workspace, running on your cloud server.</p>
            </div>
            <div className="header-actions">
              <button className="secondary-button" onClick={() => setShowHelp(!showHelp)}><CircleHelp size={16} /> Setup guide</button>
              {viewerUrl && <a className="primary-button" href={viewerUrl} target="_blank" rel="noreferrer">Open viewer <ArrowUpRight size={16} /></a>}
            </div>
          </div>

          {showHelp && (
            <div className="help-banner">
              <div><strong>Connect your Android viewer</strong><p>Deploy Redroid on a compatible Ubuntu VPS, deploy a secured browser viewer, then set NEXT_PUBLIC_ANDROID_VIEWER_URL in Vercel.</p></div>
              <button className="close-help" onClick={() => setShowHelp(false)}>Close</button>
            </div>
          )}

          <div className="status-grid">
            <div className="status-card">
              <div className="status-icon purple"><Smartphone size={18} /></div>
              <div className="status-copy"><span>DEVICE</span><strong>Android 15</strong><small>Redroid container target</small></div>
              <span className="mini-tag">Configured</span>
            </div>
            <div className="status-card">
              <div className="status-icon green"><Cloud size={18} /></div>
              <div className="status-copy"><span>HOSTING</span><strong>Cloud VPS</strong><small>External Linux server</small></div>
              <span className="mini-tag neutral">External</span>
            </div>
            <div className="status-card">
              <div className="status-icon blue"><Wifi size={18} /></div>
              <div className="status-copy"><span>VIEWER</span><strong>{viewerUrl ? "URL configured" : "Not connected"}</strong><small>{viewerUrl ? "Viewer URL is set" : "Add viewer URL in Vercel"}</small></div>
              <span className={"mini-tag " + (viewerUrl ? "" : "neutral")}>{viewerUrl ? "Ready to open" : "Setup needed"}</span>
            </div>
          </div>

          <div className="section-heading">
            <div><h2>Device console</h2><p>View and interact with your cloud Android device.</p></div>
            <div className="tabs">
              {["Device", "Resources"].map(tab => <button key={tab} onClick={() => setActiveTab(tab)} className={"tab " + (activeTab === tab ? "active-tab" : "")}>{tab}</button>)}
            </div>
          </div>

          <div className="panel-card" style={{ marginBottom: 22 }}>
            <div className="panel-title"><h3>Your devices ({devices.length})</h3><button className="secondary-button" onClick={loadDevices}>Refresh</button></div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "14px 0" }}>
              <input value={deviceName} onChange={(event) => setDeviceName(event.target.value)} placeholder="Device name" aria-label="Device name" style={{ flex: "1 1 220px", minWidth: 0, padding: "11px 13px", border: "1px solid var(--border, #ddd)", borderRadius: 9, background: "transparent", color: "inherit" }} />
              <button className="primary-button" onClick={createDevice} disabled={creatingDevice}>{creatingDevice ? "Creating..." : "Create device"}</button>
            </div>
            {loadingDevices ? <p>Loading devices...</p> : devices.length === 0 ? <p>No device records yet. Name enter panni Create device click pannunga.</p> : devices.map((device) => (
              <div key={device.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderTop: "1px solid var(--border, #e5e7eb)", flexWrap: "wrap" }}>
                <div><strong>{device.name}</strong><div style={{ fontSize: 12, opacity: .7 }}>ID: {device.id}</div></div>
                <div style={{ textAlign: "right" }}><strong>Android {device.android_version}</strong><div style={{ fontSize: 12, opacity: .7 }}>Status: {device.status}</div></div>
              </div>
            ))}
            {deviceMessage && <p role="status" style={{ marginTop: 10, fontSize: 13 }}>{deviceMessage}</p>}
          </div>

          <div className="console-layout">
            <div className="viewer-card">
              <div className="viewer-toolbar">
                <div className="window-dots"><i /><i /><i /></div>
                <span>ANDROID-15 / MAIN DISPLAY</span>
                <div className="viewer-tools"><span className="secure-label"><ShieldCheck size={13} /> Secure viewer</span>{viewerUrl && <a href={viewerUrl} target="_blank" rel="noreferrer" aria-label="Open viewer in new tab"><Maximize2 size={16} /></a>}</div>
              </div>
              {viewerUrl ? (
                <div className="iframe-wrap">
                  <iframe src={viewerUrl} title="Cloud Android 15 viewer" allow="clipboard-read; clipboard-write; fullscreen" />
                </div>
              ) : (
                <div className="empty-viewer">
                  <div className="phone-outline">
                    <div className="phone-camera" />
                    <div className="phone-screen">
                      <div className="android-orb"><Smartphone size={30} /></div>
                      <strong>Android 15</strong>
                      <span>Waiting for viewer connection</span>
                      <div className="screen-loader"><i /></div>
                    </div>
                    <div className="phone-home" />
                  </div>
                  <h3>Your Android device is waiting</h3>
                  <p>Connect a secured browser viewer to start controlling your cloud device.</p>
                  <a className="text-link" href="https://github.com/sujainsurance-source/androide-/blob/main/deploy/README.md" target="_blank" rel="noreferrer">Read server setup guide <ArrowUpRight size={14} /></a>
                </div>
              )}
              <div className="viewer-footer"><span><span className="live-dot muted" /> {viewerUrl ? "Viewer URL configured" : "No active stream"}</span><span>720 × 1600 target display</span></div>
            </div>

            <aside className="device-side">
              <div className="panel-card">
                <div className="panel-title"><h3>Device information</h3><Smartphone size={16} /></div>
                <div className="info-row"><span>Operating system</span><strong>Android 15</strong></div>
                <div className="info-row"><span>Runtime</span><strong>Redroid</strong></div>
                <div className="info-row"><span>Display profile</span><strong>720 × 1600</strong></div>
                <div className="info-row"><span>Connection</span><strong className={viewerUrl ? "good-text" : "muted-text"}>{viewerUrl ? "Configured" : "Pending"}</strong></div>
              </div>
              <div className="panel-card">
                <div className="panel-title"><h3>Cloud resources</h3><Activity size={16} /></div>
                {activeTab === "Resources" ? (
                  <div className="resource-note">Live CPU and memory metrics will appear here after a monitoring endpoint is configured on your VPS.</div>
                ) : (
                  <>
                    <div className="resource-placeholder"><Cpu size={16} /><span>CPU metrics</span><b>—</b></div>
                    <div className="resource-placeholder"><HardDrive size={16} /><span>Memory metrics</span><b>—</b></div>
                    <div className="resource-placeholder"><BatteryFull size={16} /><span>Device battery</span><b>—</b></div>
                    <p className="metrics-note">Metrics are not yet connected.</p>
                  </>
                )}
              </div>
              <div className="tip-card"><Zap size={17} /><div><strong>Quick tip</strong><p>Never publish ADB port 5555. Keep it bound to localhost and put the viewer behind HTTPS authentication.</p></div></div>
            </aside>
          </div>

          <footer className="page-footer"><span>© 2026 DroidCloud</span><span><ShieldCheck size={13} /> Secure cloud access</span><a href="https://github.com/sujainsurance-source/androide-" target="_blank" rel="noreferrer">Source repository <ExternalLink size={12} /></a></footer>
        </div>
      </section>
    </main>
  );
}
