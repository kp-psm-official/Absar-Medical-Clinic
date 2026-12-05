import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { b2DisplayUrl } from "@/lib/b2";
import { DEPARTMENTS, getDepartmentStatus, getDepartmentStatuses, isBookable } from "@/lib/departments";
import SplashScreen from "@/components/SplashScreen";
import HealthGuides from "@/components/HealthGuides";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Absar Medical Clinic (AMC) | Medical Clinic in Rustam, Mardan",
  description:
    "Comprehensive Healthcare, Closer to Home. Medical consultations, diagnostic laboratory, and in-house pharmacy at Shereen Khan Chowk, Rustam, District Mardan.",
};

export default async function HomePage() {
  const [doctors, staff, medCount, testCount, settings] = await Promise.all([
    prisma.doctor.findMany({
      where: { active: true, showOnHome: true, photoUrl: { not: "" } },
      orderBy: { name: "asc" },
    }),
    prisma.staff.findMany({
      where: { active: true, showOnHome: true, photoUrl: { not: "" } },
      orderBy: { role: "asc" },
    }),
    prisma.medicine.count(),
    prisma.labTest.count(),
    prisma.clinicSetting.findMany(),
  ]);

  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0315-8306278");
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const address = get("clinicAddress", "Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan");
  const timings = get("clinicTimings", "9:00 AM – 6:00 PM, Monday to Saturday");
  const regFee = get("registrationFee", "200");
  const heroPhoto = b2DisplayUrl(
    get("homepagePhotoUrl", "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80")
  );
  const statuses = getDepartmentStatuses(settings);
  const gynecologyDesc = get(
    "departmentGynecologyDescription",
    DEPARTMENTS.find((d) => d.name === "Gynecology")?.description || ""
  );

  const visibleDoctors = doctors.filter((d) => isBookable(getDepartmentStatus(d.department, statuses)));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    name: "Absar Medical Clinic (AMC)",
    url: "https://absar-medical-clinic.vercel.app",
    telephone: phone,
    foundingDate: "2026-10-18",
    founder: {
      "@type": "Physician",
      name: "Dr. Syed Absaar Ali",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: "Shereen Khan Chowk, Rustam",
      addressLocality: "Mardan",
      addressRegion: "Khyber Pakhtunkhwa",
      addressCountry: "PK",
    },
  };

  const fullBleed = "relative left-1/2 w-screen -translate-x-1/2";
  const inner = "max-w-7xl mx-auto px-4";

  return (
    <div className="-mt-5 sm:-mt-6">
      <SplashScreen />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ---------- Hero ---------- */}
      <section className={`${fullBleed} bg-white border-b border-slate-200`}>
        <div className={`${inner} py-10 sm:py-14 md:py-16 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center`}>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs sm:text-sm font-bold text-amc-green tracking-wide uppercase">
              Shereen Khan Chowk, Rustam &middot; District Mardan
            </p>
            <h1 className="font-display text-3xl sm:text-4xl md:text-[46px] font-bold text-amc-navy leading-[1.15]">
              Comprehensive Healthcare, Closer to Home.
            </h1>
            <p className="text-slate-700 text-base sm:text-lg leading-relaxed max-w-2xl">
              Absar Medical Clinic is committed to providing accessible medical consultations and essential healthcare services to the people of Rustam and surrounding communities.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href="/appointments"
                className="bg-amc-green text-white px-6 py-3.5 rounded-lg font-bold text-center hover:bg-amc-dark transition"
              >
                Book an Appointment
              </Link>
              <Link
                href="/departments"
                className="border border-slate-300 bg-white text-amc-navy px-6 py-3.5 rounded-lg font-bold text-center hover:bg-slate-50 transition"
              >
                Explore Our Services
              </Link>
              <a
                href={telHref}
                className="border border-slate-200 bg-amc-surface text-amc-navy px-5 py-3.5 rounded-lg font-semibold text-center hover:bg-slate-100 transition text-sm flex items-center justify-center"
              >
                Call: {phone}
              </a>
            </div>

            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="font-bold text-amc-navy text-xl">{testCount}</div>
                <div className="text-slate-600 text-xs">Lab tests offered</div>
              </div>
              <div>
                <div className="font-bold text-amc-navy text-xl">{medCount.toLocaleString()}</div>
                <div className="text-slate-600 text-xs">Pharmacy catalogue</div>
              </div>
              <div>
                <div className="font-bold text-amc-navy text-xl">Rs {regFee}</div>
                <div className="text-slate-600 text-xs">Registration fee</div>
              </div>
              <div>
                <div className="font-bold text-amc-navy text-xl">Mon &ndash; Sat</div>
                <div className="text-slate-600 text-xs">9:00 AM &ndash; 6:00 PM</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <Image
              src={heroPhoto}
              alt="Absar Medical Clinic in Rustam, Mardan"
              width={1000}
              height={720}
              className="w-full h-[240px] sm:h-[320px] md:h-[360px] object-cover rounded-xl border border-slate-200"
              priority
              unoptimized={heroPhoto.startsWith("/api/photo")}
            />
            <p className="text-xs text-slate-500">
              Inaugurated on 18 October 2026 &middot; Shereen Khan Chowk, Rustam, District Mardan
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Clinic Overview & Founder Introduction ---------- */}
      <section className={`${fullBleed} bg-amc-surface py-12 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} grid lg:grid-cols-12 gap-8 items-start`}>
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">
              Serving Rustam &amp; Surrounding Communities
            </h2>
            <p className="text-slate-700 leading-relaxed">
              Founded by <strong>Dr. Syed Absaar Ali</strong> and officially inaugurated on <strong>18 October 2026</strong>, Absar Medical Clinic brings patient registration, medical consultation, diagnostic laboratory testing, itemized billing, and pharmacy dispensing together in one accessible facility at Shereen Khan Chowk, Rustam.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Our mission is to provide accessible, responsible, and compassionate healthcare while treating every patient with dignity and respect—and keeping digital visit records on file so follow-up care is continuous and accurate.
            </p>
            <div className="flex flex-wrap gap-4 pt-1">
              <Link href="/about" className="text-sm font-bold text-amc-green hover:underline">
                Read Our Story &amp; Inauguration History &rarr;
              </Link>
              <Link href="/doctors" className="text-sm font-bold text-amc-navy hover:underline">
                Meet Dr. Syed Absaar Ali &rarr;
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-amc-navy">Founder &amp; Lead Physician</h3>
            <div className="space-y-2 text-sm text-slate-700">
              <p className="font-bold text-base text-amc-navy">Dr. Syed Absaar Ali</p>
              <p className="font-semibold text-amc-green">General Physician</p>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                <li>Former House Physician at MH / CMH Rawalpindi</li>
                <li>Best Doctor Award recipient</li>
              </ul>
            </div>
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
              <p><strong>Address:</strong> {address}</p>
              <p><strong>OPD Hours:</strong> {timings} (Sunday Closed)</p>
              <p><strong>Phone:</strong> <a href={telHref} className="font-bold text-amc-green hover:underline">{phone}</a></p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Active Team from DB (only when Admin adds with photo & Show on home) ---------- */}
      {(visibleDoctors.length > 0 || staff.length > 0) && (
        <section id="doctors" className={`${fullBleed} bg-white py-12 sm:py-14 border-b border-slate-200`}>
          <div className={`${inner} space-y-8`}>
            {visibleDoctors.length > 0 && (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Available Clinic Doctors</h2>
                    <p className="text-sm text-slate-600 mt-1">Doctors currently active on the Absar Medical Clinic schedule.</p>
                  </div>
                  <Link href="/appointments" className="text-sm font-bold text-amc-green hover:underline">
                    Schedule a Consultation &rarr;
                  </Link>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {visibleDoctors.map((d) => {
                    const photo = b2DisplayUrl(d.photoUrl);
                    return (
                      <div key={d.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                        <Image
                          src={photo}
                          alt={d.name}
                          width={400}
                          height={280}
                          className="w-full h-56 object-cover"
                          unoptimized={photo.startsWith("/api/photo")}
                        />
                        <div className="p-4 space-y-1.5 flex-1 flex flex-col">
                          <h3 className="font-bold text-lg text-amc-navy">{d.name}</h3>
                          <p className="text-sm font-semibold text-amc-green">{d.department}</p>
                          {d.qualification && <p className="text-xs text-slate-500">{d.qualification}</p>}
                          <p className="text-sm text-slate-600 flex-1">{d.about || "Physician at Absar Medical Clinic."}</p>
                          <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-sm font-bold text-amc-navy">Fee: {pkr(d.fee)}</span>
                            <Link href={`/appointments?doctorId=${d.id}`} className="text-sm font-bold text-amc-green hover:underline">
                              Book Slot &rarr;
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {staff.length > 0 && (
              <div>
                <h3 className="font-display text-xl font-bold text-amc-navy mb-4">Clinical &amp; Support Team</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {staff.slice(0, 6).map((s) => {
                    const photo = b2DisplayUrl(s.photoUrl);
                    return (
                      <div key={s.id} className="bg-amc-surface border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
                        <Image
                          src={photo}
                          alt={s.name}
                          width={64}
                          height={64}
                          className="rounded-full w-16 h-16 object-cover shrink-0"
                          unoptimized={photo.startsWith("/api/photo")}
                        />
                        <div>
                          <h4 className="font-bold text-amc-navy">{s.name}</h4>
                          <p className="text-xs font-semibold text-amc-green">{s.role}{s.department ? ` · ${s.department}` : ""}</p>
                          {s.about && <p className="text-xs text-slate-600 mt-1">{s.about}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- Healthcare Services & Departments ---------- */}
      <section id="services" className={`${fullBleed} bg-white py-12 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner}`}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Departments &amp; Clinical Services</h2>
              <p className="text-sm sm:text-base text-slate-600 mt-1">
                Verified departmental availability across outpatient care, diagnostic testing, and pharmacy.
              </p>
            </div>
            <Link href="/departments" className="text-sm font-bold text-amc-green hover:underline">
              View All Department Details &rarr;
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {DEPARTMENTS.map((dep) => {
              const status = statuses[dep.name];
              const isComingSoon = status === "COMING_SOON";
              const isUnavailable = status === "TEMPORARILY_UNAVAILABLE";
              const badge = isComingSoon
                ? "COMING SOON"
                : isUnavailable
                  ? "TEMPORARILY UNAVAILABLE"
                  : "Operational";
              const href =
                dep.name === "Diagnostic Laboratory"
                  ? "/laboratory"
                  : dep.name === "In-House Pharmacy"
                    ? "/pharmacy-info"
                    : `/departments#${dep.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
              const desc =
                dep.name === "Gynecology"
                  ? gynecologyDesc
                  : dep.name === "Diagnostic Laboratory"
                    ? `${testCount} blood, urine, hormone, liver, kidney, and cardiac tests with printed A4 parameter reports.`
                    : dep.name === "In-House Pharmacy"
                      ? `${medCount.toLocaleString()} catalogue medicines priced at official DRAP MRP, dispensed by box or loose tablets.`
                      : dep.description;

              return (
                <div
                  key={dep.name}
                  className={`border rounded-xl p-5 flex flex-col justify-between ${
                    isComingSoon ? "border-amber-200 bg-amber-50/40" : "border-slate-200 bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="font-bold text-lg text-amc-navy">{dep.name}</h3>
                      <span
                        className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
                          isComingSoon
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : isUnavailable
                              ? "bg-slate-200 text-slate-700"
                              : "bg-amc-light text-amc-green"
                        }`}
                      >
                        {badge}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-100">
                    <Link href={href} className="text-sm font-bold text-amc-green hover:underline">
                      {isComingSoon ? "View Upcoming Status" : "Learn More"} &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Laboratory & Pharmacy Highlights + How a Visit Works ---------- */}
      <section className={`${fullBleed} bg-amc-surface py-12 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} grid lg:grid-cols-12 gap-6 sm:gap-8`}>
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="font-display text-2xl font-bold text-amc-navy mb-4">How a Clinic Visit Works</h2>
            <ol className="space-y-3 text-sm text-slate-700">
              <li>
                <strong className="text-amc-navy">1. Registration at Reception:</strong> Register once with your name and phone number; returning patients are located immediately.
              </li>
              <li>
                <strong className="text-amc-navy">2. Physician Consultation:</strong> Your doctor records vitals, examines you, and writes digital prescriptions or laboratory orders.
              </li>
              <li>
                <strong className="text-amc-navy">3. On-Site Diagnostic Laboratory:</strong> Samples are processed in-house with multi-parameter Pakistani-standard reference ranges on A4 reports.
              </li>
              <li>
                <strong className="text-amc-navy">4. Itemized Billing:</strong> Pay by Cash, JazzCash, EasyPaisa, or Card at Reception and receive a QR-verified A4 receipt.
              </li>
              <li>
                <strong className="text-amc-navy">5. Pharmacy Dispensing:</strong> Collect prescribed medicines by box or tablet directly from our pharmacy counter.
              </li>
            </ol>
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-sm font-bold">
              <Link href="/laboratory" className="text-amc-green hover:underline">Browse Laboratory Tests &rarr;</Link>
              <Link href="/pharmacy-info" className="text-amc-navy hover:underline">Pharmacy Information &rarr;</Link>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-2">
              <h3 className="font-bold text-lg text-amc-navy">Direct Walk-In Lab &amp; Pharmacy</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Patients seeking routine blood tests or prescription refills without a doctor consultation can walk directly to the Laboratory or Pharmacy counter during OPD hours with their name and mobile number.
              </p>
            </div>

            <div className="bg-amc-navy text-white rounded-xl p-5 sm:p-6 space-y-3">
              <h3 className="font-bold text-lg">Schedule Online From Your Phone</h3>
              <p className="text-sm text-white/85 leading-relaxed">
                Reserve a time slot with an active doctor online, or call Reception at {phone}.
              </p>
              <Link
                href="/appointments"
                className="inline-block w-full sm:w-auto text-center bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-emerald-700 transition"
              >
                Book Appointment Now &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Fees & Community Commitment ---------- */}
      <section id="fees" className={`${fullBleed} bg-white py-12 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
        <div className={`${inner} grid lg:grid-cols-12 gap-8 items-start`}>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Consultation Fees &amp; Transparency</h2>
            <p className="text-sm sm:text-base text-slate-600">
              All standard clinic charges are disclosed upfront and itemized on your printed A4 receipt.
            </p>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="p-3.5 font-semibold text-amc-navy">Clinic Registration</td>
                    <td className="p-3.5 text-right font-bold text-amc-green">Rs {regFee}</td>
                  </tr>
                  <tr className="bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-amc-navy">Doctor Consultation</td>
                    <td className="p-3.5 text-right text-slate-700">Shown per active doctor</td>
                  </tr>
                  <tr>
                    <td className="p-3.5 font-semibold text-amc-navy">Laboratory Tests</td>
                    <td className="p-3.5 text-right text-slate-700">Fixed PKR rate per test</td>
                  </tr>
                  <tr className="bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-amc-navy">Pharmacy Medicines</td>
                    <td className="p-3.5 text-right text-slate-700">DRAP MRP (box or loose tablets)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <Link href="/fees" className="inline-block text-sm font-bold text-amc-green hover:underline">
              View Full Fee &amp; Concession Details &rarr;
            </Link>
          </div>

          <div className="lg:col-span-6 bg-amc-light border border-emerald-200 rounded-xl p-5 sm:p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-amc-navy">
              Community Commitment &amp; Special Concessions
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              True to our vision of supporting affordable community healthcare in Rustam, Absar Medical Clinic offers special fee discounts and concessions on consultations, laboratory tests, and medicines for:
            </p>
            <ul className="grid sm:grid-cols-2 gap-2 text-sm font-semibold text-amc-navy">
              <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5">Widows</li>
              <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5">Senior-Aged Citizens</li>
              <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5">Orphans</li>
              <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5">Students of Madrassas</li>
              <li className="bg-white border border-emerald-200 rounded-lg px-3.5 py-2.5 sm:col-span-2">Poor &amp; Deserving Patients</li>
            </ul>
            <p className="text-xs sm:text-sm text-slate-600">
              Please speak to Reception or your physician during consultation. Concessions are recorded directly on your visit and applied on your printed receipt.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- FAQs & Patient Guidance ---------- */}
      <section className={`${fullBleed} bg-amc-surface py-12 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} max-w-4xl space-y-5`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Patient Guidance &amp; Health Notes</h2>
              <p className="text-sm text-slate-600 mt-1">Helpful preparation notes and common clinic answers.</p>
            </div>
            <Link href="/patient-info" className="text-sm font-bold text-amc-green hover:underline">
              Full Patient Information Center &rarr;
            </Link>
          </div>
          <HealthGuides />
        </div>
      </section>

      {/* ---------- Contact & Staff Access ---------- */}
      <section className={`${fullBleed} bg-white py-10 sm:py-12`}>
        <div className={`${inner} flex flex-col md:flex-row md:items-center justify-between gap-6`}>
          <div className="max-w-2xl space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-amc-navy">Questions or Career Inquiries?</h2>
            <p className="text-sm sm:text-base text-slate-600">
              Visit us at {address}, call {phone}, or send a message using the form below. Qualified healthcare staff may also submit CVs at Reception.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <Link
              href="/contact"
              className="bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold text-sm text-center hover:bg-amc-dark transition"
            >
              Contact &amp; Directions
            </Link>
            <Link
              href="/staff-login"
              className="border border-slate-300 text-amc-navy px-5 py-2.5 rounded-lg font-bold text-sm text-center hover:bg-slate-50 transition"
            >
              Staff Login
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
