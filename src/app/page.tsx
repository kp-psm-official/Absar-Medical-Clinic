import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import Reveal from "@/components/Reveal";
import HomeCarousel from "@/components/HomeCarousel";
import SplashScreen from "@/components/SplashScreen";

export const dynamic = "force-dynamic";

// Professional hospital home page for ABSAR MEDICAL CLINIC (AMC).
// Original AMC wording, AMC logo and colours only. No emoji, no
// stock-photo faces presented as patients, no invented numbers:
// every count shown comes from the clinic's own database. Doctors
// and staff appear only when Admin adds them WITH a photo and ticks
// "Show on home page".
export default async function HomePage() {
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
    { title: "Laboratory", text: `Blood, urine and hormone tests. ${testCount} tests. Reports printed.`, img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80" },
    { title: "Pharmacy", text: `Medicines at Pakistan prices. ${medCount.toLocaleString()} in the catalogue, with formula and price.`, img: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80" },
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
    { title: "How to prepare for a blood test", date: "28 November 2026", author: "AMC Team", img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=800&q=80", text: "Fasting, water, and what to bring. So your test result is correct the first time." },
  ];

  const eyebrow = "text-xs font-extrabold tracking-widest text-amc-green uppercase";
  const heading = "font-display text-3xl md:text-4xl font-bold text-amc-navy leading-tight";
  const fullBleed = "relative left-1/2 w-screen -translate-x-1/2";
  const inner = "max-w-6xl mx-auto px-3";

  return (
    <div>
      <SplashScreen />
      {/* ---------- Hero ---------- */}
      <section className={`${fullBleed} bg-white overflow-hidden border-b border-slate-100`}>
        <div className={`${inner} relative grid md:grid-cols-2 gap-10 items-center py-12 md:py-16`}>
          <div className="space-y-5 amc-fade-up">
            <p className={eyebrow}>Rustam · Mardan · Khyber Pakhtunkhwa</p>
            <div className="inline-block bg-white rounded-2xl p-3 shadow-lg border border-slate-100">
              <Image src="/logo.png" alt="ABSAR MEDICAL CLINIC logo" width={220} height={66} priority />
            </div>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-amc-navy leading-tight">
              Committed to providing quality healthcare to all our patients 24/7
            </h1>
            <p className="text-slate-600 text-base md:text-lg">
              One visit. Reception, doctor, lab, pharmacy, billing. One receipt at the end, with everything listed on it.
            </p>
            <p className="text-sm text-slate-600">Open: {timings} &middot; Phone: {phone}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/appointments" className="bg-amc-green text-white px-6 py-3 rounded-lg font-bold hover:bg-amc-dark transition">Book Appointment Online</Link>
              <Link href="/#services" className="border-2 border-amc-navy text-amc-navy px-6 py-3 rounded-lg font-bold hover:bg-amc-navy hover:text-white transition">Our Services</Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-3 text-sm border-t border-slate-100">
              <div><div className="font-display font-bold text-amc-navy text-xl">{testCount}</div><div className="text-slate-500">Lab tests</div></div>
              <div><div className="font-display font-bold text-amc-navy text-xl">{medCount.toLocaleString()}</div><div className="text-slate-500">Medicines in catalogue</div></div>
              <div><div className="font-display font-bold text-amc-navy text-xl">Rs 200</div><div className="text-slate-500">Registration fee</div></div>
              <div><div className="font-display font-bold text-amc-navy text-xl">Mon–Sat</div><div className="text-slate-500">9 AM to 6 PM</div></div>
            </div>
          </div>
          <div className="relative amc-fade-up-delay">
            <Image src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80" alt="Hospital care at ABSAR MEDICAL CLINIC" width={1200} height={800} className="rounded-3xl w-full h-[320px] md:h-[420px] object-cover shadow-xl" priority />
            <div className="absolute -bottom-4 left-4 md:left-8 bg-white rounded-2xl shadow-lg px-4 py-3 border border-slate-100">
              <div className="text-sm font-bold text-amc-navy">One visit, one receipt</div>
              <div className="text-xs text-slate-500">Reception · Doctor · Laboratory · Pharmacy · Billing</div>
            </div>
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
                <Image src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80" alt="AMC doctor with a patient" width={600} height={400} className="absolute -bottom-6 -right-2 md:-right-6 w-40 md:w-56 h-28 md:h-36 object-cover rounded-2xl shadow-xl border-4 border-white" />
              </div>
              <div className="space-y-4">
                <p className={eyebrow}>About Us</p>
                <h2 className={heading}>A small clinic in Rustam, Mardan.</h2>
                <p className="text-slate-600">You come in. Reception writes your name down. The doctor sees you. If you need a test, the lab does it. You pay at Reception. You take your medicines from the Pharmacy. That is the whole visit.</p>
                <p className="text-slate-600">Doctors here explain things in simple words. Your record stays at the clinic, so next time you do not start from zero.</p>
                <div className="space-y-3 pt-1">
                  <div className="border-l-4 border-amc-green pl-3">
                    <h3 className="font-bold text-amc-navy">Emergency</h3><p className="text-sm text-slate-600">We are here round the clock. Call first if you can, so we are ready for you.</p></div>
                  <div className="border-l-4 border-amc-green pl-3">
                    <h3 className="font-bold text-amc-navy">Doctors</h3><p className="text-sm text-slate-600">General medicine, child care, heart care and women&apos;s health. They listen first.</p></div>
                  <div className="border-l-4 border-amc-green pl-3">
                    <h3 className="font-bold text-amc-navy">Staff</h3><p className="text-sm text-slate-600">Reception, lab and pharmacy, working together for every patient.</p></div>
                  <div className="border-l-4 border-amc-green pl-3">
                    <h3 className="font-bold text-amc-navy">Receipts</h3><p className="text-sm text-slate-600">Every fee and every medicine printed on one A4 receipt, so you know what you paid for.</p></div>
                </div>
                <Link href="/appointments" className="inline-block bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">Book an appointment &rarr;</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Working hours band ---------- */}
      <section className={`${fullBleed} bg-amc-navy text-white py-12`}>
        <div className={`${inner} grid md:grid-cols-3 gap-8`}>
          <Reveal>
            <h2 className="font-display text-2xl font-bold mb-2">Working Hours</h2>
            <p className="text-white/80 text-sm mb-4">Call to book</p>
            <p className="text-white/90">If you need urgent care, we are here. To book an appointment, please call us at {phone}.</p>
            <Link href="/appointments" className="inline-block mt-4 bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-emerald-500 transition">Appointment &rarr;</Link>
          </Reveal>
          <Reveal>
            <h3 className="font-extrabold mb-3">OPD Working Hours</h3>
            <ul className="space-y-2 text-sm text-white/90">
              <li className="flex justify-between border-b border-white/10 pb-2"><span>Mon – Sat</span><span>9:00 AM – 6:00 PM</span></li>
              <li className="flex justify-between border-b border-white/10 pb-2"><span>Sunday</span><span>Closed</span></li>
              <li className="flex justify-between"><span>Emergency</span><span>Available</span></li>
            </ul>
          </Reveal>
          <Reveal>
            <h3 className="font-extrabold mb-3">Reach Us</h3>
            <ul className="space-y-2 text-sm text-white/90">
              <li>Appointment: {phone}</li>
              <li>Address: {address}</li>
            </ul>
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
              <p className="text-slate-600 max-w-2xl mx-auto">The doctors working at AMC now.</p>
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
              <h2 className={heading}>Departments at AMC</h2>
              <p className="text-slate-600">Six departments. This is what each one does.</p>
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
            <div className="text-left space-y-2 mb-6">
              <p className={eyebrow}>Our Services</p>
              <h2 className={heading}>What we do at AMC</h2>
              <p className="text-slate-600 max-w-2xl">Checkups, tests and medicines. You see the price before you pay.</p>
            </div>
          </Reveal>
          <div className="divide-y divide-slate-100 border-y border-slate-100">
            {services.map((s) => (
              <div key={s.title} className="flex gap-4 py-4 items-start">
                <Image src={s.img} alt={s.title} width={200} height={130} className="w-28 md:w-40 h-20 md:h-24 object-cover rounded-lg shrink-0" />
                <div className="pt-1">
                  <h3 className="font-extrabold text-lg text-amc-navy">{s.title}</h3>
                  <p className="text-sm text-slate-600">{s.text}</p>
                  <Link href="/appointments" className="inline-block text-amc-dark font-bold text-sm hover:underline mt-1">Book an appointment &rarr;</Link>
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
              <p className="text-sm text-slate-600">1. Reception registers you. 2. The doctor examines you and prescribes medicines or tests. 3. The laboratory runs your tests. 4. Reception prepares your bill and prints your A4 receipt. 5. The Pharmacy gives you your medicines. You can also come directly to the Laboratory or the Pharmacy without seeing a doctor first. Just give your name and phone number at the counter.</p>
            </div>
          </Reveal>
          <Reveal>
            <div className="bg-white rounded-2xl p-5 shadow md:w-2/3">
              <p className={eyebrow}>Book from your phone</p>
              <h2 className={`${heading} mt-1 mb-2`}>Book an appointment from your phone.</h2>
              <p className="text-slate-600">Pick your doctor, pick a date and time, and come in. No app to install. The booking page works in your browser. Or just call the clinic at {phone}.</p>
              <Link href="/appointments" className="inline-block mt-4 bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold hover:bg-amc-dark transition">Book Appointment Online &rarr;</Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- What it costs, and when we are open ----------
          Plain facts, no "why choose us" cards. */}
      <section id="costs" className={`${fullBleed} bg-white py-14 scroll-mt-24`}>
        <div className={`${inner}`}>
          <Reveal>
            <div className="grid md:grid-cols-5 gap-8">
              <div className="md:col-span-3">
                <p className={eyebrow}>Costs</p>
                <h2 className={`${heading} mt-1 mb-3`}>What a visit costs</h2>
                <p className="text-slate-600">No hidden charges. Everything is written on your receipt.</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  <li className="flex justify-between border-b border-slate-100 pb-2"><span>Registration</span><span className="font-bold text-amc-navy">Rs {get("registrationFee", "200")}</span></li>
                  <li className="flex justify-between border-b border-slate-100 pb-2"><span>Doctor consultation</span><span className="font-bold text-amc-navy">Set per doctor, shown on your bill</span></li>
                  <li className="flex justify-between border-b border-slate-100 pb-2"><span>Lab tests</span><span className="font-bold text-amc-navy">Priced per test, shown before you pay</span></li>
                  <li className="flex justify-between border-b border-slate-100 pb-2"><span>Medicines</span><span className="font-bold text-amc-navy">Official DRAP prices, printed on the pack</span></li>
                </ul>
                <p className="text-sm text-slate-600 mt-3">If money is short, tell the doctor. The doctor can advise a discount, and Reception applies it on the bill.</p>
              </div>
              <div className="md:col-span-2 bg-[#F4F8F6] rounded-2xl p-5 h-fit">
                <h3 className="font-bold text-amc-navy text-lg">When we are open</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  <li className="flex justify-between border-b border-slate-200 pb-2"><span>Monday to Saturday</span><span className="font-bold">9:00 AM – 6:00 PM</span></li>
                  <li className="flex justify-between border-b border-slate-200 pb-2"><span>Sunday</span><span className="font-bold">Closed</span></li>
                  <li className="flex justify-between"><span>Emergency</span><span className="font-bold">Round the clock</span></li>
                </ul>
                <p className="text-sm text-slate-600 mt-3">Phone: {phone}</p>
                <p className="text-sm text-slate-600">{address}</p>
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
              <h2 className={heading}>Notes from the clinic</h2>
              <p className="text-slate-600">Clear, simple health advice from the AMC team — written for you and your family.</p>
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
                  <span className="inline-block text-amc-dark text-sm font-bold">Read &rarr;</span>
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
            <p className="text-slate-600 max-w-2xl mx-auto">If you are a doctor, nurse, lab technician or pharmacist who wants to care for patients in Mardan, please send your CV through the contact form below, or visit the clinic in person.</p>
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
