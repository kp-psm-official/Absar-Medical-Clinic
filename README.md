# ABSAR MEDICAL CLINIC (AMC) — Hospital Management System

Free, fully manageable hospital management system for a small clinic in Pakistan.
Built with Next.js 14 (App Router), TypeScript, Tailwind CSS and Prisma.

![ABSAR MEDICAL CLINIC](public/logo.png)

**Tagline:** YOUR HEALTH, OUR PRIORITY
**Brand colours:** green `#18B66A` to `#087B59`, navy `#123B57`
**Logo / favicon:** real files in `public/` — `logo.svg`, `logo.png`, `favicon.svg`, `favicon.png`, `favicon.ico`.
To replace the logo later, replace those files in `public/` with the same names.
Source zip from the clinic: `AMC_Medical_Clinic_Logo_and_Favicon`.

## What it does — v2 (Dec 2026)

- **Professional home page** (`/`) — clinical hospital homepage with hero, About, Working Hours, Our Team, Departments, Services, Patient App, Testimonials, News and Careers, in AMC's own wording and colours. Doctors and staff come from the database with photos and about text (Admin can change them). Sticky white header with **Staff Login** and **Book Appointment Online**. The AMC logo fades in and rises slightly once on load. The staff dashboard moved to `/dashboard`.
- **Staff Login** (`/staff-login`) — a professional login form: staff sign in with the username and password set for them by Admin in the Admin portal. Passwords are stored only as a scrypt hash. Staff portals (Dashboard, Reception, Doctor, Lab, Billing, Pharmacy, Admin, Setup) require a staff login. Admin sets each staff member's username and password in the Admin portal, and should change passwords after first use.
- **Admin portal** (`/admin`) — Admin can add / remove / edit anything: staff (including Reception + Billing access in the same portal), doctors (photo, about, qualification, consultation fee), lab tests, medicines and prices, and all fees (registration fee, clinic phone, address, timings).
- **Doctor speciality logic** — each doctor has a speciality / department. The Doctor portal shows that doctor's related medicines and tests first, with a “show all” search for the rest. Doctors can advise a concession / discount for Reception.
- **Prescribing by box or tablets** — prescribe a whole box/pack (pack price) or a number of loose tablets (pack price ÷ tablets per pack), with dosage and duration. The bill calculates correctly for both.
- **Billing edit & recall** — recall any paid or unpaid receipt by bill number, patient name or phone. Admin / Doctor can edit a bill: remove a medicine or test the patient does not want, add a medicine, change the discount — the total recalculates, then reprint.
- **Pharmacy catalogue** — curated common Pakistan medicines (about 90 in the seed, up from 12), with brand, generic formula, strength, pack size, tablets per pack, price PKR, stock, manufacturer and category. Prices are Dec 2026, checked against DRAP's PharmaPrice Index (July 2026) and Pakistan online pharmacy listings where available — see `prisma/catalogue.ts`. This is NOT literally every medicine in Pakistan, and non-essential prices are deregulated, so check the MRP on the pack. Admin can add, remove or edit any medicine or price.
- **Lab catalogue** — comprehensive common lab tests (about 65 in the seed, up from 8), by category (Blood, Urine, Stool, Hormones, Cardiac, Imaging, Other), with PKR price and normal range. Admin can add, remove or edit tests.
- **Direct lab & direct pharmacy** — Lab can do a test, and Pharmacy can sell medicines, without a doctor, by entering the patient's initial data (name, father name, CNIC, phone, age, gender). The sale is added to the patient's record with date and time and shows to all staff (Dashboard, Lab, Pharmacy).
- **Separate printing** — Lab can print its own receipt / report and Pharmacy its own receipt, separately, for direct sales (`/direct/[id]`), and both are added to the patient record.
- **Receipt** — A4 size, 0.3 inch margin, AMC logo, all fees and medicines, and a small QR code for verification.
- **Register New Patient suggestions** — typing in any box (name, father name, CNIC, phone, address) suggests matching previous patients; picking one fills the form. A warning appears if a patient with the same CNIC or phone already exists, and the server will not register a duplicate CNIC/phone.
- **Database indexes** — Prisma indexes on Patient (CNIC, phone, name, father name), Visit, PrescriptionItem, LabOrder, Bill, Appointment, DirectSale, Medicine, LabTest and Staff, for fast patient search, duplicate detection and visit/billing/lab/pharmacy lookups.
- **Favicon** — `favicon.ico` is also in `src/app/favicon.ico` (and `icon.png`) so Next.js serves it as the app icon, and the layout links use `?v=2` to bust the old cached 404. If the tab still shows the old icon, hard-refresh (Ctrl+Shift+R) — the server returns HTTP 200 for `/favicon.ico` and `/favicon.png`.

