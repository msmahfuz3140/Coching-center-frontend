import Link from 'next/link'
import {
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  GraduationCap,
  Layers,
  Lock,
  MonitorSmartphone,
  PlayCircle,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
  Zap,
} from 'lucide-react'

const stats = [
  { value: '500+', label: 'Active students', icon: Users },
  { value: '50+', label: 'Expert courses', icon: BookOpen },
  { value: '20+', label: 'Expert teachers', icon: GraduationCap },
  { value: '95%', label: 'Success rate', icon: Award },
]

const features = [
  {
    title: 'Structured courses',
    desc: 'A clean catalog organised by category, semester and subject so students always know what to study next.',
    icon: Layers,
    tone: 'from-brand-500 to-brand-700',
  },
  {
    title: 'Video lessons',
    desc: 'HD lessons organised into subject folders, with resume-watching and mobile-first playback.',
    icon: PlayCircle,
    tone: 'from-emerald-500 to-teal-600',
  },
  {
    title: 'Assignments & progress',
    desc: 'Track submissions, grades and course progress from one calm, focused dashboard.',
    icon: BarChart3,
    tone: 'from-violet-500 to-purple-700',
  },
  {
    title: 'Instant notices',
    desc: 'Priority-tagged announcements and real-time notifications keep every student in the loop.',
    icon: Bell,
    tone: 'from-amber-500 to-orange-600',
  },
  {
    title: 'Secure enrollment',
    desc: 'Admin-approved access for every course, with a complete request and review workflow.',
    icon: Lock,
    tone: 'from-rose-500 to-red-600',
  },
  {
    title: 'Works everywhere',
    desc: 'A responsive experience tuned for low-end phones, tablets, laptops and slow connections.',
    icon: MonitorSmartphone,
    tone: 'from-sky-500 to-cyan-600',
  },
]

const steps = [
  { title: 'Create your account', desc: 'Sign up in seconds with your email or username — no payment details required.' },
  { title: 'Enroll in courses', desc: 'Browse the catalog and send an enrollment request for the courses you need.' },
  { title: 'Watch video lessons', desc: 'Learn with structured, subject-wise HD lessons whenever it suits you.' },
  { title: 'Track your progress', desc: 'Follow your progress, assignments and notices from a single dashboard.' },
]

const testimonials = [
  {
    name: 'Rahim Ahmed',
    role: 'Diploma in CSE · 4th semester',
    text: 'The video lectures and assignments completely changed how I study. I scored my best marks yet this semester.',
    initials: 'RA',
    tone: 'from-brand-500 to-indigo-600',
  },
  {
    name: 'Fatima Khatun',
    role: 'Diploma in EEE · 6th semester',
    text: 'Teachers upload notes and videos regularly, and I can track everything easily. It feels like a real classroom.',
    initials: 'FK',
    tone: 'from-fuchsia-500 to-purple-600',
  },
  {
    name: 'Kamal Hossain',
    role: 'Diploma in Civil · 2nd semester',
    text: 'Notifications keep me updated about new assignments and notices. The dashboard is clean and easy to navigate.',
    initials: 'KH',
    tone: 'from-emerald-500 to-teal-600',
  },
]

const faqs = [
  { q: 'Is this platform free to use?', a: 'Yes. Students can create an account and access approved courses free of charge.' },
  { q: 'How do I enroll in a course?', a: 'Create an account, open the courses page and send an enrollment request. An admin reviews and approves it.' },
  { q: 'Can I watch videos on mobile?', a: 'Absolutely. The platform is fully responsive and optimised for phones, tablets and desktops.' },
  { q: 'How do I get notified about new content?', a: 'Use the bell icon in the navigation bar. You will receive updates for new videos, notices and enrollment decisions.' },
  { q: 'Who manages the courses?', a: 'Qualified polytechnic teachers manage courses, lessons and notices through the admin workspace.' },
]

