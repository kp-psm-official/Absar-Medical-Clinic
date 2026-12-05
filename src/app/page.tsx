import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import Reveal from "@/components/Reveal";
import HomeCarousel from "@/components/HomeCarousel";
import SplashScreen from "@/components/SplashScreen";
import HealthGuides from "@/components/HealthGuides";

export const dynamic = "force-dynamic";

// Public homepage for Absar Medical Clinic (AMC), Rustam, Mardan.
// Every metric comes directly from the clinic database. Doctors and staff
// appear only when active, marked "Show on home page", and given a photo.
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
  const phone = get("clinicPhone", "0312-1234567");
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const address = get("clinicAddress", "Rustam, Mardan, Khyber Pakhtunkhwa");
  const timings = get("clinicTimings", "9:00 AM – 6:00 PM, Monday to Saturday");
  const regFee = get("registrationFee", "200");

  const departments = [
    {
      name: "General Medicine",
      tag: "Primary Care",
      text: "Thorough consultations for fever, seasonal infections, diabetes, hypertension, stomach complaints, and everyday family health.",
      img: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Pediatrics",
      tag: "Child Health",
      text: "Gentle care for newborns, infants, and growing children—covering fevers, chest infections, growth checks, and vaccination guidance.",
      img: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
    },
    {
      name: "Cardiology",
      tag: "Heart & BP Care",
      text: "Focused evaluation for blood pressure, chest discomfort, palpitations, and long-term heart health, supported by ECG and cardiac lab panels.",
      img: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=800&q=80",
    },
    {
      name: "Gynecology",
      tag: "Women's Health",
      text: "Respectful, private care for antenatal checkups, pregnancy guidance, hormonal concerns, and women's routine health.",
      img: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80",
    },
    {
      name: "Diagnostic Laboratory",
      tag: "On-Site Testing",
      text: "Pakistani-standard blood, urine, liver, kidney, thyroid, and hormone panels with clear reference ranges on printed A4 reports.",
      img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80",
    },
    {
      name: "In-House Pharmacy",
      tag: "DRAP-Listed MRP",
      text: "Genuine medicines dispensed right after billing—or directly at the counter—by box or exact tablet count at official DRAP prices.",
      img: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80",
    },
  ];

  const services = [
    {
      title: "Doctor Consultations",
      badge: "OPD & Specialists",
      text: "Unrushed consultations where doctors listen carefully, record vitals, explain your diagnosis in plain words, and keep your digital history for future visits.",
      cta: "Book Consultation",
      href: "/appointments",
    },
    {
      title: "Diagnostic Laboratory (Referral or Walk-In)",
      badge: `${testCount} Tests Available`,
      text: "Complete multi-parameter panels (CBC, LFT, KFT, Lipid, Thyroid) with printed A4 reports. Come via a doctor's order or walk straight to the lab counter.",
      cta: "Schedule a Visit",
      href: "/appointments",
    },
    {
      title: "In-House Pharmacy Counter",
      badge: `${medCount.toLocaleString()} Catalogue Items`,
      text: "Stocked with verified medicines priced strictly against Pakistan's DRAP MRP list. Buy prescribed packs or loose tablets, or stop in for direct counter purchases.",
      cta: "Check Visit Flow",
      href: "#patient-info",
    },
    {
      title: "Urgent First Aid & Stabilization",
      badge: "Same-Day Care",
      text: "Immediate nursing and physician assessment for acute fevers, minor wounds, dehydration, and blood pressure spikes during clinic hours—call ahead so we prepare.",
      cta: `Call ${phone}`,
      href: telHref,
    },
    {
      title: "Chronic Care & Follow-Up Monitoring",
      badge: "Long-Term Health",
      text: "Structured follow-ups for diabetes, hypertension, thyroid conditions, and asthma—with your previous lab results and prescriptions ready in one record.",
      cta: "Book Follow-Up",
      href: "/appointments",
    },
  ];

  const visitSteps = [
    {
      step: "01",
      title: "Reception",
      text: "Share your name and phone number once. Returning patients are found in seconds without re-registering.",
    },
    {
      step: "02",
      title: "Consultation",
      text: "Your doctor checks vitals, listens to your symptoms, and issues a clear digital prescription or test order.",
    },
    {
      step: "03",
      title: "Laboratory",
      text: "If tests are needed, samples are processed on-site and printed with full reference ranges on one A4 sheet.",
    },
    {
      step: "04",
      title: "Itemized Billing",
      text: "Pay at Reception via Cash, JazzCash, EasyPaisa, or Card and receive a QR-verified A4 receipt.",
    },
    {
      step: "05",
      title: "Pharmacy",
      text: "Collect your verified medicines right at the clinic counter—no extra trip across town required.",
    },
  ];

  const eyebrow = "text-xs font-extrabold tracking-widest text-amc-green uppercase";
  const heading = "font-display text-3xl md:text-4xl font-bold text-amc-navy leading-tight tracking-tight";
  const fullBleed = "relative left-1/2 w-screen -translate-x-1/2";
  const inner = "max-w-6xl mx-auto px-4";

  return (
    <div className="-mt-6">
      <SplashScreen />

      {/* ---------- Hero ---------- */}
      <section className={`${fullBleed} bg-gradient-to-b from-amc-surface via-white to-white border-b border-slate-100`}>
        <div className={`${inner} py-12 md:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center`}>
          <div className="lg:col-span-7 space-y-6 amc-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full bg-amc-light border border-emerald-200/80 px-3.5 py-1.5 text-xs font-bold text-amc-dark">
              <span className="w-2 h-2 rounded-full bg-amc-green" aria-hidden="true" />
              <span>Rustam, Mardan &middot; Khyber Pakhtunkhwa</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-amc-navy leading-[1.12] tracking-tight">
              Trusted medical care for Rustam families—all under one roof.
            </h1>

            <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-xl">
              Consult experienced physicians, complete your laboratory tests on-site, and collect genuine DRAP-priced medicines from our pharmacy—with one clear, itemized receipt at the end of your visit.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/appointments"
                className="bg-amc-green text-white px-6 py-3.5 rounded-xl font-bold text-sm sm:text-base hover:bg-amc-dark transition shadow-soft"
              >
                Book an Appointment
              </Link>
              <a
                href={telHref}
                className="inline-flex items-center gap-2 border border-slate-300 bg-white text-amc-navy px-5 py-3.5 rounded-xl font-bold text-sm sm:text-base hover:border-amc-navy hover:bg-slate-50 transition"
              >
                <svg className="w-4 h-4 text-amc-green" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z" clipRule="evenodd" />
                </svg>
                <span>Call {phone}</span>
              </a>
              <Link
                href="#services"
                className="text-sm font-bold text-amc-dark hover:text-amc-navy px-2 py-2 transition"
              >
                Explore Services &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 shadow-card">
                <div className="font-display font-bold text-amc-navy text-xl">{testCount}</div>
                <div className="text-xs text-slate-500 mt-0.5">On-site lab tests</div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 shadow-card">
                <div className="font-display font-bold text-amc-navy text-xl">{medCount.toLocaleString()}</div>
                <div className="text-xs text-slate-500 mt-0.5">Catalogue medicines</div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 shadow-card">
                <div className="font-display font-bold text-amc-navy text-xl">Rs {regFee}</div>
                <div className="text-xs text-slate-500 mt-0.5">Registration fee</div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 shadow-card">
                <div className="font-display font-bold text-amc-navy text-xl">Mon – Sat</div>
                <div className="text-xs text-slate-500 mt-0.5">9 AM – 6 PM OPD</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative amc-fade-up-delay">
            <div className="relative rounded-3xl overflow-hidden shadow-soft border border-slate-200/70 bg-slate-100">
              <Image
                src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80"
                alt="Clean clinical corridor at Absar Medical Clinic"
                width={1200}
                height={900}
                className="w-full h-[340px] sm:h-[420px] lg:h-[460px] object-cover"
                priority
              />
              <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm text-amc-navy text-xs font-bold px-3 py-1.5 rounded-full shadow-sm border border-slate-100">
                Walk-Ins &amp; Online Booking
              </div>
            </div>
            <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-5 sm:right-5 bg-white rounded-2xl shadow-soft px-5 py-4 border border-slate-200/80">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold text-amc-navy">One Visit &middot; One A4 Receipt</div>
                  <div className="text-xs text-slate-500 mt-0.5">Reception &rarr; Doctor &rarr; Laboratory &rarr; Billing &rarr; Pharmacy</div>
                </div>
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-amc-dark bg-amc-light px-2.5 py-1 rounded-full">
                  QR Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- About ---------- */}
      <section id="about" className={`${fullBleed} bg-white py-16 md:py-20 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-5 relative">
                <div className="rounded-3xl overflow-hidden shadow-soft border border-slate-200/70">
                  <Image
                    src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80"
                    alt="Doctor reviewing medical notes during patient consultation"
                    width={900}
                    height={650}
                    className="w-full h-[320px] sm:h-[380px] object-cover"
                  />
                </div>
                <div className="hidden sm:block absolute -bottom-6 -right-4 w-52 rounded-2xl overflow-hidden shadow-xl border-4 border-white">
                  <Image
                    src="https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80"
                    alt="On-site diagnostic laboratory testing"
                    width={600}
                    height={400}
                    className="w-full h-32 object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <p className={eyebrow}>About Absar Medical Clinic</p>
                <h2 className={heading}>
                  Complete clinic care without crossing town between appointments.
                </h2>
                <p className="text-slate-600 leading-relaxed">
                  When someone in your family is unwell, you shouldn&apos;t have to travel from a doctor&apos;s room to a separate laboratory and then search across town for genuine medicines. At Absar Medical Clinic in Rustam, your consultation, blood tests, and pharmacy sit under one roof and share one organized record.
                </p>
                <p className="text-slate-600 leading-relaxed">
                  Our physicians explain every diagnosis and prescription in plain, respectful language. Your visit history stays on file at the clinic, so follow-up visits never start from zero.
                </p>

                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-xl bg-amc-surface border border-slate-200/70 p-4">
                    <h3 className="font-bold text-amc-navy text-sm">Listening-First Physicians</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      General medicine, child care, cardiology, and women&apos;s health specialists who take time with every patient.
                    </p>
                  </div>
                  <div className="rounded-xl bg-amc-surface border border-slate-200/70 p-4">
                    <h3 className="font-bold text-amc-navy text-sm">Connected Clinic Team</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Reception, doctors, lab staff, and pharmacists coordinate digitally so nothing is lost between rooms.
                    </p>
                  </div>
                  <div className="rounded-xl bg-amc-surface border border-slate-200/70 p-4">
                    <h3 className="font-bold text-amc-navy text-sm">Same-Day Lab Panels</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Full Pakistani-standard test panels with clear normal ranges printed together on one A4 report.
                    </p>
                  </div>
                  <div className="rounded-xl bg-amc-surface border border-slate-200/70 p-4">
                    <h3 className="font-bold text-amc-navy text-sm">Clear A4 Receipts</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Every consultation fee, test charge, and medicine pack itemized on a single QR-verified receipt.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Clinic Hours & Contact Strip ---------- */}
      <section className={`${fullBleed} bg-amc-navy text-white py-12 md:py-14`}>
        <div className={`${inner} grid md:grid-cols-3 gap-8 items-start`}>
          <Reveal>
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">Visit or Call Ahead</p>
            <h2 className="font-display text-2xl font-bold mt-1.5">Ready when your family needs care</h2>
            <p className="text-white/80 text-sm mt-2.5 leading-relaxed">
              Reserve a time slot online to shorten your wait, or walk in during OPD hours. For urgent symptoms, please call Reception before arriving so our team is prepared.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-5">
              <Link
                href="/appointments"
                className="bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-emerald-500 transition"
              >
                Book Online &rarr;
              </Link>
              <a
                href={telHref}
                className="border border-white/25 text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-white/10 transition"
              >
                {phone}
              </a>
            </div>
          </Reveal>

          <Reveal>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-3">OPD Working Hours</h3>
            <ul className="space-y-2.5 text-sm text-white/90">
              <li className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <span>Monday – Saturday</span>
                <span className="font-bold text-white">9:00 AM – 6:00 PM</span>
              </li>
              <li className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                <span>Sunday</span>
                <span className="font-semibold text-white/70">Closed</span>
              </li>
              <li className="flex justify-between gap-4">
                <span>Urgent Inquiries</span>
                <span className="font-bold text-emerald-300">Call {phone}</span>
              </li>
            </ul>
            <p className="text-xs text-white/65 mt-3">Current clinic setting: {timings}</p>
          </Reveal>

          <Reveal>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-3">Location &amp; Direct Counters</h3>
            <div className="space-y-2.5 text-sm text-white/90 leading-relaxed">
              <p><span className="text-white/60">Clinic Address:</span> {address}</p>
              <p><span className="text-white/60">Reception Desk:</span> {phone}</p>
              <p className="text-xs text-white/75 bg-white/10 rounded-xl p-3 border border-white/10">
                Walk-in Laboratory &amp; Pharmacy counters are open throughout OPD hours—no prior doctor appointment is needed for routine tests or medicine refills.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Our Team / Doctors ----------
          Shown only when Admin adds doctors/staff with a photo and ticks "Show on home page". */}
      {(doctors.length > 0 || staff.length > 0) && (
        <section id="doctors" className={`${fullBleed} bg-white py-16 md:py-20 scroll-mt-24`}>
          <div className={`${inner}`}>
            {doctors.length > 0 && (
              <>
                <Reveal>
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                    <div className="space-y-2">
                      <p className={eyebrow}>Our Medical Team</p>
                      <h2 className={heading}>Physicians at Absar Medical Clinic</h2>
                      <p className="text-slate-600 max-w-2xl">
                        See our active specialists, their qualifications, and exact consultation fees before you book.
                      </p>
                    </div>
                    <Link
                      href="/appointments"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-amc-dark hover:text-amc-green shrink-0"
                    >
                      <span>Book with any doctor</span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </div>
                </Reveal>

                <HomeCarousel label="doctors">
                  {doctors.map((d) => (
                    <div
                      key={d.id}
                      className="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-soft hover:-translate-y-1 transition duration-300 overflow-hidden h-full flex flex-col"
                    >
                      <div className="relative h-60 bg-amc-light overflow-hidden">
                        <Image
                          src={d.photoUrl}
                          alt={d.name}
                          width={400}
                          height={300}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-amc-dark text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                          {d.department}
                        </span>
                      </div>
                      <div className="p-5 flex flex-col flex-1 space-y-2">
                        <div>
                          <h3 className="font-display font-bold text-xl text-amc-navy">{d.name}</h3>
                          {d.qualification && (
                            <p className="text-xs font-semibold text-slate-500 mt-0.5">{d.qualification}</p>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed flex-1">
                          {d.about || "Specialist physician at Absar Medical Clinic."}
                        </p>
                        <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-amc-navy">
                            Fee: <span className="text-amc-dark">{pkr(d.fee)}</span>
                          </span>
                          <Link
                            href={`/appointments?doctorId=${d.id}`}
                            className="text-xs font-bold bg-amc-light text-amc-dark px-3 py-1.5 rounded-lg hover:bg-amc-green hover:text-white transition"
                          >
                            Book Slot &rarr;
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </HomeCarousel>
              </>
            )}

            {staff.length > 0 && (
              <div className="mt-12 pt-10 border-t border-slate-100">
                <h3 className="font-display text-2xl font-bold text-amc-navy text-center mb-6">
                  Clinical &amp; Support Staff
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {staff.slice(0, 6).map((s) => (
                    <div
                      key={s.id}
                      className="bg-amc-surface rounded-2xl border border-slate-200/70 p-4 flex items-center gap-4 shadow-card"
                    >
                      <Image
                        src={s.photoUrl}
                        alt={s.name}
                        width={64}
                        height={64}
                        className="rounded-full w-16 h-16 object-cover shrink-0 ring-2 ring-white shadow-sm"
                      />
                      <div>
                        <h4 className="font-bold text-amc-navy">{s.name}</h4>
                        <p className="text-xs text-amc-dark font-bold uppercase tracking-wider mt-0.5">
                          {s.role}{s.department ? ` · ${s.department}` : ""}
                        </p>
                        {s.about && <p className="text-xs text-slate-600 mt-1 line-clamp-2">{s.about}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ---------- Departments ---------- */}
      <section id="departments" className={`${fullBleed} bg-amc-surface py-16 md:py-20 scroll-mt-24 border-y border-slate-100`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-8">
              <p className={eyebrow}>Clinical Departments</p>
              <h2 className={heading}>Six integrated departments under one roof</h2>
              <p className="text-slate-600">
                From everyday family checkups to specialist consultations, diagnostic blood work, and pharmacy dispensing.
              </p>
            </div>
          </Reveal>

          <HomeCarousel label="departments">
            {departments.map((dep) => (
              <div
                key={dep.name}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-soft hover:-translate-y-1 transition duration-300 overflow-hidden h-full flex flex-col"
              >
                <div className="relative h-48 overflow-hidden">
                  <Image
                    src={dep.img}
                    alt={dep.name}
                    width={800}
                    height={500}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-amc-dark text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                    {dep.tag}
                  </span>
                </div>
                <div className="p-5 space-y-2 flex-1 flex flex-col">
                  <h3 className="font-display font-bold text-xl text-amc-navy">{dep.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed flex-1">{dep.text}</p>
                </div>
              </div>
            ))}
          </HomeCarousel>
        </div>
      </section>

      {/* ---------- Services ---------- */}
      <section id="services" className={`${fullBleed} bg-white py-16 md:py-20 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="max-w-2xl space-y-2.5 mb-10">
              <p className={eyebrow}>Patient Services</p>
              <h2 className={heading}>Practical care built around your visit</h2>
              <p className="text-slate-600">
                Whether you are booking a doctor consultation or stepping in for a blood test, every service is priced clearly before you pay.
              </p>
            </div>
          </Reveal>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((s) => (
              <div
                key={s.title}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card hover:shadow-soft transition flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amc-dark bg-amc-light px-2.5 py-1 rounded-full">
                    {s.badge}
                  </span>
                  <h3 className="font-display font-bold text-xl text-amc-navy mt-3">{s.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{s.text}</p>
                </div>
                <div className="pt-4 mt-5 border-t border-slate-100">
                  {s.href.startsWith("tel:") ? (
                    <a href={s.href} className="text-sm font-bold text-amc-dark hover:text-amc-green transition">
                      {s.cta} &rarr;
                    </a>
                  ) : (
                    <Link href={s.href} className="text-sm font-bold text-amc-dark hover:text-amc-green transition">
                      {s.cta} &rarr;
                    </Link>
                  )}
                </div>
              </div>
            ))}

            <div className="rounded-2xl bg-amc-navy text-white p-6 shadow-soft flex flex-col justify-between">
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-2.5 py-1 rounded-full">
                  Skip the Wait
                </span>
                <h3 className="font-display font-bold text-xl text-white mt-3">
                  Reserve Your Time Slot Online
                </h3>
                <p className="text-sm text-white/80 mt-2 leading-relaxed">
                  Choose your doctor, date, and preferred time directly from your phone—no mobile app or account registration required.
                </p>
              </div>
              <div className="pt-4 mt-5 border-t border-white/15">
                <Link
                  href="/appointments"
                  className="inline-flex items-center justify-center w-full bg-amc-green text-white px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-emerald-500 transition"
                >
                  Book Appointment Now &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- How a Visit Works + Walk-in & Mobile Booking ---------- */}
      <section id="patient-info" className={`${fullBleed} bg-amc-light/70 py-16 md:py-20 scroll-mt-24 border-y border-emerald-100`}>
        <div className={`${inner} space-y-10`}>
          <Reveal>
            <div className="max-w-2xl space-y-2.5">
              <p className={eyebrow}>Patient Visit Guide</p>
              <h2 className={heading}>How a visit works from arrival to pharmacy</h2>
              <p className="text-slate-600">
                Five simple steps keep your consultation, lab tests, billing, and medicines connected in one smooth visit.
              </p>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {visitSteps.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col"
              >
                <span className="font-display text-2xl font-bold text-amc-green">{item.step}</span>
                <h3 className="font-bold text-amc-navy text-base mt-2">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Reveal>
              <div className="bg-white rounded-2xl p-6 md:p-7 border border-emerald-100 shadow-card h-full flex flex-col justify-between">
                <div>
                  <p className={eyebrow}>Direct Walk-In Counters</p>
                  <h3 className="font-display text-2xl font-bold text-amc-navy mt-1.5">
                    Need only a lab test or medicine refill?
                  </h3>
                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                    You can visit our Laboratory or Pharmacy counter directly without seeing a doctor first. Share your name and phone number at the counter—both direct visits are recorded on your clinic profile with their own printed report or receipt.
                  </p>
                </div>
                <p className="text-xs font-semibold text-amc-dark mt-4 pt-3 border-t border-slate-100">
                  Available Mon – Sat, 9:00 AM – 6:00 PM at {address}
                </p>
              </div>
            </Reveal>

            <Reveal>
              <div className="bg-white rounded-2xl p-6 md:p-7 border border-emerald-100 shadow-card h-full flex flex-col justify-between">
                <div>
                  <p className={eyebrow}>Book From Your Phone</p>
                  <h3 className="font-display text-2xl font-bold text-amc-navy mt-1.5">
                    Reserve a slot in under a minute
                  </h3>
                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                    Select your specialist, pick an open date and time, and arrive right before your slot. No app to download, or call our Reception desk directly at {phone}.
                  </p>
                </div>
                <div className="mt-5">
                  <Link
                    href="/appointments"
                    className="inline-flex items-center bg-amc-green text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-amc-dark transition"
                  >
                    Open Appointment Booking &rarr;
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------- Transparent Pricing & Why AMC ---------- */}
      <section id="why-amc" className={`${fullBleed} bg-white py-16 md:py-20 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              <div className="lg:col-span-7 bg-amc-surface rounded-3xl p-6 md:p-8 border border-slate-200/80">
                <p className={eyebrow}>Transparent Pricing</p>
                <h2 className={`${heading} mt-1.5`}>Clear fees before you pay</h2>
                <p className="text-slate-600 text-sm mt-2">
                  No hidden charges or surprise add-ons. Every rupee appears on your itemized A4 clinic receipt.
                </p>

                <ul className="mt-6 divide-y divide-slate-200/80 text-sm">
                  <li className="py-3 flex items-center justify-between gap-4">
                    <span className="font-medium text-slate-700">Clinic Registration</span>
                    <span className="font-bold text-amc-navy">Rs {regFee}</span>
                  </li>
                  <li className="py-3 flex items-center justify-between gap-4">
                    <span className="font-medium text-slate-700">Doctor Consultation</span>
                    <span className="font-bold text-amc-navy">Set per doctor, shown upfront</span>
                  </li>
                  <li className="py-3 flex items-center justify-between gap-4">
                    <span className="font-medium text-slate-700">Laboratory Tests</span>
                    <span className="font-bold text-amc-navy">Fixed PKR rate per test</span>
                  </li>
                  <li className="py-3 flex items-center justify-between gap-4">
                    <span className="font-medium text-slate-700">Pharmacy Medicines</span>
                    <span className="font-bold text-amc-navy">Official DRAP MRP prices</span>
                  </li>
                </ul>

                <div className="mt-5 rounded-xl bg-white p-4 border border-emerald-200/70 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <span className="font-bold text-amc-dark">Compassionate concessions:</span> If costs are difficult, please let your doctor know during your consultation. Doctor-advised discounts are applied directly on your Reception bill.
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5 pt-2">
                <p className={eyebrow}>Why Rustam Families Choose AMC</p>
                <h3 className="font-display text-2xl md:text-3xl font-bold text-amc-navy leading-snug">
                  Built for convenience, dignity, and clinical accuracy.
                </h3>
                <ul className="space-y-4 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amc-light text-amc-dark font-bold flex items-center justify-center shrink-0 mt-0.5">&#10003;</span>
                    <span>
                      <strong className="text-amc-navy block">Everything in one building</strong>
                      Doctor consultation, lab sampling, and pharmacy dispensing in a single visit.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amc-light text-amc-dark font-bold flex items-center justify-center shrink-0 mt-0.5">&#10003;</span>
                    <span>
                      <strong className="text-amc-navy block">Continuity across visits</strong>
                      Your past diagnoses, vitals, and lab results stay on file for faster, safer follow-ups.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amc-light text-amc-dark font-bold flex items-center justify-center shrink-0 mt-0.5">&#10003;</span>
                    <span>
                      <strong className="text-amc-navy block">Flexible box or loose-tablet dispensing</strong>
                      Buy full packs or only the exact tablet count prescribed so you never overpay.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amc-light text-amc-dark font-bold flex items-center justify-center shrink-0 mt-0.5">&#10003;</span>
                    <span>
                      <strong className="text-amc-navy block">Multiple payment options</strong>
                      Pay conveniently by Cash, JazzCash, EasyPaisa, or Card at Reception.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Patient Health Guides ---------- */}
      <section id="news" className={`${fullBleed} bg-amc-surface py-16 md:py-20 border-t border-slate-100`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-8">
              <p className={eyebrow}>Patient Health Guides</p>
              <h2 className={heading}>Practical notes from our medical team</h2>
              <p className="text-slate-600">
                Clear, everyday advice for families in Rustam—tap any guide below to read the full checklist.
              </p>
            </div>
          </Reveal>
          <HealthGuides />
        </div>
      </section>

      {/* ---------- Careers & Staff Access ---------- */}
      <section id="careers" className={`${fullBleed} bg-white py-14 border-t border-slate-100 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="rounded-3xl bg-amc-surface border border-slate-200/80 p-8 md:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className={eyebrow}>Careers at AMC</p>
                <h2 className="font-display text-2xl md:text-3xl font-bold text-amc-navy">
                  Serve the Rustam &amp; Mardan community with us
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  We welcome applications from qualified doctors, nurses, laboratory technologists, and pharmacists committed to patient-centered care. Send a short message below or visit Reception with your CV.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link
                  href="#contact"
                  className="bg-amc-green text-white px-5 py-3 rounded-xl font-bold text-sm hover:bg-amc-dark transition"
                >
                  Message Clinic Desk &rarr;
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="text-slate-600">
              <span className="font-bold text-amc-navy">Clinic Team Portal:</span> Authorised AMC staff can sign in to access Reception, Doctor, Laboratory, Billing, Pharmacy, and Admin tools.
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/staff-login"
                className="bg-amc-navy text-white px-4 py-2 rounded-lg font-bold text-xs sm:text-sm hover:bg-amc-dark transition"
              >
                Staff Login
              </Link>
              <Link
                href="/dashboard"
                className="border border-slate-300 bg-white text-amc-navy px-4 py-2 rounded-lg font-bold text-xs sm:text-sm hover:bg-slate-50 transition"
              >
                Staff Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
