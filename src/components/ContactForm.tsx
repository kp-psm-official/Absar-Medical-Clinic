"use client";

import { useState } from "react";

// Footer inquiry form. Submits locally with immediate confirmation and
// direct clinic phone fallback while mail delivery is not configured.
export default function ContactForm({ phone = "0315-8306218" }: { phone?: string }) {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="rounded-xl bg-white/10 border border-emerald-400/30 p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <svg className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-sm font-bold text-white">Message noted</p>
            <p className="text-xs text-white/80 mt-1 leading-relaxed">
              Thank you for reaching out. For urgent medical questions or same-day appointments, please call Reception directly at{" "}
              <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="text-emerald-300 font-semibold underline">
                {phone}
              </a>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="text-xs font-semibold text-emerald-300 hover:text-white transition"
        >
          Send another message &rarr;
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      className="space-y-2.5"
    >
      <div>
        <label htmlFor="contact-name" className="sr-only">Your full name</label>
        <input
          id="contact-name"
          required
          name="name"
          placeholder="Your full name *"
          className="w-full rounded-lg px-3.5 py-2.5 text-sm text-amc-navy bg-white/95 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amc-green"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label htmlFor="contact-phone" className="sr-only">Mobile number</label>
          <input
            id="contact-phone"
            required
            name="mobile"
            placeholder="Mobile number *"
            className="w-full rounded-lg px-3.5 py-2.5 text-sm text-amc-navy bg-white/95 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amc-green"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="sr-only">Email address</label>
          <input
            id="contact-email"
            type="email"
            name="email"
            placeholder="Email (optional)"
            className="w-full rounded-lg px-3.5 py-2.5 text-sm text-amc-navy bg-white/95 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amc-green"
          />
        </div>
      </div>
      <div>
        <label htmlFor="contact-message" className="sr-only">Your message</label>
        <textarea
          id="contact-message"
          required
          name="message"
          placeholder="How can our clinic help you?"
          rows={3}
          className="w-full rounded-lg px-3.5 py-2.5 text-sm text-amc-navy bg-white/95 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amc-green resize-none"
        />
      </div>
      <button
        type="submit"
        className="w-full bg-amc-green text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-amc-dark transition shadow-sm"
      >
        Send Inquiry
      </button>
    </form>
  );
}
