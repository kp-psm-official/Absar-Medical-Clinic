import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Professional hospital home page. Doctors / staff come from the
// database, so Admin can change photos, about text and staff in Admin.
export default async function HomePage() {
  const doctors = await prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  const staff = await prisma.staff.findMany({ where: { active: true }, orderBy: { role: "asc" } });
  const medCount = await prisma.medicine.count();
  const testCount = await prisma.labTest.count();
  const settings = await prisma.clinicSetting.findMany();
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0312-1234567");
  const timings = get("clinicTimings", "9:00 AM - 6:00 PM, Monday to Saturday");

  const services = [
    { title: "General Checkup", text: "Fever, cough, stomach, diabetes and blood pressure checkups by experienced doctors." },
    { title: "Child Care", text: "Newborn and child care, vaccination advice and growth checkups." },
    { title: "Heart Care", text: "Blood pressure, ECG and heart disease checkups." },
    { title: "Women's Health", text: "Pregnancy care and women's health checkups." },
    { title: "Laboratory", text: `Blood, urine and hormone tests — ${testCount} tests available, with printed reports.` },
    { title: "Pharmacy", text: `Medicines at Pakistan prices — ${medCount} medicines in the pharmacy catalogue, with formula and price.` },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="bg-amc-navy text-white rounded-2xl overflow-hidden shadow">
        <div className="grid md:grid-cols-2">
          <div className="p-6 md:p-8 space-y-4">
            <p className="text-emerald-300 font-bold tracking-widest text-sm">YOUR HEALTH, OUR PRIORITY</p>
            <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">ABSAR MEDICAL CLINIC<br />(AMC)</h1>
            <p className="text-white/90">A small, caring hospital in Mardan. Reception, doctor, laboratory, pharmacy and billing — one visit, one receipt, all in one place.</p>
            <p className="text-sm text-white/80">Open: {timings} &middot; Phone: {phone}</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/appointments" className="bg-amc-green text-white px-5 py-2.5 rounded-lg font-bold">Book Appointment Online</Link>
              <Link href="/staff-login" className="bg-white text-amc-navy px-5 py-2.5 rounded-lg font-bold">Staff Login</Link>
              <Link href="/dashboard" className="bg-white/20 text-white px-5 py-2.5 rounded-lg font-bold">Staff Dashboard</Link>
            </div>
          </div>
          <div className="relative min-h-[240px]">
            {/* Hospital photo: public Unsplash image */}
            <Image src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80" alt="Hospital building and care" fill className="object-cover" />
          </div>
        </div>
      </section>

      {/* Services */}
      <section>
        <h2 className="text-2xl font-extrabold text-amc-navy mb-3">Our Services</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {services.map((s) => (
            <div key={s.title} className="bg-white rounded-xl p-4 shadow">
              <h3 className="font-bold text-lg">{s.title}</h3>
              <p className="text-sm text-slate-600 mt-1">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Doctors */}
      <section>
        <h2 className="text-2xl font-extrabold text-amc-navy mb-3">Our Doctors</h2>
        {doctors.length === 0 ? (
          <p className="text-sm text-slate-500 bg-white rounded-xl p-4 shadow">No doctors added yet. Admin can add doctors in Admin.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
            {doctors.map((d) => (
              <div key={d.id} className="bg-white rounded-xl p-4 shadow space-y-2">
                {d.photoUrl ? (
                  <Image src={d.photoUrl} alt={d.name} width={400} height={300} className="rounded-lg w-full h-48 object-cover" />
                ) : (
                  <div className="rounded-lg w-full h-48 bg-amc-light flex items-center justify-center text-5xl font-extrabold text-amc-dark">{d.name.replace("Dr. ", "").slice(0, 1)}</div>
                )}
                <h3 className="font-extrabold text-lg">{d.name}</h3>
                <p className="text-sm font-bold text-amc-dark">{d.department}</p>
                <p className="text-xs text-slate-500">{d.qualification}</p>
                <p className="text-sm text-slate-600">{d.about || "Doctor at ABSAR MEDICAL CLINIC."}</p>
                <p className="text-sm font-bold">Consultation fee: {pkr(d.fee)}</p>
                <Link href="/appointments" className="inline-block bg-amc-green text-white px-3 py-1.5 rounded-lg font-bold text-sm">Book with {d.name}</Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Other staff */}
      <section>
        <h2 className="text-2xl font-extrabold text-amc-navy mb-3">Our Staff</h2>
        {staff.length === 0 ? (
          <p className="text-sm text-slate-500 bg-white rounded-xl p-4 shadow">No staff listed yet. Admin can add staff in Admin.</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-3">
            {staff.map((s) => (
              <div key={s.id} className="bg-white rounded-xl p-4 shadow">
                <div className="flex items-center gap-3">
                  {s.photoUrl ? (
                    <Image src={s.photoUrl} alt={s.name} width={64} height={64} className="rounded-full w-16 h-16 object-cover" />
                  ) : (
                    <div className="rounded-full w-16 h-16 bg-amc-light flex items-center justify-center text-2xl font-extrabold text-amc-dark">{s.name.slice(0, 1)}</div>
                  )}
                  <div>
                    <h3 className="font-bold">{s.name}</h3>
                    <p className="text-sm text-amc-dark font-semibold">{s.role} {s.department ? `· ${s.department}` : ""}</p>
                  </div>
                </div>
                {s.about && <p className="text-sm text-slate-600 mt-2">{s.about}</p>}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-500 mt-2">Staff photos and about text can be changed by Admin in the Admin portal — upload a photo URL there.</p>
      </section>

      {/* How it works */}
      <section className="bg-white rounded-xl p-4 shadow">
        <h2 className="text-xl font-extrabold text-amc-navy mb-2">How a visit works</h2>
        <p className="text-sm text-slate-600">1. Reception registers you &nbsp;→&nbsp; 2. Doctor checks you and prescribes medicine / tests &nbsp;→&nbsp; 3. Laboratory does your tests &nbsp;→&nbsp; 4. Reception makes your bill and prints an A4 receipt &nbsp;→&nbsp; 5. Pharmacy gives you your medicines. You can also come straight to the Laboratory or Pharmacy without a doctor — just give your name and phone at the counter.</p>
      </section>
    </div>
  );
}
