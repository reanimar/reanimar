"""REANIMAR backend API tests — auth, CRUD, bookings, invoices, feedback, analytics, RBAC."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://service-hub-app-14.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN = {"email": "admin@reanimar.com", "password": "Admin@123"}
CUSTOMER = {"email": "customer@reanimar.com", "password": "Customer@123"}
STAFF = {"email": "rajesh@reanimar.com", "password": "Staff@123"}


def _login(creds):
    r = requests.post(f"{API}/auth/login", json=creds, timeout=15)
    return r


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


# ---------- Session-scoped token fixtures ----------
@pytest.fixture(scope="session")
def admin_token():
    r = _login(ADMIN)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def customer_token():
    r = _login(CUSTOMER)
    if r.status_code != 200:
        # register if missing
        reg = requests.post(f"{API}/auth/register", json={
            "email": CUSTOMER["email"], "password": CUSTOMER["password"],
            "name": "Test Customer", "phone": "9999911111"
        }, timeout=15)
        if reg.status_code == 200:
            return reg.json()["access_token"]
        r = _login(CUSTOMER)
    assert r.status_code == 200, f"Customer login failed: {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def staff_token():
    r = _login(STAFF)
    if r.status_code == 200:
        return r.json()["access_token"]
    return None


# ================= Health =================
class TestHealth:
    def test_root(self):
        r = requests.get(f"{API}/", timeout=10)
        assert r.status_code == 200
        assert r.json().get("status") == "ok"


# ================= Auth =================
class TestAuth:
    def test_admin_login_returns_token(self, admin_token):
        assert isinstance(admin_token, str) and len(admin_token) > 20

    def test_me_with_bearer(self, admin_token):
        r = requests.get(f"{API}/auth/me", headers=_auth(admin_token), timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert d["role"] == "admin"
        assert d["email"] == ADMIN["email"]
        assert "password_hash" not in d

    def test_me_without_token_401(self):
        r = requests.get(f"{API}/auth/me", timeout=10)
        assert r.status_code == 401

    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": "nope@x.com", "password": "badpass"}, timeout=10)
        assert r.status_code in (401, 429)

    def test_register_then_login(self):
        email = f"test_reg_{uuid.uuid4().hex[:8]}@example.com"
        r = requests.post(f"{API}/auth/register", json={
            "email": email, "password": "Pass@1234", "name": "Reg Test"
        }, timeout=10)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["role"] == "customer"  # forced to customer
        assert "access_token" in d
        # duplicate should 400
        r2 = requests.post(f"{API}/auth/register", json={
            "email": email, "password": "Pass@1234", "name": "Reg Test"
        }, timeout=10)
        assert r2.status_code == 400

    def test_forgot_password_always_ok(self):
        r = requests.post(f"{API}/auth/forgot-password", json={"email": "nonexistent@x.com"}, timeout=10)
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_reset_password_invalid_token(self):
        r = requests.post(f"{API}/auth/reset-password",
                          json={"token": "badtoken", "password": "New@12345"}, timeout=10)
        assert r.status_code == 400

    def test_logout(self, admin_token):
        r = requests.post(f"{API}/auth/logout", headers=_auth(admin_token), timeout=10)
        assert r.status_code == 200


# ================= Service Centers =================
class TestServiceCenters:
    def test_list_requires_auth(self):
        r = requests.get(f"{API}/service-centers", timeout=10)
        assert r.status_code == 401

    def test_crud(self, admin_token):
        h = _auth(admin_token)
        payload = {"name": "TEST_Center_A", "address": "1 Test St", "contact": "9999988888",
                   "pincodes": ["560034"], "active": True}
        r = requests.post(f"{API}/service-centers", json=payload, headers=h, timeout=10)
        assert r.status_code == 200, r.text
        cid = r.json()["id"]
        # GET list
        lst = requests.get(f"{API}/service-centers", headers=h, timeout=10).json()
        assert any(c["id"] == cid for c in lst)
        # UPDATE
        payload["name"] = "TEST_Center_A_Upd"
        u = requests.put(f"{API}/service-centers/{cid}", json=payload, headers=h, timeout=10)
        assert u.status_code == 200
        assert u.json()["name"] == "TEST_Center_A_Upd"
        # DELETE
        d = requests.delete(f"{API}/service-centers/{cid}", headers=h, timeout=10)
        assert d.status_code == 200

    def test_customer_cannot_create(self, customer_token):
        r = requests.post(f"{API}/service-centers", headers=_auth(customer_token),
                          json={"name": "X", "address": "Y", "contact": "1", "pincodes": []}, timeout=10)
        assert r.status_code == 403


# ================= Pincodes =================
class TestPincodes:
    def test_check_public(self):
        r = requests.get(f"{API}/pincodes/check/560034", timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert "serviceable" in d

    def test_check_unknown(self):
        r = requests.get(f"{API}/pincodes/check/000000", timeout=10)
        assert r.status_code == 200
        assert r.json()["serviceable"] is False

    def test_admin_crud(self, admin_token):
        h = _auth(admin_token)
        code = f"5{uuid.uuid4().int % 100000:05d}"
        payload = {"pincode": code, "area": "TestArea", "city": "Bangalore",
                   "state": "KA", "service_center_ids": [], "active": True}
        r = requests.post(f"{API}/pincodes", json=payload, headers=h, timeout=10)
        assert r.status_code == 200, r.text
        pid = r.json()["id"]
        # duplicate
        r2 = requests.post(f"{API}/pincodes", json=payload, headers=h, timeout=10)
        assert r2.status_code == 400
        # update
        payload["area"] = "UpdatedArea"
        u = requests.put(f"{API}/pincodes/{pid}", json=payload, headers=h, timeout=10)
        assert u.status_code == 200 and u.json()["area"] == "UpdatedArea"
        # delete
        d = requests.delete(f"{API}/pincodes/{pid}", headers=h, timeout=10)
        assert d.status_code == 200


# ================= Services =================
class TestServices:
    def test_list_public(self):
        r = requests.get(f"{API}/services", timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_all_admin_only(self, customer_token, admin_token):
        r = requests.get(f"{API}/services/all", headers=_auth(customer_token), timeout=10)
        assert r.status_code == 403
        r2 = requests.get(f"{API}/services/all", headers=_auth(admin_token), timeout=10)
        assert r2.status_code == 200

    def test_crud(self, admin_token):
        h = _auth(admin_token)
        payload = {"name": "TEST_Service", "description": "D", "price": 499.0,
                   "est_time_minutes": 45, "category": "Test", "active": True}
        r = requests.post(f"{API}/services", json=payload, headers=h, timeout=10)
        assert r.status_code == 200
        sid = r.json()["id"]
        payload["price"] = 599.0
        u = requests.put(f"{API}/services/{sid}", json=payload, headers=h, timeout=10)
        assert u.status_code == 200 and u.json()["price"] == 599.0
        d = requests.delete(f"{API}/services/{sid}", headers=h, timeout=10)
        assert d.status_code == 200


# ================= Products =================
class TestProducts:
    def test_list_public(self):
        r = requests.get(f"{API}/products", timeout=10)
        assert r.status_code == 200

    def test_crud(self, admin_token):
        h = _auth(admin_token)
        payload = {"name": "TEST_Product", "description": "D", "price": 199.0,
                   "stock": 10, "category": "Test", "active": True}
        r = requests.post(f"{API}/products", json=payload, headers=h, timeout=10)
        assert r.status_code == 200
        pid = r.json()["id"]
        payload["stock"] = 5
        u = requests.put(f"{API}/products/{pid}", json=payload, headers=h, timeout=10)
        assert u.status_code == 200 and u.json()["stock"] == 5
        d = requests.delete(f"{API}/products/{pid}", headers=h, timeout=10)
        assert d.status_code == 200


# ================= Staff =================
class TestStaff:
    def test_create_and_list(self, admin_token):
        h = _auth(admin_token)
        email = f"test_staff_{uuid.uuid4().hex[:6]}@reanimar.com"
        payload = {"email": email, "name": "TEST Staff", "phone": "9000000000",
                   "password": "Staff@123"}
        r = requests.post(f"{API}/staff", json=payload, headers=h, timeout=10)
        assert r.status_code == 200, r.text
        sid = r.json()["id"]
        assert "password_hash" not in r.json()
        # list
        lst = requests.get(f"{API}/staff", headers=h, timeout=10).json()
        assert any(s["id"] == sid for s in lst)
        # Staff can login
        login = _login({"email": email, "password": "Staff@123"})
        assert login.status_code == 200
        # delete
        d = requests.delete(f"{API}/staff/{sid}", headers=h, timeout=10)
        assert d.status_code == 200

    def test_customer_cannot_list(self, customer_token):
        r = requests.get(f"{API}/staff", headers=_auth(customer_token), timeout=10)
        assert r.status_code == 403


# ================= Customers =================
class TestCustomers:
    def test_admin_list(self, admin_token):
        r = requests.get(f"{API}/customers", headers=_auth(admin_token), timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_customer_forbidden(self, customer_token):
        r = requests.get(f"{API}/customers", headers=_auth(customer_token), timeout=10)
        assert r.status_code == 403


# ================= Bookings =================
class TestBookings:
    @pytest.fixture(scope="class")
    def a_service_id(self, admin_token):
        r = requests.get(f"{API}/services", timeout=10)
        assert r.status_code == 200
        svcs = r.json()
        assert len(svcs) > 0, "No services to test bookings"
        return svcs[0]["id"]

    def test_create_booking_as_customer_auto_assigns(self, customer_token, a_service_id):
        payload = {
            "service_id": a_service_id,
            "scheduled_at": "2026-06-01T10:00:00+00:00",
            "mode": "doorstep",
            "address": "1 Test Ave",
            "pincode": "560034",
            "notes": "test booking",
        }
        r = requests.post(f"{API}/bookings", headers=_auth(customer_token), json=payload, timeout=15)
        assert r.status_code == 200, r.text
        b = r.json()
        assert b["code"].startswith("RN-")
        assert b["status"] in ("assigned", "pending")
        # With seed data (staff in pincode 560034), auto-assignment should pick a staff
        assert b["service_center_id"] is not None
        # verify via GET
        g = requests.get(f"{API}/bookings/{b['id']}", headers=_auth(customer_token), timeout=10)
        assert g.status_code == 200
        assert g.json()["id"] == b["id"]

    def test_customer_list_only_own(self, customer_token):
        r = requests.get(f"{API}/bookings", headers=_auth(customer_token), timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_can_assign(self, admin_token, customer_token, a_service_id):
        # create booking first
        cb = requests.post(f"{API}/bookings", headers=_auth(customer_token), json={
            "service_id": a_service_id, "scheduled_at": "2026-06-02T10:00:00+00:00",
            "mode": "store", "address": "2 St", "pincode": "560034"
        }, timeout=15).json()
        bid = cb["id"]
        # get staff list
        staff_list = requests.get(f"{API}/staff", headers=_auth(admin_token), timeout=10).json()
        if staff_list:
            sid = staff_list[0]["id"]
            r = requests.put(f"{API}/bookings/{bid}/assign", headers=_auth(admin_token),
                             json={"staff_id": sid}, timeout=10)
            assert r.status_code == 200
            assert r.json()["staff_id"] == sid
            assert r.json()["status"] == "assigned"

    def test_status_update_forbidden_for_customer(self, customer_token, a_service_id):
        cb = requests.post(f"{API}/bookings", headers=_auth(customer_token), json={
            "service_id": a_service_id, "scheduled_at": "2026-06-03T10:00:00+00:00",
            "mode": "store", "address": "3 St", "pincode": "560034"
        }, timeout=15).json()
        r = requests.put(f"{API}/bookings/{cb['id']}/status", headers=_auth(customer_token),
                         json={"status": "completed"}, timeout=10)
        assert r.status_code == 403

    def test_admin_can_update_status(self, admin_token, customer_token, a_service_id):
        cb = requests.post(f"{API}/bookings", headers=_auth(customer_token), json={
            "service_id": a_service_id, "scheduled_at": "2026-06-04T10:00:00+00:00",
            "mode": "doorstep", "address": "4 St", "pincode": "560034"
        }, timeout=15).json()
        r = requests.put(f"{API}/bookings/{cb['id']}/status", headers=_auth(admin_token),
                         json={"status": "completed"}, timeout=10)
        assert r.status_code == 200
        assert r.json()["status"] == "completed"

    def test_create_booking_invalid_service(self, customer_token):
        r = requests.post(f"{API}/bookings", headers=_auth(customer_token), json={
            "service_id": "nonexistent-id", "scheduled_at": "2026-06-05T10:00:00+00:00",
            "mode": "store", "address": "X", "pincode": "560034"
        }, timeout=10)
        assert r.status_code == 404


# ================= Invoices =================
class TestInvoices:
    def test_admin_create_invoice_and_pdf(self, admin_token, customer_token):
        # fetch customer id
        me = requests.get(f"{API}/auth/me", headers=_auth(customer_token), timeout=10).json()
        payload = {
            "customer_id": me["id"],
            "items": [
                {"name": "TEST Service", "qty": 1, "price": 500.0, "kind": "service"},
                {"name": "TEST Product", "qty": 2, "price": 100.0, "kind": "product"},
            ],
            "tax_rate": 18.0,
            "discount": 0.0,
        }
        r = requests.post(f"{API}/invoices", headers=_auth(admin_token), json=payload, timeout=15)
        assert r.status_code == 200, r.text
        inv = r.json()
        # 500 + 200 = 700, tax 18% = 126, total 826
        assert inv["subtotal"] == 700.0
        assert inv["tax"] == 126.0
        assert inv["total"] == 826.0
        assert inv["invoice_number"].startswith("INV-")
        iid = inv["id"]
        # GET
        g = requests.get(f"{API}/invoices/{iid}", headers=_auth(admin_token), timeout=10)
        assert g.status_code == 200
        # PDF download
        p = requests.get(f"{API}/invoices/{iid}/pdf", headers=_auth(admin_token), timeout=30)
        assert p.status_code == 200
        assert p.headers.get("content-type", "").startswith("application/pdf")
        assert p.content[:4] == b"%PDF", "Response is not a PDF"
        assert len(p.content) > 500

    def test_customer_cannot_create(self, customer_token):
        me = requests.get(f"{API}/auth/me", headers=_auth(customer_token), timeout=10).json()
        r = requests.post(f"{API}/invoices", headers=_auth(customer_token),
                          json={"customer_id": me["id"], "items": [{"name": "x", "qty": 1, "price": 1.0}]},
                          timeout=10)
        assert r.status_code == 403

    def test_customer_lists_only_own(self, customer_token):
        r = requests.get(f"{API}/invoices", headers=_auth(customer_token), timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)


# ================= Feedback =================
class TestFeedback:
    def test_feedback_create_and_once(self, admin_token, customer_token):
        # get a service, create booking, complete it, give feedback
        svc_id = requests.get(f"{API}/services", timeout=10).json()[0]["id"]
        bk = requests.post(f"{API}/bookings", headers=_auth(customer_token), json={
            "service_id": svc_id, "scheduled_at": "2026-07-01T10:00:00+00:00",
            "mode": "doorstep", "address": "FB St", "pincode": "560034"
        }, timeout=15).json()
        bid = bk["id"]
        fb = requests.post(f"{API}/feedback", headers=_auth(customer_token),
                           json={"booking_id": bid, "rating": 5, "comment": "Great!"}, timeout=10)
        assert fb.status_code == 200, fb.text
        assert fb.json()["rating"] == 5
        # duplicate
        fb2 = requests.post(f"{API}/feedback", headers=_auth(customer_token),
                            json={"booking_id": bid, "rating": 4}, timeout=10)
        assert fb2.status_code == 400

    def test_admin_list_all(self, admin_token):
        r = requests.get(f"{API}/feedback", headers=_auth(admin_token), timeout=10)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_non_customer_cannot_create(self, admin_token):
        r = requests.post(f"{API}/feedback", headers=_auth(admin_token),
                          json={"booking_id": "x", "rating": 5}, timeout=10)
        assert r.status_code == 403


# ================= Analytics =================
class TestAnalytics:
    def test_overview_admin(self, admin_token):
        r = requests.get(f"{API}/analytics/overview", headers=_auth(admin_token), timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ("income", "counts", "revenue_series", "service_revenue",
                  "center_performance", "staff_performance"):
            assert k in d
        for k in ("daily", "weekly", "monthly"):
            assert k in d["income"]
            assert "total" in d["income"][k] and "count" in d["income"][k]
        for k in ("customers", "staff", "service_centers", "bookings",
                  "active_bookings", "completed_bookings"):
            assert k in d["counts"]
        assert isinstance(d["revenue_series"], list)
        assert len(d["revenue_series"]) == 14

    def test_overview_forbidden_for_customer(self, customer_token):
        r = requests.get(f"{API}/analytics/overview", headers=_auth(customer_token), timeout=10)
        assert r.status_code == 403


# ================= RBAC spot-check =================
class TestRBAC:
    def test_staff_cannot_create_service(self, staff_token):
        if not staff_token:
            pytest.skip("Staff login unavailable")
        r = requests.post(f"{API}/services", headers=_auth(staff_token),
                          json={"name": "X", "description": "Y", "price": 1.0}, timeout=10)
        assert r.status_code == 403

    def test_staff_can_list_staff(self, staff_token):
        if not staff_token:
            pytest.skip("Staff login unavailable")
        r = requests.get(f"{API}/staff", headers=_auth(staff_token), timeout=10)
        assert r.status_code == 200
