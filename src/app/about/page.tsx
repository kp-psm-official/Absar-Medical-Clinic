import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { b2DisplayUrl } from "@/lib/b2";
import { getDepartmentStatuses } from "@/lib/departments";

export const dynamic = "force-dynamic";

const SITE_URL = "https://absar-medical-clinic.vercel.app";

export const metadata: Metadata = {
  title: "About Us | Absar Medical Clinic (AMC), Rustam Mardan",
  description:
    "Discover Absar Medical Clinic, founded by Dr. Syed Absaar Ali at Shereen Khan Chowk, Rustam, Mardan. Learn about our history, mission, vision, and commitment to community healthcare.",
  alternates: {
    canonical: SITE_URL + "/about",
  },
  openGraph: {
    title: "About Us | Absar Medical Clinic (AMC), Rustam Mardan",
    description:
      "Discover Absar Medical Clinic, founded by Dr. Syed Absaar Ali at Shereen Khan Chowk, Rustam, Mardan. Learn about our history, mission, vision, and commitment to community healthcare.",
    url: SITE_URL + "/about",
    siteName: "Absar Medical Clinic (AMC)",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "About Us | Absar Medical Clinic (AMC), Rustam Mardan",
    description:
      "Discover Absar Medical Clinic, founded by Dr. Syed Absaar Ali at Shereen Khan Chowk, Rustam, Mardan. Learn about our history, mission, vision, and commitment to community healthcare.",
  },
};

