# REANIMAR — Product Requirements Document

## Original Problem Statement
Build a production-ready, scalable, multi-location SaaS application for a mobile service company.
App Name: REANIMAR. Multi-role (Admin/Staff/Customer), pincode-based auto-assignment,
technician workflow, billing with PDF invoices, analytics dashboard, feedback/ratings,
and full admin control.

## User Personas
- **Admin**: Full platform control. Manages centers, pincodes, services, products, staff,
  customers, bookings, invoices, feedback; views analytics & income dashboard.
- **Staff (Technician)**: Sees own assigned jobs; updates status (assigned → on_the_way →
  reached → in_progress → completed); creates invoices.
- **Customer**: Browses services; books doorstep/store service; tracks status; downloads
  PDF invoices; rates experience.

## Architecture
- **Backend**: FastAPI + MongoDB (motor). Modular files: `server.py`, `auth_utils.py`,
  `email_service.py`, `pdf_service.py`. All routes prefixed `/api`.
- **Frontend**: React 19 + Shadcn UI + Tailwind. Pages under `src/pages/{admin|staff|customer|shared}`.
  Single SPA with role-based routing.
- **Auth**: JWT (bcrypt hashed passwords) — Authorization Bearer header primary;
  refresh tokens supported. Admin auto-seeded on startup.
- **Email**: Resend (placeholder key; emails log when unconfigured).
- **PDF**: ReportLab — invoice PDFs with brand blue header, tables, totals.

## Implemented (Apr 2026)
**Auth**
- `/api/auth/{register,login,logout,me,refresh,forgot-password,reset-password}`
- Brute-force lockout (5 attempts / 15 min)

**Admin**
- CRUD: service-centers, pincodes, services (incl. `/services/all`), products, staff, customers (list only)
- Bookings: list / assign / status
- Invoices: list / detail / PDF
- Feedback: list
- Analytics: `GET /api/analytics/overview` — daily/weekly/monthly income, counts,
  14-day revenue series, service mix, center & staff performance

**Staff**
- My Jobs with status transitions and inline invoice creation (service + product line items,
  tax %, discount, auto-total)

**Customer**
- Browse services; Book with pincode validation, doorstep/store mode
- Real-time status tracker (6 steps)
- Feedback with stars + comment (once per booking)
- Download PDF invoice

**Smart auto-assignment**
- Pincode → mapped service-center → least-loaded staff of that center
- Admin can manually override via assign endpoint

**Pages/Routes**
- `/` landing, `/login`, `/register`, `/forgot-password`, `/reset-password`
- `/admin/*` (11 pages), `/staff/*` (2 pages), `/customer/*` (5 pages)

## Test Coverage
- `40/40` backend tests passing (`/app/backend/tests/test_reanimar.py`)
- Frontend verified: landing page + admin login → overview render

## Environment & Credentials
- Admin: `admin@reanimar.com` / `Admin@123`
- Staff seed: `rajesh@reanimar.com` / `Staff@123`
- Customer seed: `customer@reanimar.com` / `Customer@123`
- `RESEND_API_KEY` = placeholder (swap to real key to enable emails)

## Deferred / P1 Backlog
- SMS notifications (Twilio) for OTP + booking updates
- GPS live tracking (schema/status fields ready)
- Full multi-language translation (scaffolding in place; default EN)
- Admin priority-weighting for auto-assign
- Server-side pagination on list endpoints
- Split `server.py` into routers per resource (>700 lines)
- Service-center round-robin (current: picks first mapped)

## Next Tasks
- Share a real Resend API key to go live with emails
- Add custom branding (logo upload, color overrides per tenant)
- Seed richer demo data (10+ services, historical bookings) before launch
