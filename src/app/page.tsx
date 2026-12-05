import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import Reveal from "@/components/Reveal";
import HomeCarousel from "@/components/HomeCarousel";

export const dynamic = "force-dynamic";

// Professional hospital home page for ABSAR MEDICAL CLINIC (AMC).
// Original AMC wording, AMC logo and colours only. Doctors, staff,
// services, hours and contact details come from the clinic's own data,
// so Admin can change them in the Admin portal.
export default async function HomePage() {
  // Home page shows NO doctors or staff by default. Only doctors and
  // staff that Admin has added (or ticked "Show on home page") WITH a
  // photo appear here, automatically.
  const doctors = await prisma.doctor.findMany({ where: { active: true, showOnHome: true, photoUrl: { not: "" } }, orderBy: { name: "asc" } });
  const staff = await prisma.staff.findMany({ where: { active: true, showOnHome: true, photoUrl: { not: "" } }, orderBy: { role: "asc" } });
  const medCount = await prisma.medicine.count();
  const testCount = await prisma.labTest.count();
  const settings = await prisma.clinicSetting.findMany();
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0312-1234567");
  const address = get("clinicAddress", "Mardan, Khyber Pakhtunkhwa, Pakistan");
  const timings = get("clinicTimings", "9:00 AM - 6:00 PM, Monday to Saturday");

  const services = [
    { title: "General Checkup", text: "Fever, cough, stomach, diabetes and blood pressure checkups by experienced doctors.", img: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80" },
    { title: "Child Care", text: "Newborn and child care, vaccination advice and growth checkups.", img: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80" },
    { title: "Heart Care", text: "Blood pressure, ECG and heart disease checkups.", img: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=800&q=80" },
    { title: "Women's Health", text: "Pregnancy care and women's health checkups.", img: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80" },
    { title: "Laboratory", text: `Blood, urine and hormone tests — ${testCount} tests available, with printed reports.`, img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80" },
    { title: "Pharmacy", text: `Medicines at Pakistan prices — ${medCount} medicines in the pharmacy catalogue, with formula and price.`, img: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80" },
  ];

  const departments = [
    { name: "General Medicine", label: "Department", text: "Fever, diabetes, stomach and general health problems, checked and treated by our senior physicians.", img: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80" },
    { name: "Pediatrics", label: "Department", text: "Care for newborns and children, from vaccination advice to fever and growth checkups.", img: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80" },
    { name: "Cardiology", label: "Department", text: "Blood pressure, chest pain and heart checkups, including ECG.", img: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=800&q=80" },
    { name: "Gynecology", label: "Department", text: "Pregnancy care, delivery advice and women's health.", img: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80" },
    { name: "Laboratory", label: "Department", text: "Blood, urine and hormone tests with printed reports, with or without a doctor's referral.", img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80" },
    { name: "Pharmacy", label: "Department", text: "Medicines at Pakistan prices, dispensed after billing or bought directly at the counter.", img: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80" },
  ];

  const news = [
    { title: "Fever in children: when should you visit a doctor?", date: "5 December 2026", author: "AMC Team", img: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80", text: "A short guide for parents on fever, warning signs, and when a checkup is needed." },
    { title: "Diabetes care at home: simple steps that help", date: "2 December 2026", author: "AMC Team", img: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80", text: "Food, medicine timing and regular sugar checks — the basics our doctors advise." },
    { title: "How to prepare for a blood test", date: "28 November 2026", author: "AMC Team", img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80", text: "Fasting, water, and what to bring — so your test result is correct the first time." },
  ];

  const eyebrow = "text-xs font-extrabold tracking-widest text-amc-green uppercase";
  const heading = "text-3xl md:text-4xl font-extrabold text-amc-navy leading-tight";
  const fullBleed = "relative left-1/2 w-screen -translate-x-1/2";
  const inner = "max-w-6xl mx-auto px-3";

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className={`${fullBleed} bg-[#EAF6F1] overflow-hidden`}>
        <div className="absolute inset-0 opacity-20 pointer-events-none" aria-hidden="true">
          <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            <path d="M0 30 Q 25 10 50 30 T 100 30" fill="none" stroke="#18B66A" strokeWidth="0.3" />
            <path d="M0 60 Q 25 40 50 60 T 100 60" fill="none" stroke="#123B57" strokeWidth="0.3" />
            <path d="M0 85 Q 25 65 50 85 T 100 85" fill="none" stroke="#18B66A" strokeWidth="0.3" />
          </svg>
        </div>
        <div className={`${inner} relative grid md:grid-cols-2 gap-8 items-center py-12 md:py-16`}>
          <div className="space-y-5 amc-fade-up">
            <span className="inline-block bg-white text-amc-dark font-bold text-xs px-3 py-1.5 rounded-full shadow-sm">YOUR HEALTH, OUR PRIORITY</span>
            <div className="amc-logo-3d inline-block bg-white rounded-2xl p-3 shadow-lg">
              <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC logo" width={220} height={66} priority />
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold text-amc-navy leading-tight tracking-tight">
              ABSAR MEDICAL CLINIC
            </h1>
            <p className="text-xl md:text-2xl font-bold text-amc-dark">
              Welcome to ABSAR MEDICAL CLINIC - Rustam Mardan. Committed to providing quality healthcare to all our patients 24/7
            </p>
            <p className="text-slate-600 text-base md:text-lg">
              ABSAR MEDICAL CLINIC (AMC) — reception, doctor, laboratory, pharmacy and billing in one visit, with one clear A4 receipt.
            </p>
            <p className="text-sm text-slate-600">Open: {timings} &middot; Phone: {phone}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/appointments" className="bg-amc-green text-white px-6 py-3 rounded-lg font-bold hover:bg-amc-dark transition">Book Appointment Online</Link>
              <Link href="/#services" className="border-2 border-amc-navy text-amc-navy px-6 py-3 rounded-lg font-bold hover:bg-amc-navy hover:text-white transition">Our Services</Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <div><div className="font-extrabold text-amc-navy text-lg">{doctors.length || 4}+</div><div className="text-slate-500">Doctors</div></div>
              <div><div className="font-extrabold text-amc-navy text-lg">{testCount}</div><div className="text-slate-500">Lab tests</div></div>
              <div><div className="font-extrabold text-amc-navy text-lg">{medCount}</div><div className="text-slate-500">Medicines</div></div>
              <div><div className="font-extrabold text-amc-navy text-lg">1</div><div className="text-slate-500">Visit, one receipt</div></div>
            </div>
          </div>
          <div className="relative amc-fade-up-delay">
            <Image src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80" alt="Hospital care at ABSAR MEDICAL CLINIC" width={1200} height={800} className="rounded-3xl w-full h-[320px] md:h-[420px] object-cover shadow-xl" priority />
            <span className="amc-float-slow absolute -top-3 -left-3 bg-white rounded-2xl shadow-lg px-3 py-2 text-2xl" aria-hidden="true">✚</span>
            <span className="amc-float-slow-2 absolute top-1/3 -right-2 bg-white rounded-2xl shadow-lg px-3 py-2 text-2xl" aria-hidden="true">♥</span>
            <span className="amc-float-slow-3 absolute -bottom-3 left-8 bg-white rounded-2xl shadow-lg px-4 py-2 text-sm font-bold text-amc-navy">24-hour emergency care</span>
          </div>
        </div>
      </section>

      {/* ---------- About ---------- */}
      <section id="about" className={`${fullBleed} bg-white py-14 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <div className="relative">
                <Image src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80" alt="Doctor caring for a patient at AMC" width={900} height={650} className="rounded-3xl w-full h-[320px] md:h-[400px] object-cover shadow-lg hover:-translate-y-1 transition" />
                <Image src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80" alt="AMC doctor with a patient" width={600} height={400} className="absolute -bottom-6 -right-2 md:-right-6 w-40 md:w-56 h-28 md:h-36 object-cover rounded-2xl shadow-xl border-4 border-white hover:-translate-y-1 transition" />
                <span className="absolute -top-4 -left-2 md:-left-4 w-24 h-24 rounded-full bg-amc-green text-white flex flex-col items-center justify-center text-center shadow-lg">
                  <span className="text-xs font-bold leading-tight">Your Health,<br />Our Priority</span>
                </span>
              </div>
              <div className="space-y-4">
                <p className={eyebrow}>About Us</p>
                <h2 className={heading}>A small clinic in Mardan, with complete care under one roof.</h2>
                <p className="text-slate-600">At AMC, you are registered at Reception, checked by a doctor, tested in our laboratory if needed, billed clearly at Reception, and given your medicines at the Pharmacy — all in one visit.</p>
                <p className="text-slate-600">Our doctors explain your illness and your medicine in simple words, and our staff keep your record so your next visit is quicker.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#EAF6F1] rounded-xl p-3 hover:shadow-md transition"><div className="text-xl">✚</div><h3 className="font-bold text-amc-navy">Emergency Help</h3><p className="text-sm text-slate-600">Emergency care is available. Call the clinic first if you can.</p></div>
                  <div className="bg-[#EAF6F1] rounded-xl p-3 hover:shadow-md transition"><div className="text-xl">♥</div><h3 className="font-bold text-amc-navy">Qualified Doctors</h3><p className="text-sm text-slate-600">Experienced doctors in general medicine, child care, heart care and women&apos;s health.</p></div>
                  <div className="bg-[#EAF6F1] rounded-xl p-3 hover:shadow-md transition"><div className="text-xl">◉</div><h3 className="font-bold text-amc-navy">Best Healthcare Professionals</h3><p className="text-sm text-slate-600">Reception, laboratory and pharmacy staff who work together for every patient.</p></div>
                  <div className="bg-[#EAF6F1] rounded-xl p-3 hover:shadow-md transition"><div className="text-xl">✎</div><h3 className="font-bold text-amc-navy">Medical Treatment</h3><p className="text-sm text-slate-600">Checkups, prescriptions, lab tests and medicines — with a printed receipt for everything.</p></div>
                </div>
                <Link href="/appointments" className="inline-block bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">Read More &rarr;</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Working hours band ---------- */}
      <section className={`${fullBleed} bg-amc-navy text-white py-12`}>
        <div className={`${inner} grid md:grid-cols-3 gap-8`}>
          <Reveal>
            <h2 className="text-2xl font-extrabold mb-2">Working Hours</h2>
            <p className="text-white/80 text-sm mb-4">Make an appointment</p>
            <p className="text-white/90">Emergency care is available. For booking, please reach us at {phone}.</p>
            <Link href="/appointments" className="inline-block mt-4 bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-emerald-500 transition">Appointment &rarr;</Link>
          </Reveal>
          <Reveal>
            <h3 className="font-extrabold mb-3">OPD Working Hours</h3>
            <ul className="space-y-2 text-sm text-white/90">
              <li className="flex justify-between border-b border-white/10 pb-2"><span>Mon – Sat</span><span>9:00 AM – 6:00 PM</span></li>
              <li className="flex justify-between border-b border-white/10 pb-2"><span>Sunday</span><span>Closed</span></li>
              <li className="flex justify-between"><span>Emergency</span><span>Available</span></li>
            </ul>
            <p className="text-xs text-white/70 mt-3">Hours as set by Admin: {timings}</p>
          </Reveal>
          <Reveal>
            <h3 className="font-extrabold mb-3">Reach Us</h3>
            <ul className="space-y-2 text-sm text-white/90">
              <li>Appointment: {phone}</li>
              <li>Medical information: {phone}</li>
              <li>Address: {address}</li>
            </ul>
            <Link href="/#about" className="inline-block mt-4 text-emerald-300 font-bold hover:underline">Contact Us &rarr;</Link>
          </Reveal>
        </div>
      </section>

      {/* ---------- Our Team / Doctors ----------
          Hidden entirely until Admin adds doctors/staff with a photo
          and ticks "Show on home page". */}
      {(doctors.length > 0 || staff.length > 0) && (
      <section id="doctors" className={`${fullBleed} bg-white py-14 scroll-mt-24`}>
        <div className={`${inner}`}>
          {doctors.length > 0 && (
            <>
            <Reveal>
            <div className="text-center space-y-2 mb-6">
              <p className={eyebrow}>Our Team</p>
              <h2 className={heading}>Our Doctors</h2>
              <p className="text-slate-600 max-w-2xl mx-auto">Experienced doctors who listen, explain clearly, and treat you with care.</p>
              <Link href="/appointments" className="inline-block text-amc-dark font-bold hover:underline">All Doctors &rarr;</Link>
            </div>
            </Reveal>
            <HomeCarousel label="doctors">
              {doctors.map((d) => (
                <div key={d.id} className="bg-white rounded-2xl border border-slate-100 shadow hover:shadow-lg hover:-translate-y-1 transition overflow-hidden h-full">
                  {d.photoUrl ? (
                    <Image src={d.photoUrl} alt={d.name} width={400} height={300} className="w-full h-56 object-cover hover:scale-[1.03] transition" />
                  ) : (
                    <div className="w-full h-56 bg-amc-light flex items-center justify-center text-5xl font-extrabold text-amc-dark">{d.name.replace("Dr. ", "").slice(0, 1)}</div>
                  )}
                  <div className="p-4 space-y-1">
                    <h3 className="font-extrabold text-lg text-amc-navy">{d.name}</h3>
                    <p className="text-sm font-bold text-amc-dark">{d.department}</p>
                    <p className="text-xs text-slate-500">{d.qualification}</p>
                    <p className="text-sm text-slate-600">{d.about || "Doctor at ABSAR MEDICAL CLINIC."}</p>
                    <p className="text-sm font-bold">Consultation fee: {pkr(d.fee)}</p>
                    <Link href="/appointments" className="inline-block text-amc-dark font-bold text-sm hover:underline">View More &rarr;</Link>
                  </div>
                </div>
              ))}
            </HomeCarousel>
            </>
          )}
          {staff.length > 0 && (
            <div className="mt-8">
              <h3 className="text-xl font-extrabold text-amc-navy text-center mb-4">Our Staff</h3>
              <div className="grid md:grid-cols-3 gap-3">
                {staff.slice(0, 6).map((s) => (
                  <div key={s.id} className="bg-[#F4F8F6] rounded-xl p-4 flex items-center gap-3 hover:shadow-md transition">
                    {s.photoUrl ? (
                      <Image src={s.photoUrl} alt={s.name} width={64} height={64} className="rounded-full w-16 h-16 object-cover" />
                    ) : (
                      <div className="rounded-full w-16 h-16 bg-amc-light flex items-center justify-center text-2xl font-extrabold text-amc-dark">{s.name.slice(0, 1)}</div>
                    )}
                    <div>
                      <h4 className="font-bold text-amc-navy">{s.name}</h4>
                      <p className="text-sm text-amc-dark font-semibold">{s.role}{s.department ? ` · ${s.department}` : ""}</p>
                      {s.about && <p className="text-xs text-slate-600">{s.about}</p>}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-2 text-center">Staff photos and about text can be changed by Admin in the Admin portal.</p>
            </div>
          )}
        </div>
      </section>
      )}

      {/* ---------- Gallery / Departments ---------- */}
      <section id="departments" className={`${fullBleed} bg-[#F4F8F6] py-14`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="text-center space-y-2 mb-6">
              <p className={eyebrow}>Gallery</p>
              <h2 className={heading}>A closer look at our care</h2>
              <p className="text-slate-600">Explore the departments and teams that make our care possible.</p>
            </div>
          </Reveal>
          <HomeCarousel label="departments">
            {departments.map((dep) => (
              <div key={dep.name} className="bg-white rounded-2xl border border-slate-100 shadow hover:shadow-lg hover:-translate-y-1 transition overflow-hidden h-full">
                <Image src={dep.img} alt={dep.name} width={800} height={500} className="w-full h-48 object-cover hover:scale-[1.03] transition" />
                <div className="p-4 space-y-1">
                  <p className="text-xs font-extrabold tracking-widest text-amc-green uppercase">{dep.label}</p>
                  <h3 className="font-extrabold text-lg text-amc-navy">{dep.name}</h3>
                  <p className="text-sm text-slate-600">{dep.text}</p>
                </div>
              </div>
            ))}
          </HomeCarousel>
        </div>
      </section>

      {/* ---------- Services ---------- */}
      <section id="services" className={`${fullBleed} bg-white py-14 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="text-center space-y-2 mb-6">
              <p className={eyebrow}>Our Services</p>
              <h2 className={heading}>Comprehensive services at AMC</h2>
              <p className="text-slate-600 max-w-2xl mx-auto">Checkups, tests and medicines, with modern care and clear prices.</p>
              <Link href="/appointments" className="inline-block text-amc-dark font-bold hover:underline">All Services &rarr;</Link>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-4">
            {services.map((s) => (
              <div key={s.title} className="bg-white rounded-2xl border border-slate-100 shadow hover:shadow-lg hover:-translate-y-1 transition overflow-hidden">
                <Image src={s.img} alt={s.title} width={800} height={500} className="w-full h-44 object-cover hover:scale-[1.03] transition" />
                <div className="p-4 space-y-1">
                  <h3 className="font-extrabold text-lg text-amc-navy">{s.title}</h3>
                  <p className="text-sm text-slate-600">{s.text}</p>
                  <Link href="/appointments" className="inline-block text-amc-dark font-bold text-sm hover:underline">View More &rarr;</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Patient information + mobile app ---------- */}
      <section id="patient-info" className={`${fullBleed} bg-[#EAF6F1] py-14 scroll-mt-24`}>
        <div className={`${inner} space-y-10`}>
          <Reveal>
            <div className="bg-white rounded-2xl p-5 shadow">
              <p className={eyebrow}>Patient Information</p>
              <h2 className={`${heading} mt-1 mb-2`}>How a visit works</h2>
              <p className="text-sm text-slate-600">1. Reception registers you &nbsp;→&nbsp; 2. Doctor checks you and prescribes medicine / tests &nbsp;→&nbsp; 3. Laboratory does your tests &nbsp;→&nbsp; 4. Reception makes your bill and prints an A4 receipt &nbsp;→&nbsp; 5. Pharmacy gives you your medicines. You can also come straight to the Laboratory or Pharmacy without a doctor — just give your name and phone at the counter.</p>
            </div>
          </Reveal>
          <Reveal>
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <div className="flex justify-center gap-4">
                <div className="w-40 h-72 bg-amc-navy rounded-[2rem] p-2 shadow-xl rotate-[-4deg]">
                  <div className="bg-white rounded-[1.6rem] h-full p-3 flex flex-col gap-2">
                    <span className="text-xs font-extrabold text-amc-navy">AMC App</span>
                    <span className="text-sm font-bold text-amc-dark">Book an appointment</span>
                    <span className="text-xs text-slate-500">Choose your doctor, date and time — in a few taps.</span>
                    <span className="mt-auto bg-amc-green text-white text-center text-xs font-bold rounded-lg py-2">Book Now</span>
                  </div>
                </div>
                <div className="w-40 h-72 bg-white border border-slate-200 rounded-[2rem] p-2 shadow-xl rotate-[4deg] mt-6">
                  <div className="bg-[#EAF6F1] rounded-[1.6rem] h-full p-3 flex flex-col gap-2">
                    <span className="text-xs font-extrabold text-amc-navy">Your record</span>
                    <span className="text-sm font-bold text-amc-dark">Visits, tests &amp; medicines</span>
                    <span className="text-xs text-slate-500">See your past visits and receipts in one place.</span>
                    <span className="mt-auto bg-amc-navy text-white text-center text-xs font-bold rounded-lg py-2">View Record</span>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <p className={eyebrow}>AMC Patient App</p>
                <h2 className={heading}>Your health, your way.</h2>
                <p className="text-slate-600">Book appointments, see your visit record, and get updates on the go — from the AMC patient app.</p>
                <div className="space-y-3">
                  <div className="bg-white rounded-xl p-4 shadow flex items-center gap-3">
                    <span className="text-2xl">▷</span>
                    <div className="flex-1"><h3 className="font-bold text-amc-navy">Android</h3><p className="text-sm text-slate-600">Easy appointment booking and record access.</p></div>
                    <span className="bg-slate-100 text-slate-500 text-xs font-bold px-3 py-2 rounded-lg">Coming soon</span>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow flex items-center gap-3">
                    <span className="text-2xl"></span>
                    <div className="flex-1"><h3 className="font-bold text-amc-navy">iOS</h3><p className="text-sm text-slate-600">Book appointments and get updates on the go.</p></div>
                    <span className="bg-slate-100 text-slate-500 text-xs font-bold px-3 py-2 rounded-lg">Coming soon</span>
                  </div>
                </div>
                <Link href="/appointments" className="inline-block bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">Book Appointment Online &rarr;</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Testimonials ---------- */}
      <section id="feedback" className={`${fullBleed} bg-white py-14 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="grid md:grid-cols-3 gap-8 items-center">
              <div className="text-center space-y-3">
                <p className={eyebrow}>Testimonial</p>
                <h2 className={heading}>Patient stories: journeys of hope</h2>
                <div className="flex justify-center -space-x-3">
                  <Image src="https://images.unsplash.com/photo-1633332755192-727a05c4013d?auto=format&fit=crop&w=100&q=80" alt="Patient portrait" width={64} height={64} className="w-14 h-14 rounded-full object-cover border-2 border-white" />
                  <Image src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80" alt="Patient portrait" width={64} height={64} className="w-14 h-14 rounded-full object-cover border-2 border-white" />
                  <Image src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80" alt="Patient portrait" width={64} height={64} className="w-14 h-14 rounded-full object-cover border-2 border-white" />
                </div>
                <p className="text-xs text-slate-500">Example stories — Admin can replace these with real patient feedback.</p>
              </div>
              <div className="md:col-span-2 bg-[#F4F8F6] rounded-2xl p-6 md:p-8 shadow relative">
                <span className="text-6xl text-amc-green leading-none" aria-hidden="true">&ldquo;</span>
                <p className="text-lg text-amc-navy font-semibold -mt-4">The doctor listened to me properly and explained my medicine in simple words. My test report and my bill were both clear, and I got my medicine from the same clinic.</p>
                <p className="mt-4 font-bold text-amc-navy">A patient from Mardan</p>
                <p className="text-sm text-slate-500">General checkup · Example feedback</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- News ---------- */}
      <section id="news" className={`${fullBleed} bg-[#F4F8F6] py-14`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="text-center space-y-2 mb-6">
              <p className={eyebrow}>Latest News</p>
              <h2 className={heading}>Latest news &amp; articles</h2>
              <p className="text-slate-600">Simple health advice from the AMC team.</p>
            </div>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-4">
            {news.map((n) => (
              <article key={n.title} className="bg-white rounded-2xl border border-slate-100 shadow hover:shadow-lg hover:-translate-y-1 transition overflow-hidden">
                <Image src={n.img} alt={n.title} width={800} height={500} className="w-full h-44 object-cover hover:scale-[1.03] transition" />
                <div className="p-4 space-y-2">
                  <p className="text-xs text-slate-500">{n.author} · {n.date}</p>
                  <h3 className="font-extrabold text-lg text-amc-navy leading-snug">{n.title}</h3>
                  <p className="text-sm text-slate-600">{n.text}</p>
                  <span className="inline-block border border-amc-navy text-amc-navy text-sm font-bold px-4 py-1.5 rounded-full">Read More</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Careers ---------- */}
      <section id="careers" className={`${fullBleed} bg-white py-12 scroll-mt-24`}>
        <div className={`${inner} text-center space-y-3`}>
          <Reveal>
            <p className={eyebrow}>Careers</p>
            <h2 className={heading}>Join the AMC team</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">If you are a doctor, nurse, lab technician or pharmacist who wants to serve patients in Mardan, send your CV through the contact form below or visit the clinic.</p>
            <Link href="/#about" className="inline-block bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">Contact Us</Link>
          </Reveal>
        </div>
      </section>

      {/* ---------- Staff portal links ---------- */}
      <section className={`${fullBleed} bg-[#EAF6F1] py-8`}>
        <div className={`${inner} flex flex-wrap items-center justify-center gap-3 text-center`}>
          <span className="font-bold text-amc-navy">Staff?</span>
          <Link href="/staff-login" className="bg-amc-navy text-white px-5 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">Staff Login</Link>
          <Link href="/dashboard" className="bg-white text-amc-navy border border-slate-300 px-5 py-2.5 rounded-lg font-bold hover:bg-slate-50 transition">Staff Dashboard</Link>
        </div>
      </section>
    </div>
  );
}