// Dedicated About Us page for Absar Medical Clinic (AMC).
// The full About content lives here only — the homepage keeps a short
// preview with a "Learn More" link to this page, so the story is never
// duplicated. Every fact is as supplied by the clinic; nothing here is
// invented. No doctor portrait is shown: no real portrait photograph
// of Dr. Syed Absaar Ali has been supplied, and no artificial or
// unrelated doctor photo is ever used.
export default async function AboutPage() {
  const settings = await prisma.clinicSetting.findMany();
  const get = (k: string, d: string) => settings.find((s) => s.key === k)?.value || d;
  const phone = get("clinicPhone", "0315-8306218");
  const telHref = `tel:${phone.replace(/[^+\d]/g, "")}`;
  const address = get("clinicAddress", "Rustam, Mardan, Khyber Pakhtunkhwa");
  const timings = get("clinicTimings", "9:00 AM – 6:00 PM, Monday to Saturday");
  const heroPhoto = b2DisplayUrl(
    get(
      "homepagePhotoUrl",
      "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80"
    )
  );
  const statuses = getDepartmentStatuses(settings);

  const fullBleed = "relative left-1/2 w-screen -translate-x-1/2";
  const inner = "max-w-6xl mx-auto px-4";

  const values = [
    {
      title: "Compassion",
      text: "Treating every patient with kindness and understanding.",
      icon: (
        <path d="M10 16.5l-1.6-1.5C4.9 11.9 3 9.9 3 7.5 3 5.3 4.8 3.5 7 3.5c1.4 0 2.4.7 3 1.7.6-1 1.6-1.7 3-1.7 2.2 0 4 1.8 4 4 0 2.4-1.9 4.4-5.4 7.5L10 16.5z" />
      ),
    },
    {
      title: "Professionalism",
      text: "Maintaining responsible medical practices.",
      icon: (
        <path d="M10 2a4 4 0 014 4v2h2.5a.5.5 0 01.5.5v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a.5.5 0 01.5-.5H6V6a4 4 0 014-4zm0 2a2 2 0 00-2 2v2h4V6a2 2 0 00-2-2z" />
      ),
    },
    {
      title: "Accessibility",
      text: "Supporting access to essential healthcare.",
      icon: (
        <path d="M10 2a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm-4.5 4.5h9a.5.5 0 01.5.5v1.5a.5.5 0 01-.5.5H13v6.5a1 1 0 01-2 0V12H9v3.5a1 1 0 01-2 0V9H5a.5.5 0 01-.5-.5V7A.5.5 0 015.5 6.5z" />
      ),
    },
    {
      title: "Integrity",
      text: "Promoting honesty, transparency, and trust.",
      icon: (
        <path d="M10 1.8l6.5 2.4v5.3c0 4.3-2.8 7.6-6.5 8.7-3.7-1.1-6.5-4.4-6.5-8.7V4.2L10 1.8zm-1.2 7.2l-1.6 1.6L10 13.4l4.8-4.8-1.6-1.6L10 10.2 8.8 9z" />
      ),
    },
    {
      title: "Community",
      text: "Remaining committed to the health and well-being of local people.",
      icon: (
        <path d="M7 4a2.5 2.5 0 110 5 2.5 2.5 0 010-5zm6 0a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM3.5 13.5c0-2 1.6-3.5 3.5-3.5s3.5 1.5 3.5 3.5V16h-7v-2.5zm6.5 0c0-.6-.1-1.2-.4-1.7.6-.5 1.4-.8 2.4-.8 1.9 0 3.5 1.5 3.5 3.5V16H10v-2.5z" />
      ),
    },
  ];

  const services = [
    {
      name: "General Medical Consultation",
      text: "General medical consultations and primary healthcare services.",
      status: statuses["General Medicine"] || "ACTIVE",
      bookable: true,
    },
    {
      name: "Laboratory",
      text: "Diagnostic laboratory services to support medical assessment and patient care.",
      status: statuses["Diagnostic Laboratory"] || "ACTIVE",
      bookable: false,
    },
    {
      name: "Pharmacy",
      text: "An in-house pharmacy providing access to available medicines.",
      status: statuses["In-House Pharmacy"] || "ACTIVE",
      bookable: false,
    },
  ];
  const gynStatus = statuses["Gynecology"] || "COMING_SOON";

  const statusBadge = (status: string) =>
    status === "ACTIVE" ? (
      <span className="inline-block text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
        Available
      </span>
    ) : status === "COMING_SOON" ? (
      <span className="inline-block text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
        COMING SOON
      </span>
    ) : (
      <span className="inline-block text-xs font-bold text-slate-700 bg-slate-200 px-2.5 py-1 rounded-full">
        Temporarily Unavailable
      </span>
    );

  return (
    <div className="-mt-5 sm:-mt-6">
      {/* ---------- Hero ---------- */}
      <section className={`${fullBleed} bg-[#F7FAF8] border-b border-slate-200`}>
        <div className={`${inner} py-10 sm:py-14 md:py-16`}>
          <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-slate-600 mb-4">
            <Link href="/" className="hover:text-amc-dark hover:underline">
              Home
            </Link>
            <span aria-hidden="true" className="mx-2 text-slate-400">/</span>
            <span aria-current="page" className="font-semibold text-amc-navy">
              About Us
            </span>
          </nav>
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <p className="text-xs sm:text-sm font-bold tracking-[0.18em] text-amc-dark">
                ABOUT ABSAR MEDICAL CLINIC
              </p>
              <h1 className="font-display text-3xl sm:text-4xl md:text-[44px] font-bold text-amc-navy leading-tight">
                Committed to Your Health. Dedicated to Our Community.
              </h1>
              <p className="text-slate-700 text-base sm:text-lg leading-relaxed max-w-xl">
                At Absar Medical Clinic, we believe quality healthcare begins with compassion,
                professionalism, and a commitment to serving people.
              </p>
              <p className="text-sm font-semibold text-amc-navy">
                Shereen Khan Chowk, Rustam, Mardan
              </p>
              <p className="text-sm text-slate-600">
                {timings} &middot;{" "}
                <a href={telHref} className="font-bold text-amc-dark hover:underline">
                  {phone}
                </a>
              </p>
            </div>
            <div className="lg:col-span-5">
              <Image
                src={heroPhoto}
                alt="Absar Medical Clinic shopfront at Shereen Khan Chowk, Rustam, Mardan"
                width={579}
                height={434}
                unoptimized
                className="w-full h-auto object-contain rounded-xl border border-slate-200 bg-white shadow-card"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Our Story ---------- */}
      <section className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} grid lg:grid-cols-2 gap-8 lg:gap-12 items-center`}>
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">Our Story</h2>
            <p className="text-slate-700 leading-relaxed">
              Absar Medical Clinic (AMC) is a community-focused healthcare facility located at
              Shereen Khan Chowk, Rustam, District Mardan, Khyber Pakhtunkhwa, Pakistan.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Founded by Dr. Syed Absaar Ali, AMC was established with the vision of improving
              access to medical consultations and essential healthcare services for the people of
              Tehsil Rustam and surrounding communities.
            </p>
            <p className="text-slate-700 leading-relaxed">
              The clinic was officially inaugurated on 18 October 2026. The inauguration
              ceremony was covered by Rustam News Network and featured a ribbon-cutting
              ceremony, traditional garlanding, and community prayers.
            </p>
            <p className="text-slate-700 leading-relaxed">
              AMC represents a commitment to professional medical care, patient dignity,
              compassion, and accessible healthcare.
            </p>
          </div>
          <div>
            <Image
              src={heroPhoto}
              alt="Absar Medical Clinic, Rustam, Mardan — the clinic building"
              width={579}
              height={434}
              unoptimized
              className="w-full h-auto object-contain rounded-xl border border-slate-200 bg-slate-50 shadow-card"
              loading="lazy"
            />
            <p className="text-xs text-slate-500 mt-2 text-center">
              Absar Medical Clinic, Shereen Khan Chowk, Rustam, Mardan
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Meet Our Founder ---------- */}
      <section id="doctor" className={`${fullBleed} bg-amc-light py-10 sm:py-14 border-b border-slate-200 scroll-mt-24`}>
        <div className={`${inner}`}>
          <p className="text-xs sm:text-sm font-bold tracking-[0.18em] text-amc-dark">MEET OUR FOUNDER</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy mt-2">
            Meet Our Founder
          </h2>
          <div className="mt-6 bg-white border border-slate-200 rounded-xl shadow-card p-6 sm:p-8 max-w-3xl">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-amc-navy">
              Dr. Syed Absaar Ali
            </h3>
            <p className="text-sm font-semibold text-amc-dark mt-1">General Physician</p>
            <p className="text-slate-700 leading-relaxed mt-4">
              Dr. Syed Absaar Ali is the founder of Absar Medical Clinic. With a commitment to
              medical service and community welfare, he established AMC to contribute to
              accessible healthcare for the people of Rustam and surrounding areas.
            </p>
            <h4 className="font-bold text-amc-navy mt-5 mb-2 text-sm">Professional background</h4>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
              <li>Qualification: MBBS/MD &ndash; General Physician.</li>
              <li>Former House Physician at MH/CMH Rawalpindi.</li>
              <li>Best Doctor Award.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Mission & Vision ---------- */}
      <section className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} grid md:grid-cols-2 gap-6`}>
          <article className="border border-slate-200 rounded-xl p-6 sm:p-8 bg-white shadow-card">
            <div className="w-11 h-11 rounded-full bg-amc-light text-amc-dark flex items-center justify-center mb-4">
              <svg className="w-6 h-6" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M10 16.5l-1.6-1.5C4.9 11.9 3 9.9 3 7.5 3 5.3 4.8 3.5 7 3.5c1.4 0 2.4.7 3 1.7.6-1 1.6-1.7 3-1.7 2.2 0 4 1.8 4 4 0 2.4-1.9 4.4-5.4 7.5L10 16.5z" />
              </svg>
            </div>
            <h2 className="font-display text-2xl font-bold text-amc-navy">Our Mission</h2>
            <p className="text-slate-700 leading-relaxed mt-3">
              To provide accessible, responsible, and compassionate healthcare while treating
              every patient with dignity, respect, and professional care.
            </p>
          </article>
          <article className="border border-slate-200 rounded-xl p-6 sm:p-8 bg-white shadow-card">
            <div className="w-11 h-11 rounded-full bg-amc-light text-amc-dark flex items-center justify-center mb-4">
              <svg className="w-6 h-6" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 2a6 6 0 110 12 6 6 0 010-12zm0 2.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" />
              </svg>
            </div>
            <h2 className="font-display text-2xl font-bold text-amc-navy">Our Vision</h2>
            <p className="text-slate-700 leading-relaxed mt-3">
              To contribute to a healthier community by improving access to essential medical
              services and supporting affordable healthcare for individuals and families,
              particularly those from underprivileged backgrounds.
            </p>
          </article>
        </div>
      </section>

      {/* ---------- Core Values ---------- */}
      <section className={`${fullBleed} bg-[#F7FAF8] py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner}`}>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">What Guides Us</h2>
          <p className="text-slate-600 mt-2 max-w-2xl">
            Five values shape how we treat every patient who walks through our door.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
            {values.map((v) => (
              <article
                key={v.title}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-card"
              >
                <div className="w-10 h-10 rounded-full bg-amc-light text-amc-dark flex items-center justify-center mb-3">
                  <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    {v.icon}
                  </svg>
                </div>
                <h3 className="font-bold text-amc-navy">{v.title}</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">{v.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Healthcare Services ---------- */}
      <section className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner}`}>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">
            Healthcare Services
          </h2>
          <p className="text-slate-600 mt-2 max-w-2xl">
            The services below are the ones currently available at Absar Medical Clinic.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            {services.map((s) => (
              <article
                key={s.name}
                className="border border-slate-200 rounded-xl p-5 shadow-card flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-amc-navy">{s.name}</h3>
                  {statusBadge(s.status)}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{s.text}</p>
                {s.status === "ACTIVE" && s.bookable && (
                  <Link
                    href="/appointments"
                    className="text-sm font-bold text-amc-dark hover:underline mt-auto pt-2"
                  >
                    Book an Appointment &rarr;
                  </Link>
                )}
              </article>
            ))}
            <article className="border border-amber-200 bg-amber-50 rounded-xl p-5 shadow-card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-amc-navy">Gynecology</h3>
                {statusBadge(gynStatus)}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Absar Medical Clinic is preparing to introduce dedicated gynecology services to
                support women&rsquo;s healthcare needs in Tehsil Rustam and surrounding
                communities. Further details regarding specialist availability and appointment
                scheduling will be announced soon.
              </p>
              {gynStatus === "ACTIVE" && (
                <Link
                  href="/appointments"
                  className="text-sm font-bold text-amc-dark hover:underline mt-auto pt-2"
                >
                  Book an Appointment &rarr;
                </Link>
              )}
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Inauguration ---------- */}
      <section className={`${fullBleed} bg-amc-navy py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner}`}>
          <p className="text-xs sm:text-sm font-bold tracking-[0.18em] text-emerald-300">
            18 OCTOBER 2026
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-2">
            A New Chapter in Community Healthcare
          </h2>
          <p className="text-white/85 leading-relaxed mt-4 max-w-3xl">
            The inauguration of Absar Medical Clinic marked an important milestone in the
            clinic&rsquo;s commitment to serving the people of Tehsil Rustam. The ceremony
            brought together community members to celebrate the opening and offer prayers for
            the clinic&rsquo;s success.
          </p>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            {[
              "Official inauguration",
              "Ribbon-cutting ceremony",
              "Traditional garlanding",
              "Community prayers",
            ].map((item, i) => (
              <li
                key={item}
                className="border border-white/20 rounded-xl p-5 bg-white/5"
              >
                <span className="inline-block w-8 h-8 rounded-full bg-amc-green text-white font-bold text-sm flex items-center justify-center">
                  {i + 1}
                </span>
                <p className="font-semibold text-white mt-3">{item}</p>
              </li>
            ))}
          </ol>
          <p className="text-white/70 text-sm mt-6">
            Coverage by Rustam News Network.
          </p>
        </div>
      </section>

      {/* ---------- Community Commitment ---------- */}
      <section className={`${fullBleed} bg-white py-10 sm:py-14 border-b border-slate-200`}>
        <div className={`${inner} max-w-3xl`}>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">
            Growing Together with Our Community
          </h2>
          <p className="text-slate-700 leading-relaxed mt-4">
            The establishment of Absar Medical Clinic has received a warm response from
            residents of Tehsil Rustam. Community members have shared congratulations,
            appreciation, and prayers for Dr. Syed Absaar Ali.
          </p>
          <p className="text-slate-700 leading-relaxed mt-3">
            Their encouragement reflects a shared hope for accessible and affordable
            healthcare, particularly for underprivileged families and deserving patients.
          </p>
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className={`${fullBleed} bg-amc-light py-10 sm:py-14`}>
        <div className={`${inner} text-center max-w-2xl`}>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-amc-navy">
            Your Health, Our Priority.
          </h2>
          <p className="text-slate-700 leading-relaxed mt-3">
            At Absar Medical Clinic, we remain committed to serving our community with
            compassion, responsibility, and dedication.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
            <Link
              href="/appointments"
              className="bg-amc-green text-white px-6 py-3 rounded-lg font-bold text-center hover:bg-amc-dark transition"
            >
              Book an Appointment
            </Link>
            <Link
              href="/#contact"
              className="border border-slate-300 bg-white text-amc-navy px-6 py-3 rounded-lg font-bold text-center hover:bg-slate-50 transition"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
