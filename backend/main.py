import os
import re
from typing import Any
from fastapi import FastAPI, Header, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
import httpx

APP_NAME = "DroidCloud Control API"
API_KEY = os.environ.get("DROIDCLOUD_API_KEY", "")
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
ALLOWED_ORIGINS = [x.strip() for x in os.environ.get("ALLOWED_ORIGINS", "*").split(",")]

app = FastAPI(title=APP_NAME, version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if ALLOWED_ORIGINS != ["*"] else ["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

db: Client | None = None
if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY:
    db = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

def require_auth(authorization: str | None) -> None:
    if not API_KEY:
        raise HTTPException(503, "DROIDCLOUD_API_KEY is not configured")
    if authorization != f"Bearer {API_KEY}":
        raise HTTPException(401, "Invalid API token")

def database() -> Client:
    if db is None:
        raise HTTPException(503, "Supabase database is not configured")
    return db

@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": APP_NAME}

@app.get("/devices")
def list_devices(authorization: str | None = Header(default=None)) -> Any:
    require_auth(authorization)
    result = database().table("devices").select(
        "id,name,android_version,status,viewer_url,created_at"
    ).order("created_at", desc=True).execute()
    return result.data

@app.post("/devices")
def create_device(payload: dict, authorization: str | None = Header(default=None)) -> Any:
    require_auth(authorization)
    name = str(payload.get("name", "Android Device")).strip()[:60]
    if not name:
        raise HTTPException(400, "Device name is required")
    row = {
        "name": name,
        "android_version": "15",
        "status": "provisioning",
        "runtime_url": None,
        "viewer_url": None,
    }
    result = database().table("devices").insert(row).execute()
    return result.data[0] if result.data else {"created": True}

@app.delete("/devices/{device_id}")
def delete_device(device_id: str, authorization: str | None = Header(default=None)) -> dict:
    require_auth(authorization)
    database().table("devices").delete().eq("id", device_id).execute()
    return {"deleted": True}

def get_device(device_id: str) -> dict:
    result = database().table("devices").select("*").eq("id", device_id).limit(1).execute()
    if not result.data:
        raise HTTPException(404, "Device not found")
    return result.data[0]


def require_agent_auth(authorization: str | None) -> None:
    import hmac
    token = os.environ.get("RUNTIME_AGENT_TOKEN", "")
    if not token:
        raise HTTPException(503, "RUNTIME_AGENT_TOKEN is not configured")
    if not authorization or not hmac.compare_digest(authorization, f"Bearer {token}"):
        raise HTTPException(401, "Invalid device agent token")

@app.post("/agent/telemetry/{device_id}")
def receive_device_telemetry(
    device_id: str,
    payload: dict,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    """Receive opt-in telemetry from the user's installed Android companion app."""
    require_agent_auth(authorization)
    get_device(device_id)
    network_type = str(payload.get("network_type", "unknown"))[:24]
    ssid = payload.get("wifi_ssid")
    if ssid is not None:
        ssid = str(ssid)[:128]
    rssi = payload.get("wifi_rssi")
    if not isinstance(rssi, int) or isinstance(rssi, bool) or not -127 <= rssi <= 0:
        rssi = None
    battery = payload.get("battery_level")
    if not isinstance(battery, int) or isinstance(battery, bool):
        battery = None
    else:
        battery = max(0, min(100, battery))
    row = {
        "device_id": device_id,
        "observed_at": payload.get("observed_at"),
        "network_type": network_type,
        "wifi_enabled": bool(payload.get("wifi_enabled", False)),
        "wifi_connected": bool(payload.get("wifi_connected", False)),
        "wifi_ssid": ssid,
        "wifi_rssi": rssi,
        "battery_level": battery,
        "charging": bool(payload.get("charging", False)),
        "device_model": str(payload.get("device_model", ""))[:100],
        "android_version": str(payload.get("android_version", ""))[:30],
    }
    try:
        database().table("device_telemetry").upsert(row, on_conflict="device_id").execute()
    except Exception:
        raise HTTPException(503, "Telemetry storage is unavailable; apply the Orbit OS telemetry SQL migration")
    return {"accepted": True, "device_id": device_id}

@app.get("/devices/{device_id}/telemetry")
def get_device_telemetry(
    device_id: str,
    authorization: str | None = Header(default=None),
) -> Any:
    require_auth(authorization)
    get_device(device_id)
    result = database().table("device_telemetry").select("*").eq("device_id", device_id).limit(1).execute()
    return result.data[0] if result.data else None

@app.post("/devices/{device_id}/action")
async def device_action(device_id: str, payload: dict, authorization: str | None = Header(default=None)) -> Any:
    require_auth(authorization)
    device = get_device(device_id)
    runtime_url = device.get("runtime_url")
    if not runtime_url:
        raise HTTPException(503, "No Android runtime is assigned to this device yet")
    action = str(payload.get("action", ""))
    allowed = {"home", "back", "recent", "power", "volume_up", "volume_down", "type"}
    if action not in allowed:
        raise HTTPException(400, "Unsupported action")
    async with httpx.AsyncClient(timeout=20) as client:
        try:
            response = await client.post(
                f"{runtime_url.rstrip('/')}/action",
                json=payload,
                headers={"Authorization": f"Bearer {os.environ.get('RUNTIME_AGENT_TOKEN', '')}"},
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as exc:
            raise HTTPException(502, f"Android runtime unavailable: {exc.__class__.__name__}")

@app.post("/devices/{device_id}/apk")
async def install_apk(
    device_id: str,
    file: UploadFile = File(...),
    authorization: str | None = Header(default=None),
) -> Any:
    require_auth(authorization)
    device = get_device(device_id)
    if not file.filename or not file.filename.lower().endswith(".apk"):
        raise HTTPException(400, "Upload an .apk file")
    if file.content_type not in {"application/vnd.android.package-archive", "application/octet-stream"}:
        raise HTTPException(400, "Unexpected APK content type")
    content = await file.read(100 * 1024 * 1024 + 1)
    if len(content) > 100 * 1024 * 1024:
        raise HTTPException(413, "APK exceeds 100 MB limit")
    runtime_url = device.get("runtime_url")
    if not runtime_url:
        raise HTTPException(503, "No Android runtime is assigned to this device yet")
    async with httpx.AsyncClient(timeout=180) as client:
        try:
            response = await client.post(
                f"{runtime_url.rstrip('/')}/install-apk",
                files={"file": (re.sub(r"[^A-Za-z0-9._-]", "_", file.filename), content, "application/vnd.android.package-archive")},
                headers={"Authorization": f"Bearer {os.environ.get('RUNTIME_AGENT_TOKEN', '')}"},
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as exc:
            raise HTTPException(502, f"APK installation failed: {exc.__class__.__name__}")