## What it does — the exact clinic flow

1. **Reception** — register a patient (name, father name, CNIC, phone, address, age, gender),
   search an old patient, start a visit, select a doctor, registration fee.
2. **Appointments (online)** — public booking page. Patient picks a doctor, date and time slot.
   No double booking: one doctor, one slot.
3. **Doctor** — queue of waiting patients, consultation form (symptoms, diagnosis,
   vitals BP / heart rate / temperature / SpO2), prescribe medicines from the catalogue,
   order lab tests.
4. **Laboratory** — list of ordered tests, enter results, mark complete.
   When all tests for a visit are complete, the visit moves to Billing automatically.
5. **Billing at Reception** — one bill per visit: registration fee + consultation fee
   + lab charges + medicine prices, minus discount, payment by Cash / JazzCash /
   EasyPaisa / Card. Total is auto-calculated.
   **Printable receipt** (thermal 80mm and A4, browser print) showing ABSAR MEDICAL
   CLINIC, the logo, patient, visit, doctor, date/time, every fee and every medicine
   with qty and amount, total, and payment method.
6. **Pharmacy** — after payment, dispense medicines. Stock deducts automatically.
   Low-stock warning when stock is 10 or less.
   Medicine catalogue fields: brand name, generic formula / composition, strength,
   category, dosage form, manufacturer, expiry date, stock, price in PKR.
7. **Setup (Admin)** — manage doctors (name, department, consultation fee in PKR),
   lab tests (name, price in PKR, normal range), medicines.
8. **Dashboard** — counts by stage (Doctor, Lab, Billing, Pharmacy, Completed),
   today's revenue, today's appointments, low-stock list, recent visits.

## Ideas used

- **ICTHospital workflow:** register patient, book them in, prescribe, order lab tests,
  dispense, bill, read reports — end-to-end visit flow.
- **HMTP architecture:** Next.js frontend, role-based dashboards for admin, doctor,
  patient, nurse, lab technician and pharmacist, pharmacy medicines / prescriptions /
  dispensing / stock, lab tests / results, billing invoices / payments.

## Staff login

Staff sign in at `/staff-login` with a username and password set by Admin.
Passwords are stored only as a scrypt hash (see `src/lib/auth.ts`) and are
never shown on the site. The staff portals require a signed-in staff
session (cookie `amc-staff`, 12 hours). The public pages — home, online
appointments and staff login — stay open to everyone. For stronger
protection on the public internet, add a proper authentication provider
and HTTPS session signing before putting real patient data online.

## Run on localhost (free, no paid service needed)

Requirements: Node.js 18 or newer, npm.

```bash
git clone https://github.com/<your-github-user>/Absar-Medical-Clinic.git
cd Absar-Medical-Clinic
cp .env.example .env
# put the Neon Postgres DATABASE_URL in .env (same one Vercel uses)
npm install
npm run db:setup
npm run dev
```

Open: **http://localhost:3000**

`npm run db:setup` runs `prisma db push` (creates the tables in Neon
Postgres) and seeds sample data. The old local SQLite file
`prisma/dev.db` is no longer used — the app now uses Postgres
everywhere, so localhost and Vercel share the same database.

### If `prisma generate` fails with ECONNRESET (network / proxy)

On some networks Node cannot download the Prisma engines, while `curl`
can. The engines are for Prisma 5.22.0, commit
`605197351a3c8bdd595af2d2a9bc3025bca48ea2`, platform
`debian-openssl-3.0.x`. Download them with `curl`, then tell Prisma
to use the local files instead of downloading:

