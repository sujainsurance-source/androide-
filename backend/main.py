import os
import re
from typing import Any
from fastapi import FastAPI, Header, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client
import httpx

APP_NAME = "DroidCloud Control API"
API_KEY = os.environ.get("DROIDCLOUD_API_KEY", "hhyjuytjuytyuyjj8787i8o909pyty[pwo540654lo5=45044221=4965-640806565")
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
