import Link from "next/link";
import { ContactForm } from "@/components/contact-form";

export const metadata = {
  title: "Contact us — DomiComp AI",
  description: "Get in touch with the DomiComp AI team",
};

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-slate-700">
      <h1 className="mb-2 text-3xl font-bold text-slate-900">Contact us</h1>
      <p className="mb-10 text-sm text-slate-500">
        Questions about DomiComp AI, pricing, or partnerships? Send us a note and we&rsquo;ll reply within one business day.
        You can also email{" "}
        <a href="mailto:contact@domicomp-ai.com" className="text-green-700 underline">contact@domicomp-ai.com</a>.
      </p>
      <ContactForm />
      <p className="mt-10 text-xs text-slate-400">
        Need help with your account? See <Link href="/support" className="underline">Support</Link>.
      </p>
    </main>
  );
}
