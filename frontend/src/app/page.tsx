import Link from 'next/link';
import AuthRedirect from '@/components/auth/AuthRedirect';

/* ────────────────────────────────────────────────────────────────────────────
   Home / Landing Page  (Server Component - no 'use client')
   ──────────────────────────────────────────────────────────────────────────── */

const features = [
  {
    title: 'Forums & Discussions',
    description:
      'Connect with fellow dads in topic-based forums. Share experiences, ask questions, and find support from those who truly understand.',
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
      </svg>
    ),
  },
  {
    title: 'Support Groups',
    description:
      'Join private groups tailored to your journey - new dads, single dads, stay-at-home dads, and more. You are never alone in this.',
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
      </svg>
    ),
  },
  {
    title: 'Expert Articles',
    description:
      'Curated articles from parenting experts, paediatricians, and experienced fathers covering everything from newborn care to teenage years.',
    icon: (
      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
  },
];

const stats = [
  { label: 'Active Dads', value: '12,000+' },
  { label: 'Forum Posts', value: '85,000+' },
  { label: 'Support Groups', value: '350+' },
  { label: 'Expert Articles', value: '1,200+' },
];

const testimonials = [
  {
    quote:
      'DiaperDad was a lifeline when my first child was born. The advice from experienced dads helped me through sleepless nights and gave me confidence I never expected.',
    name: 'Rajesh K.',
    role: 'Father of two, member since 2024',
  },
  {
    quote:
      'As a single dad, I felt isolated. This community showed me I was not alone. The single-dad support group changed my perspective entirely.',
    name: 'Amit S.',
    role: 'Single dad, member since 2023',
  },
  {
    quote:
      'The expert articles on child nutrition and the forum discussions about work-life balance helped me become a better, more present father.',
    name: 'Vikram P.',
    role: 'Stay-at-home dad, member since 2024',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-night-800">
      {/* Redirect authenticated users to dashboard */}
      <AuthRedirect />

      {/* ── Hero Section ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-dad-50 via-white to-gold-50 dark:from-night-900 dark:via-night-900 dark:to-night-800" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-dad-200/30 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-gold-200/20 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 bg-dad-100 dark:bg-violet-900/30 text-dad-700 dark:text-violet-300 rounded-full px-4 py-1.5 text-sm font-medium mb-8">
            <span className="h-2 w-2 rounded-full bg-sage-500 animate-pulse" />
            A safe space for every father
          </div>

          <h1 className="text-5xl md:text-7xl font-heading font-extrabold text-gray-900 dark:text-gray-100 tracking-tight leading-tight">
            Welcome to{' '}
            <span className="bg-gradient-to-r from-dad-600 to-dad-400 bg-clip-text text-transparent">
              DiaperDad
            </span>
          </h1>

          <p className="mt-6 text-lg md:text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
            The community built for fathers, by fathers. Share your journey, find support,
            and grow alongside thousands of dads who understand what you are going through.
          </p>

          <div className="mt-10 flex items-center justify-center">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 bg-dad-600 dark:bg-violet-600 hover:bg-dad-700 dark:hover:bg-violet-700 text-white font-semibold px-8 py-4 rounded-xl transition-all duration-200 shadow-lg shadow-dad-600/25 hover:shadow-xl hover:shadow-dad-600/30 hover:-translate-y-0.5"
            >
              Join Now
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features Section ────────────────────────────────────────── */}
      <section className="py-24 bg-white dark:bg-night-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-gray-900 dark:text-gray-100">
              Everything a dad needs, in one place
            </h2>
            <p className="mt-4 text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
              From late-night questions to milestone celebrations, DiaperDad is your go-to community.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative bg-gradient-to-b from-gray-50 to-white dark:from-night-700 dark:to-night-800 rounded-2xl border border-gray-100 dark:border-night-600 p-8 transition-all duration-300 hover:shadow-card-hover hover:-translate-y-1"
              >
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-xl bg-dad-100 dark:bg-violet-900/30 text-dad-600 dark:text-violet-400 mb-6 group-hover:bg-dad-600 dark:group-hover:bg-violet-600 group-hover:text-white transition-colors duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-heading font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats Section ───────────────────────────────────────────── */}
      <section className="py-20 bg-gradient-to-r from-dad-700 via-dad-800 to-dad-900 dark:from-violet-800 dark:via-violet-900 dark:to-night-950">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-white">
              Join thousands of dads
            </h2>
            <p className="mt-3 text-dad-200 text-lg">
              A growing community of fathers supporting each other every day.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-4xl md:text-5xl font-heading font-extrabold text-white mb-2">
                  {stat.value}
                </div>
                <div className="text-dad-200 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials Section ────────────────────────────────────── */}
      <section className="py-24 bg-warm-50 dark:bg-night-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-gray-900 dark:text-gray-100">
              What dads are saying
            </h2>
            <p className="mt-4 text-lg text-gray-500 dark:text-gray-400">
              Real stories from real fathers in our community.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="bg-white dark:bg-night-800 rounded-2xl border border-gray-100 dark:border-night-600 p-8 shadow-card hover:shadow-card-hover transition-shadow duration-300"
              >
                {/* Quote mark */}
                <svg className="h-8 w-8 text-dad-300 mb-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10H14.017zM0 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151C7.546 6.068 5.983 8.789 5.983 11H10v10H0z" />
                </svg>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-6">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="border-t border-gray-100 dark:border-night-600 pt-4">
                  <div className="font-semibold text-gray-900 dark:text-gray-100">{t.name}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer CTA ──────────────────────────────────────────────── */}
      <section className="py-24 bg-gradient-to-br from-dad-600 via-dad-700 to-dad-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-6">
            Ready to join?
          </h2>
          <p className="text-dad-100 text-lg md:text-xl mb-10 leading-relaxed">
            Fatherhood is better together. Sign up today and connect with a community
            that has your back every step of the way.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-white dark:bg-night-800 text-dad-700 dark:text-violet-300 font-bold px-10 py-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-lg"
          >
            Create Your Free Account
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-dad-500 to-dad-700 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">DD</span>
                </div>
                <span className="text-lg font-heading font-bold text-white">
                  DiaperDad
                </span>
              </div>
              <p className="text-sm leading-relaxed">
                A safe, supportive community for fathers at every stage of their journey.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Community</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/forums" className="hover:text-white transition-colors">Forums</Link></li>
                <li><Link href="/groups" className="hover:text-white transition-colors">Support Groups</Link></li>
                <li><Link href="/events" className="hover:text-white transition-colors">Events</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Resources</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/articles" className="hover:text-white transition-colors">Articles</Link></li>
                <li><Link href="/reviews" className="hover:text-white transition-colors">Product Reviews</Link></li>
                <li><Link href="/guidelines" className="hover:text-white transition-colors">Guidelines</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Account</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
                <li><Link href="/signup" className="hover:text-white transition-colors">Create Account</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-sm text-center">
            &copy; {new Date().getFullYear()} DiaperDad. All rights reserved. Built with care for fathers everywhere.
          </div>
        </div>
      </footer>
    </div>
  );
}
