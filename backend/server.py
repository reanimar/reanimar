"""REANIMAR — Production mobile-service management SaaS backend."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, BackgroundTasks, Query
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

from auth_utils import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
    set_auth_cookies, clear_auth_cookies, extract_token,
)
from email_service import (
    send_welcome, send_booking_confirmation, send_booking_status,
    send_invoice as email_invoice, send_password_reset,
)
from pdf_service import generate_invoice_pdf

# ---------------- DB + App init ----------------
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="REANIMAR API", version="1.0.0")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("reanimar")


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


def clean_doc(doc: Optional[dict]) -> Optional[dict]:
    if not doc:
        return None
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc


# ---------------- Models ----------------
Role = Literal["admin", "staff", "customer"]

class UserPublic(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: Role
    phone: Optional[str] = None
    created_at: str


class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)
    phone: Optional[str] = None
    role: Role = "customer"


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class ForgotInput(BaseModel):
    email: EmailStr


class ResetInput(BaseModel):
    token: str
    password: str = Field(min_length=6)


class ServiceCenterIn(BaseModel):
    name: str
    address: str
    contact: str
    pincodes: List[str] = Field(default_factory=list)
    active: bool = True


class PincodeIn(BaseModel):
    pincode: str
    area: str
    city: str
    state: str
    service_center_ids: List[str] = Field(default_factory=list)
    active: bool = True


class ServiceIn(BaseModel):
    name: str
    description: str
    price: float
    est_time_minutes: int = 60
    category: str = "General"
    active: bool = True


class ProductIn(BaseModel):
    name: str
    description: str
    price: float
    stock: int = 0
    category: str = "General"
    active: bool = True


class StaffIn(BaseModel):
    email: EmailStr
    name: str
    phone: Optional[str] = None
    password: Optional[str] = None  # optional on update; required on create
    service_center_id: Optional[str] = None


class BookingIn(BaseModel):
    service_id: str
    scheduled_at: str  # ISO datetime
    mode: Literal["doorstep", "store"]
    address: str
    pincode: str
    notes: Optional[str] = None


class BookingStatusIn(BaseModel):
    status: Literal["assigned", "on_the_way", "reached", "in_progress", "completed", "cancelled"]


class AssignIn(BaseModel):
    service_center_id: Optional[str] = None
    staff_id: Optional[str] = None


class InvoiceItemIn(BaseModel):
    name: str
    qty: int = 1
    price: float
    kind: Literal["service", "product"] = "service"
    ref_id: Optional[str] = None


class InvoiceIn(BaseModel):
    booking_id: Optional[str] = None
    customer_id: str
    items: List[InvoiceItemIn]
    tax_rate: float = 18.0
    discount: float = 0.0
    notes: Optional[str] = None


class FeedbackIn(BaseModel):
    booking_id: str
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = None


# ---------------- Auth dependencies ----------------
async def get_current_user(request: Request) -> dict:
    token = extract_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    user.pop("password_hash", None)
    return user


def require_roles(*roles: str):
    async def checker(user: dict = Depends(get_current_user)):
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user
    return checker


# ---------------- AUTH endpoints ----------------
@api.post("/auth/register")
async def register(body: RegisterInput, response: Response, bg: BackgroundTasks):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    # Only allow creating customer via public endpoint; admin/staff require existing admin
    safe_role: Role = "customer"
    user_id = new_id()
    doc = {
        "id": user_id,
        "email": email,
        "name": body.name,
        "phone": body.phone,
        "role": safe_role,
        "password_hash": hash_password(body.password),
        "created_at": iso(now_utc()),
    }
    await db.users.insert_one(doc)
    access = create_access_token(user_id, email, safe_role)
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    bg.add_task(send_welcome, email, body.name)
    return {
        "id": user_id, "email": email, "name": body.name,
        "phone": body.phone, "role": safe_role, "created_at": doc["created_at"],
        "access_token": access,
    }


@api.post("/auth/login")
async def login(body: LoginInput, response: Response, request: Request):
    email = body.email.lower()
    ip = request.client.host if request.client else "0"
    ident = f"{ip}:{email}"
    # brute-force check
    attempt = await db.login_attempts.find_one({"identifier": ident})
    if attempt and attempt.get("count", 0) >= 5:
        last = attempt.get("last_at")
        if last and now_utc() - datetime.fromisoformat(last) < timedelta(minutes=15):
            raise HTTPException(status_code=429, detail="Too many attempts. Try again later.")
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": ident},
            {"$inc": {"count": 1}, "$set": {"last_at": iso(now_utc())}},
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    await db.login_attempts.delete_one({"identifier": ident})
    access = create_access_token(user["id"], user["email"], user["role"])
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return {
        "id": user["id"], "email": user["email"], "name": user["name"],
        "phone": user.get("phone"), "role": user["role"],
        "created_at": user["created_at"], "access_token": access,
    }


@api.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api.post("/auth/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    payload = decode_token(token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    access = create_access_token(user["id"], user["email"], user["role"])
    new_refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, new_refresh)
    return {"ok": True}


@api.post("/auth/forgot-password")
async def forgot_password(body: ForgotInput, bg: BackgroundTasks):
    user = await db.users.find_one({"email": body.email.lower()})
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token, "user_id": user["id"],
            "expires_at": iso(now_utc() + timedelta(hours=1)),
            "used": False, "created_at": iso(now_utc()),
        })
        frontend = os.environ.get("FRONTEND_URL", "")
        link = f"{frontend}/reset-password?token={token}"
        logger.info(f"Password reset link for {body.email}: {link}")
        bg.add_task(send_password_reset, body.email, link)
    return {"ok": True, "message": "If the email exists, a reset link was sent."}


@api.post("/auth/reset-password")
async def reset_password(body: ResetInput):
    rec = await db.password_reset_tokens.find_one({"token": body.token, "used": False})
    if not rec:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if datetime.fromisoformat(rec["expires_at"]) < now_utc():
        raise HTTPException(status_code=400, detail="Token expired")
    await db.users.update_one(
        {"id": rec["user_id"]},
        {"$set": {"password_hash": hash_password(body.password)}},
    )
    await db.password_reset_tokens.update_one({"token": body.token}, {"$set": {"used": True}})
    return {"ok": True}


# ---------------- SERVICE CENTERS (admin) ----------------
@api.get("/service-centers")
async def list_centers(user: dict = Depends(get_current_user)):
    # Customers need to see centers for context; admin/staff for management.
    # Kept open to any authenticated user.
    centers = await db.service_centers.find({}, {"_id": 0}).to_list(1000)
    return centers


@api.post("/service-centers")
async def create_center(body: ServiceCenterIn, user: dict = Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": iso(now_utc())}
    await db.service_centers.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.put("/service-centers/{cid}")
async def update_center(cid: str, body: ServiceCenterIn, user: dict = Depends(require_roles("admin"))):
    r = await db.service_centers.update_one({"id": cid}, {"$set": body.model_dump()})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.service_centers.find_one({"id": cid}, {"_id": 0})


@api.delete("/service-centers/{cid}")
async def delete_center(cid: str, user: dict = Depends(require_roles("admin"))):
    await db.service_centers.delete_one({"id": cid})
    return {"ok": True}


# ---------------- PINCODES (admin) ----------------
@api.get("/pincodes")
async def list_pincodes(user: dict = Depends(get_current_user)):
    return await db.pincodes.find({}, {"_id": 0}).to_list(5000)


@api.get("/pincodes/check/{code}")
async def check_pincode(code: str):
    rec = await db.pincodes.find_one({"pincode": code, "active": True}, {"_id": 0})
    return {"serviceable": bool(rec), "pincode": rec}


@api.post("/pincodes")
async def create_pincode(body: PincodeIn, user: dict = Depends(require_roles("admin"))):
    if await db.pincodes.find_one({"pincode": body.pincode}):
        raise HTTPException(400, "Pincode already exists")
    doc = {"id": new_id(), **body.model_dump(), "created_at": iso(now_utc())}
    await db.pincodes.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.put("/pincodes/{pid}")
async def update_pincode(pid: str, body: PincodeIn, user: dict = Depends(require_roles("admin"))):
    r = await db.pincodes.update_one({"id": pid}, {"$set": body.model_dump()})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.pincodes.find_one({"id": pid}, {"_id": 0})


@api.delete("/pincodes/{pid}")
async def delete_pincode(pid: str, user: dict = Depends(require_roles("admin"))):
    await db.pincodes.delete_one({"id": pid})
    return {"ok": True}


# ---------------- SERVICES ----------------
@api.get("/services")
async def list_services():
    return await db.services.find({"active": True}, {"_id": 0}).to_list(1000)


@api.get("/services/all")
async def list_services_admin(user: dict = Depends(require_roles("admin"))):
    return await db.services.find({}, {"_id": 0}).to_list(1000)


@api.post("/services")
async def create_service(body: ServiceIn, user: dict = Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": iso(now_utc())}
    await db.services.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.put("/services/{sid}")
async def update_service(sid: str, body: ServiceIn, user: dict = Depends(require_roles("admin"))):
    r = await db.services.update_one({"id": sid}, {"$set": body.model_dump()})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.services.find_one({"id": sid}, {"_id": 0})


@api.delete("/services/{sid}")
async def delete_service(sid: str, user: dict = Depends(require_roles("admin"))):
    await db.services.delete_one({"id": sid})
    return {"ok": True}


# ---------------- PRODUCTS ----------------
@api.get("/products")
async def list_products():
    return await db.products.find({"active": True}, {"_id": 0}).to_list(1000)


@api.get("/products/all")
async def list_products_admin(user: dict = Depends(require_roles("admin"))):
    return await db.products.find({}, {"_id": 0}).to_list(1000)


@api.post("/products")
async def create_product(body: ProductIn, user: dict = Depends(require_roles("admin"))):
    doc = {"id": new_id(), **body.model_dump(), "created_at": iso(now_utc())}
    await db.products.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.put("/products/{pid}")
async def update_product(pid: str, body: ProductIn, user: dict = Depends(require_roles("admin"))):
    r = await db.products.update_one({"id": pid}, {"$set": body.model_dump()})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.products.find_one({"id": pid}, {"_id": 0})


@api.delete("/products/{pid}")
async def delete_product(pid: str, user: dict = Depends(require_roles("admin"))):
    await db.products.delete_one({"id": pid})
    return {"ok": True}


# ---------------- STAFF (admin) ----------------
@api.get("/staff")
async def list_staff(user: dict = Depends(require_roles("admin"))):
    staff = await db.users.find({"role": "staff"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return staff


@api.post("/staff")
async def create_staff(body: StaffIn, user: dict = Depends(require_roles("admin"))):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already exists")
    if not body.password or len(body.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    doc = {
        "id": new_id(), "email": email, "name": body.name, "phone": body.phone,
        "role": "staff", "service_center_id": body.service_center_id,
        "password_hash": hash_password(body.password), "created_at": iso(now_utc()),
    }
    await db.users.insert_one(doc.copy())
    doc.pop("_id", None); doc.pop("password_hash", None)
    return doc


@api.put("/staff/{sid}")
async def update_staff(sid: str, body: StaffIn, user: dict = Depends(require_roles("admin"))):
    upd = {"name": body.name, "phone": body.phone, "service_center_id": body.service_center_id}
    if body.password and len(body.password) >= 6 and body.password != "unchanged_dummy_placeholder_12345":
        upd["password_hash"] = hash_password(body.password)
    r = await db.users.update_one({"id": sid, "role": "staff"}, {"$set": upd})
    if r.matched_count == 0:
        raise HTTPException(404, "Staff not found")
    return await db.users.find_one({"id": sid}, {"_id": 0, "password_hash": 0})


@api.delete("/staff/{sid}")
async def delete_staff(sid: str, user: dict = Depends(require_roles("admin"))):
    await db.users.delete_one({"id": sid, "role": "staff"})
    return {"ok": True}


# ---------------- CUSTOMERS (admin) ----------------
@api.get("/customers")
async def list_customers(user: dict = Depends(require_roles("admin"))):
    return await db.users.find({"role": "customer"}, {"_id": 0, "password_hash": 0}).to_list(5000)


# ---------------- BOOKINGS ----------------
async def _auto_assign(pincode: str) -> dict:
    """Pick best service center and staff based on pincode + workload."""
    pin = await db.pincodes.find_one({"pincode": pincode, "active": True}, {"_id": 0})
    center_id = None
    centers = []
    if pin and pin.get("service_center_ids"):
        centers = await db.service_centers.find(
            {"id": {"$in": pin["service_center_ids"]}, "active": True}, {"_id": 0}
        ).to_list(100)
    if not centers:
        centers = await db.service_centers.find({"active": True}, {"_id": 0}).to_list(100)
    center = centers[0] if centers else None
    center_id = center["id"] if center else None

    staff_id = None
    if center_id:
        staff_list = await db.users.find(
            {"role": "staff", "service_center_id": center_id},
            {"_id": 0, "id": 1, "name": 1},
        ).to_list(200)
        if staff_list:
            # least workload
            best = None
            best_load = 10**9
            for s in staff_list:
                c = await db.bookings.count_documents({
                    "staff_id": s["id"],
                    "status": {"$in": ["assigned", "on_the_way", "reached", "in_progress"]},
                })
                if c < best_load:
                    best = s; best_load = c
            if best:
                staff_id = best["id"]
    return {"service_center_id": center_id, "staff_id": staff_id}


async def _booking_code(seq: int) -> str:
    return f"RN-{datetime.now().strftime('%y%m')}-{seq:05d}"


async def _next_seq(name: str) -> int:
    r = await db.counters.find_one_and_update(
        {"_id": name}, {"$inc": {"seq": 1}},
        upsert=True, return_document=True,
    )
    return r["seq"] if r else 1


@api.get("/bookings")
async def list_bookings(user: dict = Depends(get_current_user)):
    if user["role"] == "admin":
        q = {}
    elif user["role"] == "staff":
        q = {"staff_id": user["id"]}
    else:
        q = {"customer_id": user["id"]}
    bookings = await db.bookings.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return bookings


@api.get("/bookings/{bid}")
async def get_booking(bid: str, user: dict = Depends(get_current_user)):
    b = await db.bookings.find_one({"id": bid}, {"_id": 0})
    if not b:
        raise HTTPException(404, "Not found")
    if user["role"] == "customer" and b["customer_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    if user["role"] == "staff" and b.get("staff_id") != user["id"]:
        raise HTTPException(403, "Forbidden")
    return b


@api.post("/bookings")
async def create_booking(body: BookingIn, bg: BackgroundTasks, user: dict = Depends(get_current_user)):
    if user["role"] != "customer":
        raise HTTPException(403, "Only customers can create bookings")
    svc = await db.services.find_one({"id": body.service_id, "active": True}, {"_id": 0})
    if not svc:
        raise HTTPException(404, "Service not found")
    assignment = await _auto_assign(body.pincode)
    seq = await _next_seq("bookings")
    code = await _booking_code(seq)
    doc = {
        "id": new_id(),
        "code": code,
        "customer_id": user["id"],
        "customer_name": user["name"],
        "customer_email": user["email"],
        "customer_phone": user.get("phone"),
        "service_id": svc["id"],
        "service_name": svc["name"],
        "service_price": svc["price"],
        "scheduled_at": body.scheduled_at,
        "mode": body.mode,
        "address": body.address,
        "pincode": body.pincode,
        "notes": body.notes,
        "status": "assigned" if assignment["staff_id"] else "pending",
        "service_center_id": assignment["service_center_id"],
        "staff_id": assignment["staff_id"],
        "created_at": iso(now_utc()),
        "updated_at": iso(now_utc()),
    }
    await db.bookings.insert_one(doc.copy())
    doc.pop("_id", None)
    bg.add_task(send_booking_confirmation, user["email"], user["name"], code, svc["name"], body.scheduled_at)
    return doc


@api.put("/bookings/{bid}/status")
async def update_booking_status(bid: str, body: BookingStatusIn, bg: BackgroundTasks, user: dict = Depends(get_current_user)):
    b = await db.bookings.find_one({"id": bid}, {"_id": 0})
    if not b:
        raise HTTPException(404, "Not found")
    if user["role"] == "customer":
        raise HTTPException(403, "Forbidden")
    if user["role"] == "staff" and b.get("staff_id") != user["id"]:
        raise HTTPException(403, "Forbidden")
    await db.bookings.update_one(
        {"id": bid}, {"$set": {"status": body.status, "updated_at": iso(now_utc())}}
    )
    bg.add_task(send_booking_status, b["customer_email"], b["customer_name"], b["code"], body.status)
    return await db.bookings.find_one({"id": bid}, {"_id": 0})


@api.put("/bookings/{bid}/assign")
async def assign_booking(bid: str, body: AssignIn, user: dict = Depends(require_roles("admin"))):
    upd = {"updated_at": iso(now_utc())}
    if body.service_center_id:
        upd["service_center_id"] = body.service_center_id
    if body.staff_id:
        upd["staff_id"] = body.staff_id
        upd["status"] = "assigned"
    r = await db.bookings.update_one({"id": bid}, {"$set": upd})
    if r.matched_count == 0:
        raise HTTPException(404, "Not found")
    return await db.bookings.find_one({"id": bid}, {"_id": 0})


# ---------------- INVOICES ----------------
@api.get("/invoices")
async def list_invoices(user: dict = Depends(get_current_user)):
    if user["role"] == "admin":
        q = {}
    elif user["role"] == "staff":
        q = {"created_by": user["id"]}
    else:
        q = {"customer_id": user["id"]}
    return await db.invoices.find(q, {"_id": 0}).sort("created_at", -1).to_list(2000)


@api.get("/invoices/{iid}")
async def get_invoice(iid: str, user: dict = Depends(get_current_user)):
    inv = await db.invoices.find_one({"id": iid}, {"_id": 0})
    if not inv:
        raise HTTPException(404, "Not found")
    if user["role"] == "customer" and inv["customer_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    return inv


@api.post("/invoices")
async def create_invoice(body: InvoiceIn, bg: BackgroundTasks, user: dict = Depends(require_roles("admin", "staff"))):
    customer = await db.users.find_one({"id": body.customer_id, "role": "customer"}, {"_id": 0})
    if not customer:
        raise HTTPException(404, "Customer not found")
    items = []
    subtotal = 0.0
    for it in body.items:
        total = round(it.price * it.qty, 2)
        subtotal += total
        items.append({
            "name": it.name, "qty": it.qty, "price": it.price,
            "total": total, "kind": it.kind, "ref_id": it.ref_id,
        })
    tax = round(subtotal * body.tax_rate / 100.0, 2)
    total = round(subtotal + tax - body.discount, 2)
    seq = await _next_seq("invoices")
    inv_no = f"INV-{datetime.now().strftime('%y%m')}-{seq:05d}"

    # Fetch service center info
    sc = None
    booking = None
    if body.booking_id:
        booking = await db.bookings.find_one({"id": body.booking_id}, {"_id": 0})
        if booking and booking.get("service_center_id"):
            sc = await db.service_centers.find_one({"id": booking["service_center_id"]}, {"_id": 0})

    doc = {
        "id": new_id(),
        "invoice_number": inv_no,
        "booking_id": body.booking_id,
        "booking_code": booking["code"] if booking else None,
        "customer_id": body.customer_id,
        "customer_name": customer["name"],
        "customer_email": customer["email"],
        "customer_phone": customer.get("phone"),
        "customer_address": (booking or {}).get("address", ""),
        "service_center_id": (booking or {}).get("service_center_id"),
        "service_center_name": (sc or {}).get("name"),
        "service_center_address": (sc or {}).get("address"),
        "service_center_contact": (sc or {}).get("contact"),
        "items": items,
        "subtotal": round(subtotal, 2),
        "tax_rate": body.tax_rate,
        "tax": tax,
        "discount": body.discount,
        "total": total,
        "notes": body.notes or "",
        "status": "paid",
        "created_by": user["id"],
        "created_at": iso(now_utc()),
        "issue_date": datetime.now().strftime("%d %b %Y"),
    }
    await db.invoices.insert_one(doc.copy())
    doc.pop("_id", None)
    bg.add_task(email_invoice, customer["email"], customer["name"], inv_no, total)
    return doc


@api.get("/invoices/{iid}/pdf")
async def download_invoice_pdf(iid: str, user: dict = Depends(get_current_user)):
    inv = await db.invoices.find_one({"id": iid}, {"_id": 0})
    if not inv:
        raise HTTPException(404, "Not found")
    if user["role"] == "customer" and inv["customer_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    data = {
        "invoice_number": inv["invoice_number"],
        "issue_date": inv.get("issue_date", ""),
        "status": inv.get("status", "paid"),
        "customer": {
            "name": inv.get("customer_name", ""),
            "email": inv.get("customer_email", ""),
            "phone": inv.get("customer_phone", ""),
            "address": inv.get("customer_address", ""),
        },
        "service_center": {
            "name": inv.get("service_center_name", "REANIMAR Service Center"),
            "address": inv.get("service_center_address", ""),
            "contact": inv.get("service_center_contact", ""),
        },
        "items": inv["items"],
        "subtotal": inv["subtotal"],
        "tax_rate": inv["tax_rate"],
        "tax": inv["tax"],
        "discount": inv["discount"],
        "total": inv["total"],
        "notes": inv.get("notes", ""),
    }
    pdf = generate_invoice_pdf(data)
    return StreamingResponse(
        iter([pdf]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={inv['invoice_number']}.pdf"},
    )


# ---------------- FEEDBACK ----------------
@api.get("/feedback")
async def list_feedback(user: dict = Depends(get_current_user)):
    if user["role"] == "admin":
        return await db.feedback.find({}, {"_id": 0}).sort("created_at", -1).to_list(2000)
    if user["role"] == "customer":
        return await db.feedback.find({"customer_id": user["id"]}, {"_id": 0}).to_list(500)
    return await db.feedback.find({"staff_id": user["id"]}, {"_id": 0}).to_list(500)


@api.post("/feedback")
async def create_feedback(body: FeedbackIn, user: dict = Depends(require_roles("customer"))):
    booking = await db.bookings.find_one({"id": body.booking_id}, {"_id": 0})
    if not booking or booking["customer_id"] != user["id"]:
        raise HTTPException(404, "Booking not found")
    existing = await db.feedback.find_one({"booking_id": body.booking_id})
    if existing:
        raise HTTPException(400, "Feedback already submitted")
    doc = {
        "id": new_id(),
        "booking_id": body.booking_id,
        "booking_code": booking["code"],
        "customer_id": user["id"],
        "customer_name": user["name"],
        "staff_id": booking.get("staff_id"),
        "service_center_id": booking.get("service_center_id"),
        "rating": body.rating,
        "comment": body.comment or "",
        "created_at": iso(now_utc()),
    }
    await db.feedback.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


# ---------------- ANALYTICS (admin) ----------------
@api.get("/analytics/overview")
async def analytics_overview(user: dict = Depends(require_roles("admin"))):
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=7)
    month_start = today_start - timedelta(days=30)

    async def sum_invoices(since):
        cur = db.invoices.find({"created_at": {"$gte": iso(since)}}, {"_id": 0, "total": 1})
        total = 0.0
        count = 0
        async for r in cur:
            total += float(r.get("total", 0)); count += 1
        return {"total": round(total, 2), "count": count}

    daily = await sum_invoices(today_start)
    weekly = await sum_invoices(week_start)
    monthly = await sum_invoices(month_start)

    total_customers = await db.users.count_documents({"role": "customer"})
    total_staff = await db.users.count_documents({"role": "staff"})
    total_centers = await db.service_centers.count_documents({})
    total_bookings = await db.bookings.count_documents({})
    active_bookings = await db.bookings.count_documents({
        "status": {"$in": ["pending", "assigned", "on_the_way", "reached", "in_progress"]}
    })
    completed_bookings = await db.bookings.count_documents({"status": "completed"})

    # revenue last 14 days
    series = []
    for i in range(13, -1, -1):
        d = today_start - timedelta(days=i)
        start = d; end = d + timedelta(days=1)
        cur = db.invoices.find(
            {"created_at": {"$gte": iso(start), "$lt": iso(end)}}, {"_id": 0, "total": 1}
        )
        t = 0.0
        async for r in cur:
            t += float(r.get("total", 0))
        series.append({"date": d.strftime("%d %b"), "revenue": round(t, 2)})

    # service-wise
    svc_map = {}
    async for inv in db.invoices.find({}, {"_id": 0, "items": 1}):
        for it in inv.get("items", []):
            svc_map.setdefault(it["name"], 0)
            svc_map[it["name"]] += float(it.get("total", 0))
    service_revenue = [{"name": k, "revenue": round(v, 2)} for k, v in sorted(svc_map.items(), key=lambda x: -x[1])][:6]

    # center performance
    center_perf = []
    async for c in db.service_centers.find({}, {"_id": 0}):
        b_count = await db.bookings.count_documents({"service_center_id": c["id"]})
        r_sum = 0.0
        async for inv in db.invoices.find({"service_center_id": c["id"]}, {"_id": 0, "total": 1}):
            r_sum += float(inv.get("total", 0))
        center_perf.append({"name": c["name"], "bookings": b_count, "revenue": round(r_sum, 2)})

    # staff perf
    staff_perf = []
    async for s in db.users.find({"role": "staff"}, {"_id": 0, "id": 1, "name": 1}):
        completed = await db.bookings.count_documents({"staff_id": s["id"], "status": "completed"})
        ratings = []
        async for f in db.feedback.find({"staff_id": s["id"]}, {"_id": 0, "rating": 1}):
            ratings.append(f["rating"])
        avg = round(sum(ratings) / len(ratings), 2) if ratings else 0
        staff_perf.append({"name": s["name"], "completed": completed, "avg_rating": avg})

    return {
        "income": {"daily": daily, "weekly": weekly, "monthly": monthly},
        "counts": {
            "customers": total_customers, "staff": total_staff,
            "service_centers": total_centers, "bookings": total_bookings,
            "active_bookings": active_bookings, "completed_bookings": completed_bookings,
        },
        "revenue_series": series,
        "service_revenue": service_revenue,
        "center_performance": center_perf,
        "staff_performance": staff_perf,
    }


# ---------------- root ----------------
@api.get("/")
async def root():
    return {"app": "REANIMAR", "status": "ok"}


# ---------------- CORS + startup ----------------
cors_origins_raw = os.environ.get("CORS_ORIGINS", "*")
frontend_url = os.environ.get("FRONTEND_URL", "")
origins_list = [o.strip() for o in cors_origins_raw.split(",")] if cors_origins_raw else []
if frontend_url and frontend_url not in origins_list:
    origins_list.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api)


@app.on_event("startup")
async def startup():
    # indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("role")
    await db.bookings.create_index("customer_id")
    await db.bookings.create_index("staff_id")
    await db.bookings.create_index("status")
    await db.pincodes.create_index("pincode", unique=True)
    await db.invoices.create_index("customer_id")
    await db.invoices.create_index("created_at")
    await db.feedback.create_index("booking_id", unique=True)

    # seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@reanimar.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": new_id(), "email": admin_email, "name": "Super Admin",
            "role": "admin", "password_hash": hash_password(admin_password),
            "created_at": iso(now_utc()),
        })
        logger.info(f"Seeded admin: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )
        logger.info(f"Updated admin password: {admin_email}")


@app.on_event("shutdown")
async def shutdown():
    client.close()
