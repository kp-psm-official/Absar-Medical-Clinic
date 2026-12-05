import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { pkr } from "@/lib/utils";
import { b2DisplayUrl } from "@/lib/b2";
import { getDepartmentStatus, getDepartmentStatuses, isBookable } from "@/lib/departments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Doctors & Founder Profile",
  description:
    "Profile of Dr. Syed Absaar Ali, General Physician and Founder of Absar Medical Clinic in Rustam, District Mardan, and active clinic doctors.",
};

export default async function DoctorsPage() {
  const [doctors, settings] = await Promise.all([
    prisma.doctor.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.clinicSetting.findMany(),
  ]);

  const statuses = getDepartmentStatuses(settings);
  const availableDoctors = doctors.filter((d) => isBookable(getDepartmentStatus(d.department, statuses)));

  return (
    <div className="space-y-10 py-4">
      <div className="border-b border-slate-200 pb-6 space-y-2 max-w-3xl">
        <Link href="/" className="text-xs font-bold text-amc-green hover:underline">
          &larr; Back to Home
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-amc-navy">
          Doctors &amp; Clinical Leadership
        </h1>
        <p className="text-slate-600 text-base">
          Verified physician credentials and active consultation availability at Absar Medical Clinic, Rustam.
        </p>
      </div>

      {/* Founder Profile */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amc-light text-amc-green">
              Founder &amp; General Physician
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">
              Dr. Syed Absaar Ali
            </h2>
            <p className="text-sm font-semibold text-slate-700">
              General Physician &middot; Absar Medical Clinic, Shereen Khan Chowk, Rustam, District Mardan
            </p>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Dr. Syed Absaar Ali founded Absar Medical Clinic (inaugurated 18 October 2026) to provide accessible primary medical consultations and coordinated diagnostic and pharmacy care for families across Tehsil Rustam.
            </p>
          </div>
          <div className="bg-amc-surface border border-slate-200 rounded-xl p-5 md:w-80 space-y-2.5 text-sm shrink-0">
            <h3 className="font-bold text-amc-navy">Verified Background</h3>
            <ul className="space-y-2 text-slate-700">
              <li>
                <span className="font-semibold text-amc-navy block">Role</span>
                General Physician &amp; Clinic Founder
              </li>
              <li>
                <span className="font-semibold text-amc-navy block">Prior Clinical Training</span>
                Former House Physician at MH / CMH Rawalpindi
              </li>
              <li>
                <span className="font-semibold text-amc-navy block">Recognition</span>
                Best Doctor Award recipient (awarding organization pending formal verification)
              </li>
              <li>
                <span className="font-semibold text-amc-navy block">Qualification</span>
                Exact MBBS/MD registration details verified directly at the clinic
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Active Database Doctors */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-amc-navy">Active Clinic Roster</h2>
            <p className="text-sm text-slate-600">
              Doctors currently enabled for appointments in the clinic management system.
            </p>
          </div>
          <Link href="/appointments" className="bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
            Book an Appointment
          </Link>
        </div>

        {availableDoctors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
            No active physicians are currently listed in the online booking roster. Please call Reception for today&apos;s consultation schedule.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {availableDoctors.map((d) => {
              const photo = d.photoUrl ? b2DisplayUrl(d.photoUrl) : "";
              return (
                <div key={d.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  {photo ? (
                    <Image
                      src={photo}
                      alt={d.name}
                      width={400}
                      height={260}
                      className="w-full h-52 object-cover"
                      unoptimized={photo.startsWith("/api/photo")}
                    />
                  ) : (
                    <div className="w-full h-36 bg-amc-light flex items-center justify-center font-display text-3xl font-bold text-amc-green">
                      {d.name.replace(/^Dr\.?\s+/i, "").slice(0, 1)}
                    </div>
                  )}
                  <div className="p-5 space-y-2 flex-1 flex flex-col">
                    <h3 className="font-bold text-lg text-amc-navy">{d.name}</h3>
                    <p className="text-sm font-semibold text-amc-green">{d.department}</p>
                    {d.qualification && <p className="text-xs text-slate-500">{d.qualification}</p>}
                    {d.about && <p className="text-sm text-slate-600 leading-relaxed flex-1">{d.about}</p>}
                    <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-sm font-bold text-amc-navy">Fee: {pkr(d.fee)}</span>
                      <Link
                        href={`/appointments?doctorId=${d.id}`}
                        className="text-sm font-bold text-amc-green hover:underline"
                      >
                        Book Slot &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
