import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Film,
  LayoutDashboard,
  LockKeyhole,
  MailCheck,
  Megaphone,
  MonitorSmartphone,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react'

const coreFeatures = [
  {
    title: 'Admin dashboard',
    desc: 'A powerful control center to manage users, courses, enrollments and notices. View analytics and monitor platform activity at a glance.',
    tone: 'from-brand-500 to-brand-700',
    icon: LayoutDashboard,
  },
  {
    title: 'Course management',
    desc: 'Create courses with titles, descriptions, fees and thumbnails. Organize video lectures into structured subject folders.',
    tone: 'from-violet-500 to-purple-700',
    icon: BookOpen,
  },
  {
    title: 'Video lectures',
    desc: 'Publish HD YouTube lessons with free previews. Students watch anytime on any device with a clean, distraction-free player.',
    tone: 'from-rose-500 to-red-600',
    icon: Film,
  },
  {
    title: 'Assignments & syllabus',
    desc: 'Build chapter-by-chapter syllabuses with topics and durations so students always know what to study next.',
    tone: 'from-emerald-500 to-teal-700',
    icon: ClipboardList,
  },
  {
    title: 'Enrollment control',
    desc: 'Approve or reject enrollment requests so only authorized students get access to protected course content.',
    tone: 'from-amber-500 to-orange-600',
    icon: UserPlus,
  },
  {
    title: 'Notice board',
    desc: 'Post priority announcements that instantly reach students — exams, schedules and important updates.',
    tone: 'from-cyan-500 to-blue-600',
    icon: Megaphone,
  },
]

const extraFeatures = [
  { title: 'Real-time notifications', desc: 'Instant bell alerts for new content and updates.', icon: BellRing, soft: 'bg-rose-50 text-rose-600' },
  { title: 'Profile management', desc: 'Update profile photo, name and account details.', icon: UserCog, soft: 'bg-brand-50 text-brand-600' },
  { title: 'Email verification', desc: 'OTP-based email verification for secure signup.', icon: MailCheck, soft: 'bg-emerald-50 text-emerald-600' },
  { title: 'Responsive design', desc: 'Works perfectly on phones, tablets and desktops.', icon: MonitorSmartphone, soft: 'bg-violet-50 text-violet-600' },
  { title: 'Progress tracking', desc: 'Visual progress indicators for every course.', icon: CheckCircle2, soft: 'bg-amber-50 text-amber-600' },
  { title: 'Secure authentication', desc: 'Password hashing and sessions with Better Auth.', icon: LockKeyhole, soft: 'bg-slate-100 text-slate-600' },
  { title: 'Cloud image storage', desc: 'Profile photos and thumbnails stored on Cloudinary.', icon: Cloud, soft: 'bg-cyan-50 text-cyan-600' },
  { title: 'Role-based access', desc: 'Separate admin and student workspaces.', icon: ShieldCheck, soft: 'bg-rose-50 text-rose-600' },
]

const comparisons = [
  { feature: 'Course management', us: true, others: true },
  { feature: 'Video lectures', us: true, others: false },
  { feature: 'Real-time notifications', us: true, others: false },
  { feature: 'Student enrollment control', us: true, others: false },
  { feature: 'Assignment system', us: true, others: true },
  { feature: 'Admin dashboard', us: true, others: true },
  { feature: 'Email OTP verification', us: true, others: false },
  { feature: 'Mobile responsive', us: true, others: false },
  { feature: 'Free to use', us: true, others: false },
]

function ComparisonCell({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
      <CheckCircle2 className="h-4 w-4" />
    </span>
  ) : (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-rose-400">
      <XCircle className="h-4 w-4" />
    </span>
  )
}

export default function FeaturesPage() {
  return (
    <div className="pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-80 w-80 rounded-full bg-accent-600/25 blur-3xl" />

        <div className="container-page relative py-16 text-center sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
            <BadgeCheck className="h-3.5 w-3.5" /> Platform features
          </span>
          <h1 className="mx-auto mt-5 max-w-4xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Everything you need to{' '}
            <span className="bg-gradient-to-r from-brand-300 via-cyan-300 to-violet-300 bg-clip-text text-transparent">teach & learn</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            All the tools polytechnic coaching centers need — from course management and video lectures to enrollment control
            and progress tracking.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-primary w-full sm:w-auto">
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/courses"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/10 sm:w-auto"
            >
              <BookOpen className="h-4 w-4" /> Browse courses
            </Link>
          </div>
        </div>
      </section>

      {/* Core features */}
      <section className="container-page py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">Core features</span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Powerful tools for coaching centers
          </h2>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {coreFeatures.map((feature) => {
            const Icon = feature.icon
            return (
              <div key={feature.title} className="card-surface group p-6 transition hover:-translate-y-0.5 hover:shadow-card">
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-105 ${feature.tone}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Extra features */}
      <section className="border-y border-slate-100 bg-white/60 py-14 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-600">And more</span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Built-in extras that make a difference
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {extraFeatures.map((feature) => {
              const Icon = feature.icon
              return (
                <div key={feature.title} className="card-surface group p-5 transition hover:-translate-y-0.5 hover:shadow-card">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl transition group-hover:scale-105 ${feature.soft}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 text-sm font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{feature.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="container-page py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-rose-600">Comparison</span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">How we compare</h2>
          <p className="mt-2 text-sm text-slate-500">See what sets us apart from traditional coaching management tools.</p>
        </div>

        <div className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card">
          <div className="grid grid-cols-[1.6fr_1fr_1fr] items-center bg-slate-50 text-xs font-bold sm:text-sm">
            <div className="px-4 py-3.5 text-slate-600 sm:px-6">Feature</div>
            <div className="px-2 py-3.5 text-center text-brand-600">Our platform</div>
            <div className="px-2 py-3.5 text-center text-slate-400">Others</div>
          </div>
          {comparisons.map((row, i) => (
            <div
              key={row.feature}
              className={`grid grid-cols-[1.6fr_1fr_1fr] items-center text-xs transition-colors hover:bg-brand-50/40 sm:text-sm ${
                i !== comparisons.length - 1 ? 'border-b border-slate-100' : ''
              }`}
            >
              <div className="px-4 py-3.5 font-medium text-slate-700 sm:px-6">{row.feature}</div>
              <div className="flex justify-center px-2 py-3.5">
                <ComparisonCell enabled={row.us} />
              </div>
              <div className="flex justify-center px-2 py-3.5">
                <ComparisonCell enabled={row.others} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page">
        <div className="relative overflow-hidden rounded-2xl bg-slate-950 p-8 text-center text-white sm:rounded-3xl sm:p-14">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ready to try these features?</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300 sm:text-base">
              Create your free account and explore everything the platform offers.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register" className="btn-primary w-full sm:w-auto">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 sm:w-auto"
              >
                <Users className="h-4 w-4" /> Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
