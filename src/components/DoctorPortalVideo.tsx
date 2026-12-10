"use client";

import { useState } from "react";

// Doctor Sahab & Muhtaram video stage, for the Doctor Portal only.
// Autoplay, muted, loop, fixed 16:9 aspect ratio, responsive width.
// Shows a short message if the video cannot be loaded.
const VIDEO_SRC =
  "/api/video?key=amc%2Fphotos%2Fvideos%2Fkochoo-pochoo-doctor-portal-upload.mp4";

export default function DoctorPortalVideo() {
  const [failed, setFailed] = useState(false);

  return (
    <section className="bg-white rounded-xl shadow overflow-hidden">
      <div className="p-4 sm:p-5 pb-0">
        <h2 className="font-extrabold text-lg text-amc-navy">Doctor Sahab &amp; Muhtaram</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Watch how a complete clinic visit works at Absar Medical Clinic — from consultation to prescription.
        </p>
      </div>
      <div className="p-4 sm:p-5 pt-3">
        {failed ? (
          <div className="w-full max-w-5xl mx-auto aspect-video rounded-lg bg-slate-100 flex items-center justify-center p-4 text-center text-sm text-slate-600">
            The Doctor Sahab &amp; Muhtaram video could not be loaded right now. Please check your
            connection and refresh the page.
          </div>
        ) : (
          <video
            className="w-full max-w-5xl mx-auto aspect-video rounded-lg bg-slate-900"
            src={VIDEO_SRC}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            onError={() => setFailed(true)}
          >
            Your browser does not support the video. Please use a modern browser to watch the
            Doctor Sahab &amp; Muhtaram consultation video.
          </video>
        )}
        <p className="text-xs text-slate-500 mt-2 text-center">
          Doctor Sahab (doctor) &amp; Muhtaram (patient) — a complete clinic visit, from check-in to
          prescription.
        </p>
      </div>
    </section>
  );
}
