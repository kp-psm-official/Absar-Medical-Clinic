# ABSAR MEDICAL CLINIC (AMC) — Hospital Management System

Free, fully manageable hospital management system for a small clinic in Pakistan.
Built with Next.js 14 (App Router), TypeScript, Tailwind CSS and Prisma.

![ABSAR MEDICAL CLINIC](public/logo.png)

**Tagline:** YOUR HEALTH, OUR PRIORITY
**Brand colours:** green `#18B66A` to `#087B59`, navy `#123B57`
**Logo / favicon:** real files in `public/` — `logo.svg`, `logo.png`, `favicon.svg`, `favicon.png`, `favicon.ico`.
To replace the logo later, replace those files in `public/` with the same names.
Source zip from the clinic: `AMC_Medical_Clinic_Logo_and_Favicon`.

## What it does — v3 (Dec 2026)

- **All workflow forms run through JSON API routes, not server actions** (`src/app/api/*`, logic in `src/lib/handlers.ts`, session checks in `src/lib/session.ts`). Server actions failed live on Vercel with HTTP 500 "Connection closed"; the same work through JSON routes (like `/api/login`, which already worked) does not. Every form posts to its route and follows the returned redirect. Staff routes require a signed-in staff session; admin routes require the ADMIN role; online booking is public.
- **Professional home page** (`/`) — redesigned: Fraunces serif display type + Inter body, navy utility bar (phone, hours, address) above a polished sticky white header, premium hero with the AMC logo 3D rotation and the exact slogan "Welcome to ABSAR MEDICAL CLINIC - Rustam Mardan. Committed to providing quality healthcare to all our patients 24/7". No emoji, no invented numbers (every count shown comes from the database), no stock-photo faces presented as patients. Sections: About, Working Hours, Our Team (only when Admin adds doctors/staff with a photo), Departments, Services, Patient App, Why AMC, News, Careers. Doctors and staff come from the database with photos and about text (Admin can change them). The home page shows NO doctors or staff until Admin adds them with a photo.
- **Staff Login** (`/staff-login`) — a professional login form: staff sign in with the username and password set for them by Admin in the Admin portal. Passwords are stored only as a scrypt hash. The login page has no header, no footer links and no other links — only the login form and the developer credit ("Developed by Syed Abdur Rahman", photo + WhatsApp link). Staff portals (Dashboard, Reception, Doctor, Lab, Billing, Pharmacy, Admin, Setup) require a staff login. Login is one fast database query. The only staff account after the 2026-12-05 reset is the admin account, username `admin`, password `admin@123` (Admin can change it in the Admin portal; the one-time reset in the seed, guarded by `staff_reset_admin_only_v1`, never runs again, so an Admin-changed password is never reset by a redeploy).
- **Admin portal** (`/admin`) — ADMIN ONLY. Only the admin account can open it or the Setup page, and only Admin can add staff or manage the whole website: staff add/edit/remove, doctors, lab tests, medicines, prices, fees and homepage content. This is enforced in the middleware (role check on the `amc-staff` cookie), in the Admin/Setup pages (non-admin staff are redirected to the Dashboard), in the Dashboard (Admin links are hidden from non-admin staff), and in every admin API route (ADMIN role required). The last admin account cannot be deleted or demoted. One clear "Add a staff member" form at the top: pick the type — Main Doctor (exactly 2, enforced; the option is disabled while both slots are taken), Doctor (other, with department / speciality), Reception staff, or Other Staff (Lab, Pharmacy, Nurse, etc.) — and only the fields for that type are shown. Doctors get name, department, qualification, fee, photo and about (they do not sign in). Staff get a username and password for Staff Login, plus department, photo and about. Every staff member and doctor can have a photo uploaded from the PC: pick a photo in the add/edit form and it is uploaded to Backblaze B2 photo storage (only its link is saved in the database), and it shows on the staff list, the doctor page and the home page when Admin features them with a photo. Below it, Admin can edit or remove any staff member or doctor, lab tests, medicines and prices, and all fees (registration fee, clinic phone, address, timings). Admin can also change the homepage hospital photo from the Fees & Clinic Details form (setting `homepagePhotoUrl`): paste a new image link and save, or upload a photo from the PC with the photo uploader: pick a size (Wide 16:9, Standard 4:3, Square 1:1, Tall 3:4), drag the photo inside the live crop preview and zoom to frame it, then upload — the photo is cropped to the chosen size before saving (images only, max 2 MB, stored in Backblaze B2, only its link is saved in the database). Uploading a new photo replaces the old one — the old photo is deleted from B2 and no longer shows anywhere. The home page hero photo updates at once, no code change needed. A "Start clean" section deletes ALL patients and doctors (never medicines, lab tests or staff accounts) once testing is done.
- **Main doctors (exactly 2)** — Admin marks/unmarks them in the Admin portal. A main doctor sees ALL medicines and ALL lab tests in the Doctor portal and can select any. All other doctors see ONLY the medicines and tests for their own field/speciality (the "show all" list is hidden from them). The limit of 2 is enforced when adding or editing a doctor.
- **Doctor speciality logic** — each doctor has a speciality / department. Medicines are picked through a search box (the catalogue is too big for a list); the search is limited to the doctor's speciality unless they are a main doctor. Doctors can advise a concession / discount for Reception.
- **Prescribing by box or tablets** — prescribe a whole box/pack (pack price) or a number of loose tablets (pack price ÷ tablets per pack), with dosage and duration. The bill calculates correctly for both.
- **Billing edit & recall** — recall any paid or unpaid receipt by bill number, patient name or phone. Admin / Doctor can edit a bill: remove a medicine or test the patient does not want, add a medicine (search box), change the discount — the total recalculates, then reprint.
- **Pharmacy catalogue — all registered Pakistan medicines** — 20,674 priced packs from the official DRAP price list via MedInfoBase (snapshot 5 December 2026, `prisma/medinfobase-pakistan-prices.csv`, source: https://medinfobase.com/price-observatory/data.csv — free for non-commercial use with attribution; commercial re-use needs MedInfoBase permission), plus the AMC curated list. This is the largest reliable usable list found — DRAP's full registry is about 130,000 registrations, most without a current price, so this is NOT literally every registered medicine; the source and count are stated on the Pharmacy page and here. Every imported medicine starts at stock 0; Admin updates quantities in Admin. The list is searchable and paginated (50 per page) so it never slows the site. Fields: brand, generic formula, strength, form, pack, PKR price, DRAP registration number where known, stock, manufacturer, category.
- **Lab catalogue** — comprehensive common lab tests (61 in the seed), by category (Blood, Urine, Stool, Hormones, Cardiac, Imaging, Other), with PKR price and normal range. Admin can add, remove or edit tests.
- **Lab portal — Pakistani standard** — every test lists ALL of its parameters with normal ranges, blank for lab staff to enter. CBC includes Haemoglobin, Platelets, White Blood Cells, Red Blood Cells, Haematocrit, MCV, MCH, MCHC, Neutrophils, Lymphocytes, Monocytes, Eosinophils, Basophils and RDW. Also LFT, Lipid Profile, KFT, Urine Complete, Thyroid Profile, Serum Electrolytes and single-parameter tests. Parameter panels live in `prisma/labPanels.ts` and are seeded into `LabTestParameter`. Each patient test can be printed separately, and ALL tests for one patient print together on ONE A4 page (`/lab-report/[visitId]`, single test with `?test=<orderId>`), from Reception and from Laboratory.
- **Direct lab & direct pharmacy** — Lab can do a test, and Pharmacy can sell medicines, without a doctor, by entering the patient's initial data (name, father name, CNIC, phone, age, gender). The sale is added to the patient's record with date and time and shows to all staff (Dashboard, Lab, Pharmacy). Direct lab results use the same parameter panels.
- **Separate printing** — Lab can print its own receipt / report and Pharmacy its own receipt, separately, for direct sales (`/direct/[id]`), and both are added to the patient record.
- **Receipt** — A4 size, 0.3 inch margin, AMC logo, all fees and medicines, and a small QR code for verification.
- **Register New Patient suggestions** — typing in any box (name, father name, CNIC, phone, address) suggests matching previous patients; picking one fills the form. A warning appears if a patient with the same CNIC or phone already exists, and the server will not register a duplicate CNIC/phone.
- **Speed** — one cached Prisma client per serverless instance (production included), no full-catalogue loads anywhere (medicines and tests are searched/paginated through `GET /api/medicines` and `GET /api/lab-tests`), dashboard revenue is a database aggregate instead of loading every paid bill, and the home page counts are simple counts.
- **Database indexes** — Prisma indexes on Patient (CNIC, phone, name, father name), Visit, PrescriptionItem, LabOrder, Bill, Appointment, DirectSale, Medicine, LabTest and Staff, for fast patient search, duplicate detection and visit/billing/lab/pharmacy lookups.
- **Favicon** — `favicon.ico` is also in `src/app/favicon.ico` (and `icon.png`) so Next.js serves it as the app icon, and the layout links use `?v=2` to bust the old cached 404. If the tab still shows the old icon, hard-refresh (Ctrl+Shift+R) — the server returns HTTP 200 for `/favicon.ico` and `/favicon.png`.
- **Start clean** — after testing, Admin (or a one-time run) clears ALL patients and doctors from the Admin portal ("Start clean" section, `POST /api/admin/clear-data`). Medicines, lab tests, lab parameters and staff accounts are never touched. The seed never re-adds doctors afterwards (guarded by the `doctors_seeded` setting).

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

Backblaze B2 photo storage (free tier: first 10 GB storage free).
All photos — the homepage hospital photo and every doctor and staff
photo — are stored in a Backblaze B2 bucket, and only their public
URL is saved in the database. The database never holds image data,
so it stays light. Uploads are Admin-only, images only, max 2 MB.
When a photo is replaced or its staff member / doctor is removed,
the old photo is deleted from B2 too.

Set it up (free, no code change needed):
1. Create a free Backblaze account at backblaze.com, open B2 Cloud
   Storage, and create a bucket (for example `amc-clinic-photos`)
   with Files in Bucket set to Public, so photos can be shown on the
   website.
2. On the bucket page, note the S3 endpoint for its region, for
   example `https://s3.us-west-004.backblazeb2.com`, and the friendly
   URL, for example `https://f005.backblazeb2.com/file/amc-clinic-photos`.
3. App Keys -> Add a New Application Key: give it access to that
   bucket only, with read and write. Copy the key ID and the
   application key right away — the application key is shown only
   once.
4. In Vercel, project absar-medical-clinic -> Settings -> Environment
   Variables, add for Production and Preview:
   `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET_NAME`,
   `B2_ENDPOINT`, `B2_PUBLIC_URL`. Then redeploy.
5. If the homepage photo is still stored in the database (a data
   URL), open the Admin portal -> Fees & Clinic Details and click
   "Move current photo to B2 storage". After that, no photo data is
   left in the database.
Until the B2 keys are set, PC photo uploads show "not set up yet"
and pasted photo links still work. The code for this is in
`src/lib/b2.ts` (dependency-free S3-compatible upload/delete);
the upload routes are `POST /api/admin/homepage-photo/upload`,
`POST /api/admin/photos/upload` and
`POST /api/admin/homepage-photo/migrate`.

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
