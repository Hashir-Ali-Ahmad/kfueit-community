"use client";

import { ArrowLeft, Shield, Lock, FileText, Scale } from "lucide-react";
import { useRouter } from "next/navigation";

export default function TermsAndPrivacyPage() {
  const router = useRouter();

  return (
    <div className="bg-slate-50 min-h-screen pt-24">
     

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-12  space-y-16">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-slate-900 tracking-tight">
            Terms & Privacy
          </h1>
          <p className="text-sm sm:text-lg text-slate-500 max-w-2xl mx-auto">
            Please read these terms carefully before using the KFUEIT Community Platform.
          </p>
        </div>

        {/* Navigation/Table of Contents - Optional visually, but we'll just stack them nicely */}

        {/* Terms of Service Section */}
        <section className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8 sm:p-12 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
                <FileText size={24} />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Terms of Service</h2>
            </div>
            <p className="text-slate-500">Last updated: 15/{new Date().getMonth()}/{new Date().getUTCFullYear()}</p>
          </div>
          
          <div className="p-8 sm:p-12 space-y-8 text-slate-700 leading-relaxed">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                1. Acceptance of Terms
              </h3>
              <p>
                By accessing and using the KFUEIT Community Platform, you accept and agree to be bound by the terms and provision of this agreement. In addition, when using this websites particular services, you shall be subject to any posted guidelines or rules applicable to such services.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                2. User Conduct
              </h3>
              <p className="mb-4">
                You agree that you will not use the Service to post, transmit, or share content that:
              </p>
              <ul className="list-disc pl-6 space-y-2 marker:text-slate-400">
                <li>Is unlawful, harmful, threatening, abusive, harassing, tortious, defamatory, vulgar, obscene, libelous, or invasive of another&apos;s privacy.</li>
                <li>Contains hate speech or attacks on any group based on race, religion, gender, or sexual orientation.</li>
                <li>Violates any intellectual property rights of any party.</li>
                <li>Contains unsolicited or unauthorized advertising (&quot;spam&quot;).</li>
              </ul>
            </div>

             <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                3. Content Moderation
              </h3>
              <p>
                We reserve the right to remove or modify any content posted for any reason without explanation. Requests for content to be removed or modified will be undertaken only at our discretion. We reserve the right to take action against any account with the Service at any time.
              </p>
            </div>

             <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                4. Reporting Harassment
              </h3>
              <p>
                Our platform provides a dedicated secure channel for reporting harassment. All reports are handled with strict confidentiality and are visible only to authorized Super Administrators for investigation. Misuse of the reporting system may result in account suspension.
              </p>
            </div>
          </div>
        </section>

        {/* Privacy Policy Section */}
        <section className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
           <div className="p-8 sm:p-12 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-green-50 text-green-600 rounded-2xl">
                <Shield size={24} />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Privacy Policy</h2>
            </div>
            <p className="text-slate-500">Your privacy is important to us.</p>
          </div>

          <div className="p-8 sm:p-12 space-y-8 text-slate-700 leading-relaxed">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Lock size={18} className="text-slate-400" />
                Information Collection
              </h3>
              <p>
                We collect information you provide directly to us when you create an account, such as your name and email address (via Google Authentication). We also collect content you create, upload, or receive from others when using our services.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                 <Scale size={18} className="text-slate-400" />
                How We Use Information
              </h3>
              <p className="mb-4">
                We use the information we collect to:
              </p>
              <ul className="list-disc pl-6 space-y-2 marker:text-slate-400">
                <li>Provide, maintain, and improve our services.</li>
                <li>Process your requests and send you related information.</li>
                <li>Monitor and analyze trends, usage, and activities in connection with our services.</li>
                <li>Detect, investigate, and prevent illegal activities and protect the rights and property of KFUEIT Community.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                Cookies
              </h3>
              <p>
                We use cookies and similar technologies to help us understand how you use our services and improve your experience. You can set your browser to not accept cookies, but this may limit your ability to use the Services.
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="text-center pb-12">
            <p className="text-slate-400 text-sm">
                &copy; {new Date().getFullYear()} KFUEIT Community. All rights reserved.
            </p>
        </div>
      </div>
    </div>
  );
}
