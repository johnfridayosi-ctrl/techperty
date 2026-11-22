"use client";

import { Link } from "wouter";

export default function Privacy() {
  return (
    <main className="min-h-screen bg-[#f6f8fc] px-6 py-12 text-[#0a1830]">
      <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm md:p-12">
        <Link href="/" className="text-sm font-bold text-[#e75c10]">← Techperty</Link>
        <p className="mt-10 text-xs font-extrabold tracking-[0.2em] text-[#e75c10]">LEGAL</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-3 text-sm text-slate-500">Effective date: September 29, 2026</p>
        <div className="prose prose-slate mt-10 max-w-none">
          <p>Techperty (“Techperty”, “we”, “us”, or “our”) provides a technology and business learning community through our website and Android application.</p>
          <h2>Information we collect</h2>
          <p>We may collect account details supplied through sign-in, including name, email address, profile information, learning progress, community activity, reward activity, class registrations, and membership or opportunity transaction references.</p>
          <h2>How we use information</h2>
          <p>We use information to authenticate members, provide courses and community features, track progress and rewards, administer classes and opportunities, process membership payments through Paystack, prevent abuse, and improve the service.</p>
          <h2>Payments</h2>
          <p>Payment card details are handled by Paystack. Rox does not store full card numbers or security codes. Paystack may process data under its own privacy policy and terms.</p>
          <h2>Storage and security</h2>
          <p>We use managed database and file-storage services and apply reasonable technical and organizational safeguards. No internet service can guarantee absolute security.</p>
          <h2>Sharing</h2>
          <p>We share information only with service providers needed to operate the platform, payment processors when you initiate a payment, and authorities when legally required. We do not sell personal information.</p>
          <h2>Retention and deletion</h2>
          <p>We retain information while your account is active or as needed for legitimate business, security, accounting, and legal purposes. To request account deletion or data access, contact support using the email listed in the Google Play listing.</p>
          <h2>Children</h2>
          <p>Rox is intended for adults and is not directed to children under 13.</p>
          <h2>Changes</h2>
          <p>We may update this policy as the service changes. The effective date above will be updated when material changes are published.</p>
          <h2>Contact</h2>
          <p>For privacy questions, account deletion, or data requests, email <a href="mailto:roxcomm@roxtech.org">roxcomm@roxtech.org</a>.</p>
        </div>
      </div>
    </main>
  );
}