export default function Home() {
  return (
    <div className="flex-1">
      {/* ── HERO ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#080d1a] text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -left-40 top-0 h-[28rem] w-[28rem] rounded-full bg-brand-600/30 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 top-24 h-[26rem] w-[26rem] rounded-full bg-accent-600/25 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl gap-14 px-4 pb-24 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:pb-32 lg:pt-20 lg:px-8">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Polytechnic education, reimagined
            </span>

            <h1 className="title-xl mt-6 text-4xl leading-[1.05] sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
              Learn smarter.
              <br />
              <span className="bg-gradient-to-r from-brand-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                Score higher.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              A premium learning workspace for polytechnic coaching centers — expert-led courses,
              video lessons and progress tracking, all in one place.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/register" className="btn-primary !px-6 !py-3.5 !text-[15px]">
                Start learning free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-[15px] font-semibold text-white backdrop-blur-sm transition hover:border-white/25 hover:bg-white/10"
              >
                <PlayCircle className="h-4 w-4" /> Explore courses
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-medium text-slate-400">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> No credit card needed
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-300" /> Admin-approved access
              </span>
              <span className="inline-flex items-center gap-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> 4.9 student rating
              </span>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative animate-fade-up lg:justify-self-end" style={{ animationDelay: '120ms' }}>
            <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-500/20 via-transparent to-accent-500/20 blur-2xl" />
            <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.06] p-3 shadow-2xl backdrop-blur-xl">
              <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Continue learning</p>
                    <h2 className="mt-1 text-lg font-extrabold tracking-tight">Diploma in CSE</h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white">
                      <PlayCircle className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">Data Structures — Lecture 08</p>
                      <p className="text-[10px] text-slate-400">Computer Science · 24 min</p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-brand-500 to-accent-500" />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-slate-400">
                    <span>68% complete</span>
                    <span>12 of 18 lessons</span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { label: 'Courses', value: '4' },
                    { label: 'Lessons', value: '36' },
                    { label: 'Streak', value: '12d' },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-100 p-2.5 text-center">
                      <p className="text-base font-extrabold">{item.value}</p>
                      <p className="text-[10px] font-medium text-slate-400">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-[11px] text-slate-300 backdrop-blur-sm">
                <span className="inline-flex items-center gap-2">
                  <Bell className="h-3.5 w-3.5 text-amber-300" /> New notice posted
                </span>
                <span className="text-slate-500">2m ago</span>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-xl sm:flex">
              <Target className="h-4 w-4 text-emerald-300" /> 95% success rate
            </div>
            <div className="absolute -right-4 top-10 hidden items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-xl sm:flex">
              <Zap className="h-4 w-4 text-amber-300" /> Fast & mobile-first
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ──────────────────────────────────────────── */}
      <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-100 bg-slate-100 shadow-card md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="group bg-white p-5 text-center transition-colors hover:bg-brand-50/40 sm:p-7">
              <stat.icon className="mx-auto h-5 w-5 text-brand-500 transition-transform group-hover:scale-110" />
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{stat.value}</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 sm:text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ───────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">Everything you need</span>
          <h2 className="title-xl mt-3 text-3xl text-slate-900 sm:text-4xl">
            One calm workspace for the whole journey
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-500 sm:text-base">
            Courses, lessons, notices and progress — designed to reduce noise and help students focus.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group card-surface relative overflow-hidden p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.tone} text-white shadow-md transition-transform duration-300 group-hover:scale-105`}>
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-base font-bold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ───────────────────────────────────── */}
      <section className="border-y border-slate-100 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-600">How it works</span>
            <h2 className="title-xl mt-3 text-3xl text-slate-900 sm:text-4xl">Start learning in four steps</h2>
          </div>

          <div className="relative mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="pointer-events-none absolute left-[12%] right-[12%] top-7 hidden h-px bg-gradient-to-r from-transparent via-brand-200 to-transparent lg:block" />
            {steps.map((step, index) => (
              <div key={step.title} className="relative">
                <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-100 bg-white text-lg font-extrabold text-brand-600 shadow-soft">
                  0{index + 1}
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHY US ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600">Why PECC</span>
            <h2 className="title-xl mt-3 text-3xl text-slate-900 sm:text-4xl">
              Built for real coaching centers, not generic templates
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
              Every screen is designed around the way polytechnic coaching actually works — approvals,
              subject folders, notices and students who often study from a phone.
            </p>

            <div className="mt-7 space-y-3.5">
              {[
                { title: 'Fast admin workflows', desc: 'Approve enrollments, manage users and publish courses in minutes.' },
                { title: 'Real-time updates', desc: 'Students get instant alerts for new lessons and notices.' },
                { title: 'Secure, approved access', desc: 'Only approved students can open locked course content.' },
                { title: 'Optimised for slow networks', desc: 'Lazy images, skeletons and lightweight pages keep things fast.' },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="text-sm text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-brand-100 via-white to-accent-100 blur-xl" />
            <div className="relative grid grid-cols-2 gap-4">
              {[
                { icon: Clock, label: 'Save hours every week', value: '4h+', tone: 'from-brand-500 to-brand-700' },
                { icon: BarChart3, label: 'Progress visibility', value: '100%', tone: 'from-emerald-500 to-teal-600' },
                { icon: Video, label: 'Lessons organised', value: 'Folders', tone: 'from-violet-500 to-purple-700' },
                { icon: MonitorSmartphone, label: 'Responsive design', value: 'All devices', tone: 'from-amber-500 to-orange-600' },
              ].map((card) => (
                <div key={card.label} className="card-surface p-5">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${card.tone} text-white`}>
                    <card.icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">{card.value}</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">{card.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ───────────────────────────────────── */}
      <section className="border-y border-slate-100 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">Student stories</span>
            <h2 className="title-xl mt-3 text-3xl text-slate-900 sm:text-4xl">Loved by students who use it every day</h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {testimonials.map((testimonial) => (
              <figure key={testimonial.name} className="card-surface flex h-full flex-col p-6">
                <Quote className="h-7 w-7 text-brand-200" />
                <div className="mt-3 flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-600">
                  “{testimonial.text}”
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${testimonial.tone} text-xs font-bold text-white`}>
                    {testimonial.initials}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{testimonial.name}</span>
                    <span className="block text-xs text-slate-400">{testimonial.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">FAQ</span>
          <h2 className="title-xl mt-3 text-3xl text-slate-900 sm:text-4xl">Questions, answered</h2>
        </div>

        <div className="mt-10 space-y-3">
          {faqs.map((faq) => (
            <details key={faq.q} className="group card-surface overflow-hidden p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 sm:text-base">
                {faq.q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition group-open:rotate-180 group-open:bg-brand-50 group-open:text-brand-600">
                  <ChevronDown className="h-4 w-4" />
                </span>
              </summary>
              <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-500">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#0b1220] px-6 py-14 text-center text-white sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
          <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-accent-600/25 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
              <Sparkles className="h-3.5 w-3.5" /> Your next semester starts here
            </span>
            <h2 className="title-xl mt-5 text-3xl sm:text-4xl md:text-5xl">Ready to learn with less stress?</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Join hundreds of polytechnic students using PECC LMS to study smarter and stay organised.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/register" className="btn-primary !px-6 !py-3.5 !text-[15px]">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-[15px] font-semibold text-white transition hover:border-white/25 hover:bg-white/10"
              >
                Browse courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
