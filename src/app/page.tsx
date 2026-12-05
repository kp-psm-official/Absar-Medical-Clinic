import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { b2DisplayUrl } from "@/lib/b2";
import SplashScreen from "@/components/SplashScreen";
import HealthGuides from "@/components/HealthGuides";

export const dynamic = "force-dynamic";

// Public homepage for Absar Medical Clinic (AMC), Rustam, Mardan.
// Every metric comes from the database. Doctors and staff appear only
// when active, marked "Show on home page", and given a photo.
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
  // Homepage hospital photo: Admin changes this from the Admin portal
  // (Fees & Clinic Details), stored in ClinicSetting "homepagePhotoUrl".
  // B2 photos are served through /api/photo (private bucket); pasted
  // links and data URLs pass through unchanged.
  const heroPhoto = b2DisplayUrl(get("homepagePhotoUrl", "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80"));

  const departments = [
    {
      name: "General Medicine",
      text: "Checkups for fever, infections, diabetes, blood pressure, and stomach complaints.",
      img: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80",
    },
    {
      name: "Pediatrics",
      text: "Newborn and child care, childhood fevers, growth checks, and vaccination advice.",
      img: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80",
    },
    {
      name: "Cardiology",
      text: "Blood pressure control, chest pain assessment, ECG, and ongoing heart care.",
      img: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=600&q=80",
    },
    {
      name: "Gynecology",
      text: "Antenatal checkups, pregnancy guidance, and women's routine health.",
      img: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80",
    },
    {
      name: "Diagnostic Laboratory",
      text: "Blood, urine, liver, kidney, thyroid, and hormone panels with printed A4 reports.",
      img: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80",
    },
    {
      name: "In-House Pharmacy",
      text: "Genuine medicines dispensed by box or loose tablets at official DRAP prices.",
      img: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80",
    },
  ];

  const fullBleed = "relative left-1/2 w-screen -translate-x-1/2";
  const inner = "max-w-6xl mx-auto px-4";

  return (
    <div className="-mt-5 sm:-mt-6">
      <SplashScreen />

      {/* ---------- Hero ---------- */}
      <section className={`${fullBleed} bg-[#F7FAF8] border-b border-slate-200`}>
        <div className={`${inner} py-8 sm:py-12 md:py-16 grid lg:grid-cols-12 gap-8 items-center`}>
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <p className="text-sm font-semibold text-amc-dark">
              {address}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl md:text-[44px] font-bold text-amc-navy leading-tight">
              Medical care, lab testing, and pharmacy in one clinic.
            </h1>
            <p className="text-slate-700 text-base sm:text-lg leading-relaxed max-w-xl">
              At Absar Medical Clinic in Rustam, patients see the doctor, get blood or urine tests done on-site, and collect medicines at official DRAP prices—with everything listed on one clear receipt.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href="/appointments"
                className="bg-amc-green text-white px-6 py-3 rounded-lg font-bold text-center hover:bg-amc-dark transition"
              >
                Book an Appointment
              </Link>
              <a
                href={telHref}
                className="border border-slate-300 bg-white text-amc-navy px-6 py-3 rounded-lg font-bold text-center hover:bg-slate-50 transition"
              >
                Call Reception: {phone}
              </a>
            </div>

            <div className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <div className="font-bold text-amc-navy text-lg">{testCount}</div>
                <div className="text-slate-600 text-xs">Lab tests</div>
              </div>
              <div>
                <div className="font-bold text-amc-navy text-lg">{medCount.toLocaleString()}</div>
                <div className="text-slate-600 text-xs">Medicines listed</div>
              </div>
              <div>
                <div className="font-bold text-amc-navy text-lg">Rs {regFee}</div>
                <div className="text-slate-600 text-xs">Registration fee</div>
              </div>
              <div>
                <div className="font-bold text-amc-navy text-lg">Mon &ndash; Sat</div>
                <div className="text-slate-600 text-xs">9 AM &ndash; 6 PM</div>
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs sm:text-sm text-emerald-950">
              <strong className="text-amc-dark">Special Discounts Available:</strong> Fee concessions are offered for widows, senior-aged citizens, orphans, students of Madrassas, and poor patients.{" "}
              <Link href="#why-amc" className="font-bold underline text-amc-dark">See details</Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Image
              src={heroPhoto}
              alt="Absar Medical Clinic shopfront"
              width={579}
              height={434}
              unoptimized
              className="w-full h-auto object-contain rounded-xl border border-slate-200 bg-slate-50"
              priority
            />
          </div>
        </div>
      </section>

      {/* ---------- About & Hours ---------- */}
      <section id="about" className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
        <div className={`${inner} grid lg:grid-cols-12 gap-8 items-start`}>
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">
              About Absar Medical Clinic
            </h2>
            <p className="font-semibold text-amc-dark">
              Compassionate Care. Professional Excellence. Community Commitment.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Families in Rustam often have to visit a doctor in one building, walk to another street for a blood test, and visit a separate shop for medicine. We keep Reception, Doctor consultations, Laboratory, Billing, and Pharmacy together so one visit covers everything.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Your details and past prescriptions stay in the clinic system. When you return for a follow-up, the doctor can see your earlier notes, blood pressure, and lab results right away.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Welcome to Absar Medical Clinic (AMC), a community-focused healthcare facility located at Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Founded by Dr. Syed Absaar Ali, AMC was established with a vision to make quality medical consultation and essential healthcare services more accessible to the people of Tehsil Rustam and surrounding communities.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-2 text-sm text-slate-700">
              <div className="border-l-4 border-amc-green pl-3">
                <strong className="text-amc-navy block">Clear explanations</strong>
                Doctors explain tests and prescriptions in simple words.
              </div>
              <div className="border-l-4 border-amc-green pl-3">
                <strong className="text-amc-navy block">Printed A4 reports</strong>
                All lab parameters and normal ranges printed clearly on one sheet.
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F7FAF8] border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-amc-navy">Clinic Hours &amp; Location</h3>
            <dl className="divide-y divide-slate-200 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-600">Monday &ndash; Saturday</dt>
                <dd className="font-bold text-amc-navy">9:00 AM &ndash; 6:00 PM</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-600">Sunday</dt>
                <dd className="font-semibold text-slate-500">Closed</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-600">Phone</dt>
                <dd className="font-bold">
                  <a href={telHref} className="text-amc-dark hover:underline">{phone}</a>
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-600">Address</dt>
                <dd className="font-semibold text-amc-navy mt-0.5">{address}</dd>
              </div>
            </dl>
            <p className="text-xs text-slate-600">
              OPD schedule: {timings}. For urgent cases, please call before coming in so staff can prepare.
            </p>
          </div>
        </div>

        <div className={`${inner} mt-10 space-y-10`}>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h3 className="font-display text-xl font-bold text-amc-navy">Our Story</h3>
              <p className="text-slate-700 leading-relaxed">
                Absar Medical Clinic was officially inaugurated on 18 October 2026, marking an important milestone in local healthcare development. The inauguration ceremony was covered by Rustam News Network and featured a ribbon-cutting ceremony, traditional garlanding, and community prayers.
              </p>
              <p className="text-slate-700 leading-relaxed">
                The clinic represents Dr. Syed Absaar Ali&rsquo;s professional commitment to serving the community and contributing to improved access to healthcare.
              </p>
            </div>

            <div className="space-y-3 bg-[#F7FAF8] border border-slate-200 rounded-xl p-5 sm:p-6">
              <h3 className="font-display text-xl font-bold text-amc-navy">Meet Our Doctor</h3>
              <p className="text-slate-700 leading-relaxed">
                <strong className="text-amc-navy">Dr. Syed Absaar Ali</strong>
                <br />
                <span className="text-slate-600">General Physician</span>
              </p>
              <p className="text-slate-700 leading-relaxed">
                Dr. Syed Absaar Ali is a medical professional whose background includes:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>MBBS/MD &ndash; General Physician (as officially verified).</li>
                <li>Former House Physician at MH/CMH Rawalpindi.</li>
                <li>Professional recognition, including a Best Doctor Award.</li>
              </ul>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h3 className="font-display text-xl font-bold text-amc-navy">Our Services &amp; Facilities</h3>
              <p className="text-slate-700 leading-relaxed">
                AMC aims to provide convenient access to essential healthcare services through:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>General medical consultations.</li>
                <li>Primary healthcare services.</li>
                <li>Medical assessment and guidance.</li>
                <li>An in-house pharmacy with available medicines.</li>
              </ul>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-display text-xl font-bold text-amc-navy">Our Mission</h3>
                <p className="text-slate-700 leading-relaxed">
                  Our mission is to provide accessible, responsible, and compassionate healthcare while treating every patient with dignity, respect, and professional care.
                </p>
              </div>
              <div className="space-y-3">
                <h3 className="font-display text-xl font-bold text-amc-navy">Our Vision</h3>
                <p className="text-slate-700 leading-relaxed">
                  We aspire to contribute to a healthier community by improving access to medical services and supporting affordable healthcare for individuals and families, particularly those from underprivileged backgrounds.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-xl font-bold text-amc-navy">Community &amp; Recognition</h3>
            <p className="text-slate-700 leading-relaxed">
              The opening of AMC received a warm response from residents of Tehsil Rustam. Community members shared congratulations, appreciation, and prayers for Dr. Syed Absaar Ali, celebrating his achievement and professional journey.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Their encouragement reflects the community&rsquo;s hope for accessible and affordable healthcare services in the region.
            </p>
          </div>

          <p className="text-slate-700 leading-relaxed border-t border-slate-200 pt-6">
            <strong className="text-amc-navy">ABSAR MEDICAL CLINIC (AMC)</strong>
            <br />
            <em>Your Health, Our Priority.</em>
          </p>
        </div>
      </section>

      {/* ---------- Our Team / Doctors ----------
          Shown only when Admin adds doctors/staff with a photo and ticks "Show on home page". */}
      {(doctors.length > 0 || staff.length > 0) && (
        <section id="doctors" className={`${fullBleed} bg-[#F7FAF8] py-10 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
          <div className={`${inner} space-y-8`}>
            {doctors.length > 0 && (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Our Doctors</h2>
                    <p className="text-sm text-slate-600 mt-1">Doctors currently seeing patients at Absar Medical Clinic.</p>
                  </div>
                  <Link href="/appointments" className="text-sm font-bold text-amc-dark hover:underline">
                    Book an appointment &rarr;
                  </Link>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {doctors.map((d) => (
                    <div key={d.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                      <Image
                        src={b2DisplayUrl(d.photoUrl)}
                        alt={d.name}
                        width={400}
                        height={280}
                        unoptimized
                        className="w-full h-56 object-cover"
                      />
                      <div className="p-4 space-y-1.5 flex-1 flex flex-col">
                        <h3 className="font-bold text-lg text-amc-navy">{d.name}</h3>
                        <p className="text-sm font-semibold text-amc-dark">{d.department}</p>
                        {d.qualification && <p className="text-xs text-slate-500">{d.qualification}</p>}
                        <p className="text-sm text-slate-600 flex-1">
                          {d.about || "Physician at Absar Medical Clinic."}
                        </p>
                        <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-sm font-bold text-amc-navy">Fee: {pkr(d.fee)}</span>
                          <Link
                            href={`/appointments?doctorId=${d.id}`}
                            className="text-sm font-bold text-amc-dark hover:underline"
                          >
                            Book &rarr;
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {staff.length > 0 && (
              <div className="pt-4">
                <h3 className="font-display text-xl font-bold text-amc-navy mb-4">Clinic Staff</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {staff.slice(0, 6).map((s) => (
                    <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
                      <Image
                        src={b2DisplayUrl(s.photoUrl)}
                        alt={s.name}
                        width={64}
                        height={64}
                        unoptimized
                        className="rounded-full w-16 h-16 object-cover shrink-0"
                      />
                      <div>
                        <h4 className="font-bold text-amc-navy">{s.name}</h4>
                        <p className="text-xs font-semibold text-amc-dark">
                          {s.role}{s.department ? ` · ${s.department}` : ""}
                        </p>
                        {s.about && <p className="text-xs text-slate-600 mt-1">{s.about}</p>}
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
      <section id="departments" className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
        <div className={`${inner}`}>
          <div className="mb-6 sm:mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Departments &amp; Services</h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Outpatient clinics, diagnostic testing, and pharmacy available Monday to Saturday.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 sm:gap-6">
            {departments.map((dep) => (
              <div
                key={dep.name}
                className="flex gap-4 items-start border border-slate-200 rounded-xl p-4 bg-white"
              >
                <Image
                  src={dep.img}
                  alt={dep.name}
                  width={240}
                  height={240}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-bold text-base sm:text-lg text-amc-navy">{dep.name}</h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{dep.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How a Visit Works ---------- */}
      <section id="patient-info" className={`${fullBleed} bg-[#F7FAF8] py-10 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
        <div className={`${inner} grid lg:grid-cols-12 gap-6 sm:gap-8`}>
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h2 className="font-display text-2xl font-bold text-amc-navy mb-4">How a clinic visit works</h2>
            <ol className="space-y-3 text-sm text-slate-700">
              <li>
                <strong className="text-amc-navy">1. Registration at Reception:</strong> Give your name and phone number once. Returning patients are looked up in seconds.
              </li>
              <li>
                <strong className="text-amc-navy">2. Doctor Consultation:</strong> The doctor records vitals, examines you, and writes your prescription or test order.
              </li>
              <li>
                <strong className="text-amc-navy">3. On-Site Laboratory:</strong> Blood, urine, and hormone samples are tested at the clinic and printed with normal ranges.
              </li>
              <li>
                <strong className="text-amc-navy">4. Billing &amp; A4 Receipt:</strong> Pay by Cash, JazzCash, EasyPaisa, or Card at Reception and take your itemized A4 receipt.
              </li>
              <li>
                <strong className="text-amc-navy">5. Pharmacy Dispensing:</strong> Show your receipt at the Pharmacy counter to collect your prescribed medicines.
              </li>
            </ol>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <h3 className="font-bold text-lg text-amc-navy">Direct Lab &amp; Pharmacy</h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                You do not need a doctor&apos;s slip if you only want a routine blood test or medicine refill. Give your name and mobile number directly at the Lab or Pharmacy counter and receive a separate printed receipt or report.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <h3 className="font-bold text-lg text-amc-navy">Book Online From Your Phone</h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Choose your doctor, date, and time slot right in your browser—no app to install—or call {phone}.
              </p>
              <Link
                href="/appointments"
                className="inline-block mt-4 w-full sm:w-auto text-center bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition"
              >
                Book Appointment Online &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Clinic Fees ---------- */}
      <section id="why-amc" className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
        <div className={`${inner} max-w-4xl`}>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Fees &amp; Billing</h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1 mb-5">
            Every charge is shown before you pay and printed clearly on your A4 receipt.
          </p>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-3.5 sm:p-4 font-semibold text-amc-navy">Clinic registration</td>
                  <td className="p-3.5 sm:p-4 text-right font-bold text-amc-dark">Rs {regFee}</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="p-3.5 sm:p-4 font-semibold text-amc-navy">Doctor consultation</td>
                  <td className="p-3.5 sm:p-4 text-right text-slate-700">Set per doctor, shown when booking</td>
                </tr>
                <tr>
                  <td className="p-3.5 sm:p-4 font-semibold text-amc-navy">Laboratory tests</td>
                  <td className="p-3.5 sm:p-4 text-right text-slate-700">Fixed PKR price per test</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="p-3.5 sm:p-4 font-semibold text-amc-navy">Pharmacy medicines</td>
                  <td className="p-3.5 sm:p-4 text-right text-slate-700">DRAP MRP prices (box or loose tablets)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 bg-[#F7FAF8] border border-emerald-200 rounded-xl p-5 sm:p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-amc-navy">
              Special Discounts &amp; Fee Concessions
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              Absar Medical Clinic provides special fee discounts on doctor consultations, laboratory tests, and medicines for patients who need support:
            </p>
            <ul className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 text-sm font-semibold text-amc-navy">
              <li className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">Widows</li>
              <li className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">Senior-Aged Citizens</li>
              <li className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">Orphans</li>
              <li className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">Students of Madrassas</li>
              <li className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 sm:col-span-2 md:col-span-2">Poor &amp; Deserving Patients</li>
            </ul>
            <p className="text-sm text-slate-600">
              Please mention your situation at Reception or to your doctor during the consultation. The discount is noted directly on your visit and applied on your printed A4 receipt.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Health Notes ---------- */}
      <section id="news" className={`${fullBleed} bg-[#F7FAF8] py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} max-w-4xl space-y-5`}>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Health Notes for Patients</h2>
            <p className="text-sm text-slate-600 mt-1">Common questions answered by our clinic staff.</p>
          </div>
          <HealthGuides />
        </div>
      </section>

      {/* ---------- Careers & Staff Access ---------- */}
      <section id="careers" className={`${fullBleed} bg-white py-10 sm:py-12 scroll-mt-24`}>
        <div className={`${inner} flex flex-col md:flex-row md:items-center justify-between gap-6`}>
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold text-amc-navy">Careers at Absar Medical Clinic</h2>
            <p className="text-sm sm:text-base text-slate-600">
              Doctors, nurses, lab technicians, and pharmacists interested in working in Rustam, Mardan can drop off a CV at Reception or send a message using the form below.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <Link
              href="#contact"
              className="bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold text-sm text-center hover:bg-amc-dark transition"
            >
              Contact Reception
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