```bash
# 1. Download the library engine (note the underscore name)
curl -fL -o /tmp/libquery_engine.so.node.gz \
  "https://binaries.prisma.sh/all_commits/605197351a3c8bdd595af2d2a9bc3025bca48ea2/debian-openssl-3.0.x/libquery_engine.so.node.gz"
# 2. Also download query-engine.gz, schema-engine.gz and prisma-fmt.gz
#    from the same base URL, gunzip each one.
# 3. Place the four files in node_modules/@prisma/engines/ as:
#    libquery_engine-debian-openssl-3.0.x.so.node
#    query-engine-debian-openssl-3.0.x
#    schema-engine-debian-openssl-3.0.x
#    prisma-fmt-debian-openssl-3.0.x
# 4. Run every Prisma / Next command with these variables set:
export PRISMA_QUERY_ENGINE_LIBRARY="$PWD/node_modules/@prisma/engines/libquery_engine-debian-openssl-3.0.x.so.node"
export PRISMA_SCHEMA_ENGINE_BINARY="$PWD/node_modules/@prisma/engines/schema-engine-debian-openssl-3.0.x"
export PRISMA_QUERY_ENGINE_BINARY="$PWD/node_modules/@prisma/engines/query-engine-debian-openssl-3.0.x"
export PRISMA_FMT_BINARY="$PWD/node_modules/@prisma/engines/prisma-fmt-debian-openssl-3.0.x"
npm run db:setup
npm run build
npm run dev
```

This workaround was verified on 2026-12-05: with those variables set,
`prisma generate`, `db:setup`, `build` and `dev` all succeed.
- 4 doctors, 8 lab tests
- 12 common Pakistan medicines — **SAMPLE data, clearly marked sample.**
  Prices are sample PKR prices only. Edit them in Setup / Pharmacy to match
  your real Pakistan price list before real use.

Test the full flow locally:
1. Setup — check doctors, lab tests, medicines are there.
2. Reception — register a test patient, start a visit.
3. Doctor — fill symptoms/diagnosis, prescribe Panadol x 1, order CBC, Save.
4. Laboratory — enter a result, e.g. `Hb 13.2 g/dL - normal`, Save.
5. Billing — check the bill, add discount if any, Make bill & print receipt, Print.
6. Billing receipt page — Take payment.
7. Pharmacy — Dispense medicines, visit becomes Completed. Check stock went down.
8. Dashboard — Completed count goes up, today's revenue updates.

## Deploy on Vercel (free Hobby tier)

Vercel Hobby is free for personal / non-commercial use only, 2 GB memory and
1 vCPU per function. For a real paid clinic, use localhost in the clinic or
a paid plan — see the Vercel fair-use rules before commercial use.

Vercel has no database of its own, so the app uses a free Neon Postgres
database (region Singapore — nearest to Pakistan):

1. In Vercel Storage, create a free Neon Postgres database and connect it
   to this project. Vercel sets `DATABASE_URL` (and
   `DATABASE_URL_UNPOOLED`) automatically for Production and Preview.
2. In Vercel, import this repo from GitHub.
3. Deploy. The build (`npm run build`) runs `prisma db push` to create
   the tables and then the seed script — the seed only runs on a fresh,
   empty database, so redeploys never wipe clinic data. No manual
   `db push` / `db:seed` step is needed after the first deploy.
4. `prisma/schema.prisma` already uses `provider = "postgresql"`.
   Do not switch it back to `sqlite` — SQLite does not work on Vercel.

Backblaze B2 (optional, for files): the app does not need file storage to run.
If you later add report / X-ray uploads, store them in Backblaze B2 — first
10 GB free, S3-compatible — and keep patient records in Postgres.

## Project structure

```
Absar-Medical-Clinic/
  public/               logo.svg, logo.png, favicon.svg, favicon.png, favicon.ico
  prisma/
    schema.prisma       Doctor, Patient, Medicine, LabTest, Visit, PrescriptionItem, LabOrder, Bill, Appointment
    seed.ts             4 doctors, 8 lab tests, 12 SAMPLE Pakistan medicines
  src/
    app/
      page.tsx          Dashboard
      reception/        Register patient, search, start visit
      appointments/     Online booking, no double booking
      doctor/           Consultation, prescribe, order lab tests
      lab/              Enter lab results
      billing/          Make bill, printable receipt, take payment
      pharmacy/         Dispense, stock, medicine catalogue
      setup/            Doctors, lab tests, medicines
    lib/
      actions.ts        All server actions (register, visit, book, consult, lab, bill, pay, dispense)
      prisma.ts         Prisma client
      utils.ts          PKR formatting, time slots, payment methods
    components/
      PrintButton.tsx   Browser print for the receipt
```

## Licence

Free to use and change for ABSAR MEDICAL CLINIC. The ideas come from the
open-source ICTHospital (GPL-3.0) and HMTP projects; this code is a new,
separate implementation written for this clinic — check those licences if
you copy their code directly.
