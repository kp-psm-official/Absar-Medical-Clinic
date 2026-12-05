"use client";
import { useState } from "react";

// Short contact form in the footer. There is no mail backend yet, so
// the form confirms the message locally and asks the visitor to call
// the clinic as well.
export default function ContactForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      className="space-y-2"
    >
      <input required name="name" placeholder="Your name" className="w-full rounded-lg px-3 py-2 text-sm text-amc-navy bg-white/95" />
      <input required type="email" name="email" placeholder="Your email" className="w-full rounded-lg px-3 py-2 text-sm text-amc-navy bg-white/95" />
      <input name="mobile" placeholder="Your mobile" className="w-full rounded-lg px-3 py-2 text-sm text-amc-navy bg-white/95" />
      <textarea required name="message" placeholder="Your message" rows={3} className="w-full rounded-lg px-3 py-2 text-sm text-amc-navy bg-white/95" />
      <button type="submit" className="w-full bg-amc-green text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-amc-dark transition">
        Send Message
      </button>
      {sent && <p className="text-xs text-emerald-300">Thank you — your message has been noted. Please also call the clinic if it is urgent.</p>}
    </form>
  );
}
