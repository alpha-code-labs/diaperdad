import Link from 'next/link';

/* ────────────────────────────────────────────────────────────────────────────
   Community Guidelines Page (Server Component - no 'use client')
   ──────────────────────────────────────────────────────────────────────────── */

export default function GuidelinesPage() {
  return (
    <div className="min-h-screen bg-warm-50 dark:bg-night-900">
      {/* Hero */}
      <div className="bg-gradient-to-r from-dad-700 via-dad-800 to-dad-900 dark:from-violet-800 dark:via-violet-900 dark:to-night-950 text-white">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <div className="inline-flex items-center gap-2.5 mb-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-white/20 flex items-center justify-center">
                <span className="text-white font-bold text-lg">DD</span>
              </div>
              <span className="text-xl font-heading font-bold text-white">
                DiaperDad
              </span>
            </Link>
          </div>
          <h1 className="text-3xl md:text-4xl font-heading font-bold mb-4">
            Community Guidelines
          </h1>
          <p className="text-dad-200 text-lg max-w-2xl mx-auto">
            DiaperDad is built on mutual respect and genuine support. These guidelines
            help us maintain a welcoming environment for every father.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-night-800 rounded-2xl shadow-card border border-gray-100 dark:border-night-600 overflow-hidden">
          {/* Table of Contents */}
          <div className="border-b border-gray-100 dark:border-night-600 p-6 md:p-8 bg-gray-50 dark:bg-night-700">
            <h2 className="text-lg font-heading font-semibold text-gray-900 dark:text-gray-100 mb-4">
              On this page
            </h2>
            <nav className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { id: 'welcome', label: '1. Welcome' },
                { id: 'code-of-conduct', label: '2. Code of Conduct' },
                { id: 'posting-rules', label: '3. Posting Rules' },
                { id: 'moderation-policy', label: '4. Moderation Policy' },
                { id: 'anonymous-posting', label: '5. Anonymous Posting' },
                { id: 'reporting', label: '6. Reporting' },
                { id: 'contact', label: '7. Contact Us' },
              ].map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="text-sm text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 hover:underline transition-colors py-1"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          {/* Sections */}
          <div className="p-6 md:p-8 space-y-12">
            {/* 1. Welcome */}
            <section id="welcome">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  1
                </span>
                Welcome
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  Welcome to DiaperDad -- the community built for fathers, by fathers. Whether
                  you are a new dad overwhelmed by sleepless nights, an experienced father
                  looking to give back, or somewhere in between, you belong here.
                </p>
                <p>
                  Our mission is to create a safe, supportive, and judgement-free space where
                  dads can share their experiences, seek advice, celebrate milestones, and
                  navigate the challenges of fatherhood together.
                </p>
                <p>
                  These guidelines exist to protect that mission. Please take a moment to
                  read them carefully. By using DiaperDad, you agree to follow these guidelines
                  at all times.
                </p>
              </div>
            </section>

            {/* 2. Code of Conduct */}
            <section id="code-of-conduct">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  2
                </span>
                Code of Conduct
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  Every member of DiaperDad is expected to uphold the following principles:
                </p>
                <ul className="space-y-3 ml-1">
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 mt-1 h-5 w-5 rounded-full bg-sage-100 flex items-center justify-center">
                      <svg className="h-3 w-3 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                    <span>
                      <strong className="text-gray-900 dark:text-gray-100">Be Respectful.</strong> Treat every
                      member the way you would want to be treated. Disagreements are natural,
                      but personal attacks, insults, and name-calling are never acceptable.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 mt-1 h-5 w-5 rounded-full bg-sage-100 flex items-center justify-center">
                      <svg className="h-3 w-3 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                    <span>
                      <strong className="text-gray-900 dark:text-gray-100">Be Supportive.</strong> Fatherhood is
                      a journey with ups and downs. Encourage fellow dads, offer constructive
                      advice, and celebrate their wins.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 mt-1 h-5 w-5 rounded-full bg-sage-100 flex items-center justify-center">
                      <svg className="h-3 w-3 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                    <span>
                      <strong className="text-gray-900 dark:text-gray-100">Be Inclusive.</strong> DiaperDad welcomes
                      fathers of all backgrounds, cultures, family structures, and parenting
                      styles. Discrimination of any kind will not be tolerated.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 mt-1 h-5 w-5 rounded-full bg-sage-100 flex items-center justify-center">
                      <svg className="h-3 w-3 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                    <span>
                      <strong className="text-gray-900 dark:text-gray-100">Be Honest.</strong> Share your genuine
                      experiences. Do not impersonate others or misrepresent your situation
                      to gain sympathy or attention.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 mt-1 h-5 w-5 rounded-full bg-sage-100 flex items-center justify-center">
                      <svg className="h-3 w-3 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                    <span>
                      <strong className="text-gray-900 dark:text-gray-100">Protect Privacy.</strong> Never share
                      another member&apos;s personal information without their explicit consent.
                      This includes real names, photos of children, locations, and contact details.
                    </span>
                  </li>
                </ul>
              </div>
            </section>

            {/* 3. Posting Rules */}
            <section id="posting-rules">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  3
                </span>
                Posting Rules
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  To keep discussions productive and welcoming, please follow these posting
                  guidelines:
                </p>

                <div className="bg-gray-50 dark:bg-night-700 rounded-xl p-5 space-y-3">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">Do:</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <span className="text-sage-500 mt-0.5">+</span>
                      Post in the appropriate forum category
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-sage-500 mt-0.5">+</span>
                      Use clear, descriptive titles for your posts
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-sage-500 mt-0.5">+</span>
                      Search before posting to avoid duplicate topics
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-sage-500 mt-0.5">+</span>
                      Add trigger warnings when discussing sensitive topics
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-sage-500 mt-0.5">+</span>
                      Give credit when sharing content from other sources
                    </li>
                  </ul>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-5 space-y-3">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">Do Not:</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <span className="text-alert-500 mt-0.5">-</span>
                      Post spam, advertisements, or self-promotional content
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-alert-500 mt-0.5">-</span>
                      Share explicit, violent, or illegal content
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-alert-500 mt-0.5">-</span>
                      Engage in harassment, bullying, or targeted attacks
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-alert-500 mt-0.5">-</span>
                      Post medical advice disguised as professional guidance (always recommend
                      consulting a doctor)
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-alert-500 mt-0.5">-</span>
                      Create multiple accounts to circumvent bans or manipulate votes
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 4. Moderation Policy */}
            <section id="moderation-policy">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  4
                </span>
                Moderation Policy
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  Our moderation team works to keep DiaperDad safe and constructive. Here is how
                  we handle violations:
                </p>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-gold-200 bg-gold-50 dark:bg-gold-900/30 p-4">
                    <div className="font-semibold text-gold-800 mb-1">First Offence</div>
                    <p className="text-sm text-gold-700 dark:text-gold-300">
                      A friendly warning via direct message explaining the violation and how
                      to correct it.
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="font-semibold text-amber-800 mb-1">Second Offence</div>
                    <p className="text-sm text-amber-700">
                      A temporary suspension (7 days) from posting and commenting. Read-only
                      access remains.
                    </p>
                  </div>
                  <div className="rounded-xl border border-alert-200 bg-alert-50 dark:bg-alert-900/30 p-4">
                    <div className="font-semibold text-alert-800 mb-1">Third Offence</div>
                    <p className="text-sm text-alert-700">
                      Permanent ban from the community. Appeals can be submitted via email
                      within 30 days.
                    </p>
                  </div>
                </div>

                <p>
                  Severe violations -- such as sharing illegal content, doxxing, or threats of
                  violence -- may result in immediate permanent removal without prior warnings.
                </p>
                <p>
                  Moderator decisions can be appealed by contacting our support team. We review
                  all appeals within 72 hours.
                </p>
              </div>
            </section>

            {/* 5. Anonymous Posting */}
            <section id="anonymous-posting">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  5
                </span>
                Anonymous Posting
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  We understand that some topics are deeply personal and sensitive. DiaperDad
                  offers an anonymous posting feature for times when you need support but
                  are not ready to share your identity.
                </p>
                <div className="bg-dad-50 dark:bg-violet-900/30 rounded-xl p-5 border border-dad-100 dark:border-violet-500/30">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">How Anonymous Posting Works:</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <span className="text-dad-500 mt-0.5">&bull;</span>
                      Your display name is replaced with &quot;Anonymous Dad&quot;
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-dad-500 mt-0.5">&bull;</span>
                      Your profile and avatar are hidden from other users
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-dad-500 mt-0.5">&bull;</span>
                      Moderators can still see your identity to enforce community rules
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-dad-500 mt-0.5">&bull;</span>
                      Anonymous posts must still comply with all other posting rules
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-dad-500 mt-0.5">&bull;</span>
                      Abuse of the anonymous feature will result in its removal from your
                      account
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 6. Reporting */}
            <section id="reporting">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  6
                </span>
                Reporting
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  If you see content that violates these guidelines, please report it
                  immediately. Reporting is anonymous and helps us maintain a safe community.
                </p>

                <div className="bg-gray-50 dark:bg-night-700 rounded-xl p-5">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">How to Report:</h3>
                  <ol className="space-y-2 text-sm list-decimal list-inside">
                    <li>
                      Click the three-dot menu (...) on any post or comment
                    </li>
                    <li>
                      Select &quot;Report&quot; from the options
                    </li>
                    <li>
                      Choose the reason that best fits the violation
                    </li>
                    <li>
                      Optionally add details to help our moderators understand the situation
                    </li>
                    <li>
                      Submit your report -- our team will review it within 24 hours
                    </li>
                  </ol>
                </div>

                <p>
                  <strong className="text-gray-900 dark:text-gray-100">Important:</strong> Do not engage with
                  the offending content. Do not reply to trolls or escalate the situation.
                  Simply report and let our moderation team handle it.
                </p>
                <p>
                  False or malicious reporting will be treated as a guideline violation.
                </p>
              </div>
            </section>

            {/* 7. Contact */}
            <section id="contact">
              <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 text-sm font-bold">
                  7
                </span>
                Contact Us
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  Have questions about these guidelines? Need to report something that cannot
                  be handled through the in-app reporting system? Want to appeal a moderation
                  decision? We are here to help.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 p-5">
                    <div className="flex items-center gap-3 mb-2">
                      <svg className="h-5 w-5 text-dad-600 dark:text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                      </svg>
                      <div className="font-semibold text-gray-900 dark:text-gray-100">Email</div>
                    </div>
                    <p className="text-sm">
                      <a href="mailto:support@diaperdad.com" className="text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 underline">
                        support@diaperdad.com
                      </a>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      We aim to respond within 24-48 hours.
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 dark:border-night-600 bg-white dark:bg-night-800 p-5">
                    <div className="flex items-center gap-3 mb-2">
                      <svg className="h-5 w-5 text-dad-600 dark:text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                      </svg>
                      <div className="font-semibold text-gray-900 dark:text-gray-100">Urgent Safety Concerns</div>
                    </div>
                    <p className="text-sm">
                      <a href="mailto:safety@diaperdad.com" className="text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 underline">
                        safety@diaperdad.com
                      </a>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      For immediate safety threats. Reviewed within 4 hours.
                    </p>
                  </div>
                </div>

                <p className="text-sm text-gray-500 italic">
                  If you or someone you know is in immediate danger, please contact your
                  local emergency services immediately.
                </p>
              </div>
            </section>
          </div>

          {/* Last Updated */}
          <div className="border-t border-gray-100 dark:border-night-600 p-6 md:p-8 bg-gray-50 dark:bg-night-700 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Last updated: February 2026. These guidelines may be updated periodically.
              Members will be notified of significant changes.
            </p>
            <div className="mt-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-dad-600 dark:text-violet-400 hover:text-dad-700 dark:hover:text-violet-300 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </svg>
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
