import Link from 'next/link'
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react'

const values = [
  {
    title: 'Quality education',
    desc: 'Every polytechnic student deserves access to well-structured, high-quality learning content and expert guidance.',
    icon: GraduationCap,
    tone: 'from-brand-500 to-brand-700',
    soft: 'bg-brand-50 text-brand-600',
  },
  {
    title: 'Simple & accessible',
    desc: 'The platform is designed to be intuitive — no complex setup, no learning curve. Start learning from day one.',
    icon: Sparkles,
    tone: 'from-violet-500 to-purple-700',
    soft: 'bg-violet-50 text-violet-600',
  },
  {
    title: 'Always improving',
    desc: 'New features and improvements ship continuously, shaped by feedback from real coaching centers and students.',
    icon: TrendingUp,
    tone: 'from-emerald-500 to-teal-700',
    soft: 'bg-emerald-50 text-emerald-600',
  },
]

const timeline = [
  { year: '2024', title: 'Idea born', desc: 'Identified the need for a modern LMS tailored for polytechnic coaching centers in Bangladesh.', icon: Lightbulb },
  { year: '2024', title: 'Development started', desc: 'Built the core platform with Next.js, MongoDB and modern web technologies.', icon: BookOpen },
  { year: '2025', title: 'Beta launch', desc: 'Launched beta with course management, video lectures and student enrollment.', icon: Rocket },
  { year: '2025', title: 'Full release', desc: 'Released with notifications, assignments, admin dashboard and email verification.', icon: Sparkles },
]

const team = [
  {
    name: 'MD MAHFUZUL HAQUE',
    role: 'Founder & Lead Developer',
    desc: 'Full-stack developer passionate about building tools that make education accessible.',
    avatar: 'M',
    color: 'from-brand-500 to-brand-700',
    link: 'https://mdmahfuzulhaque3140.vercel.app',
  },
  {
    name: 'Technical Team',
    role: 'Development & Design',
    desc: 'A dedicated team building and maintaining the platform with modern technologies.',
    avatar: 'T',
    color: 'from-violet-500 to-purple-700',
  },
  {
    name: 'Student Community',
    role: 'Feedback & Testing',
    desc: 'Active students who help us improve the platform with real-world feedback.',
    avatar: 'S',
    color: 'from-emerald-500 to-teal-700',
  },
]

const stats = [
  { value: '500+', label: 'Students', icon: Users },
  { value: '50+', label: 'Courses', icon: BookOpen },
  { value: '200+', label: 'Video lessons', icon: GraduationCap },
  { value: '99.9%', label: 'Uptime', icon: TrendingUp },
]

export default function AboutPage() {
  return (
    <div className="pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-80 w-80 rounded-full bg-accent-600/25 blur-3xl" />

        <div className="container-page relative py-16 text-center sm:py-24">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
            <HeartHandshake className="h-3.5 w-3.5" /> About PECC
          </span>
          <h1 className="mx-auto mt-5 max-w-4xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Empowering polytechnic{' '}
            <span className="bg-gradient-to-r from-brand-300 via-cyan-300 to-violet-300 bg-clip-text text-transparent">education</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            We are building a modern learning management system designed specifically for polytechnic coaching centers in
            Bangladesh — helping teachers teach better and students learn smarter.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="btn-primary w-full sm:w-auto">
              Get started free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/courses"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/10 sm:w-auto"
            >
              <BookOpen className="h-4 w-4" /> Explore courses
            </Link>
          </div>
        </div>
      </section>

      {/* Mission & vision */}
      <section className="container-page py-14 sm:py-20">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[
            {
              title: 'Our mission',
              icon: Target,
              tone: 'from-brand-500 to-brand-700',
              text: 'To make quality polytechnic education accessible and manageable through technology. We provide tools that simplify course delivery, student tracking and coaching center operations — so teachers can focus on what matters most: teaching.',
            },
            {
              title: 'Our vision',
              icon: Lightbulb,
              tone: 'from-violet-500 to-purple-700',
              text: 'To become the go-to digital platform for polytechnic coaching centers across Bangladesh, enabling thousands of students to access structured learning, video lessons and organized academic content from anywhere.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="card-surface p-6 transition hover:shadow-card sm:p-8">
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${item.tone}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-slate-900 sm:text-xl">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-slate-100 bg-white/60 py-14 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">Our values</span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">What drives us</h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {values.map((value) => {
              const Icon = value.icon
              return (
                <div key={value.title} className="card-surface group p-6 text-center transition hover:-translate-y-0.5 hover:shadow-card">
                  <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl transition group-hover:scale-105 ${value.soft}`}>
                    <Icon className="h-7 w-7" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{value.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="container-page py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-600">Our journey</span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">How we got here</h2>
        </div>
        <div className="relative mx-auto mt-10 max-w-3xl">
          <div className="absolute left-5 top-0 h-full w-px bg-gradient-to-b from-brand-300 via-violet-300 to-emerald-300 sm:left-1/2" />
          <div className="space-y-6">
            {timeline.map((item, i) => {
              const Icon = item.icon
              return (
                <div key={`${item.year}-${item.title}`} className={`relative flex gap-4 sm:w-1/2 ${i % 2 === 0 ? 'sm:ml-auto sm:pl-8' : 'sm:mr-auto sm:flex-row-reverse sm:pr-8'}`}>
                  <span className={`absolute left-5 top-5 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white bg-brand-500 shadow sm:left-0 ${i % 2 === 0 ? 'sm:left-0' : 'sm:left-full'}`} />
                  <div className="card-surface ml-10 flex-1 p-5 sm:ml-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">{item.year}</span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="border-y border-slate-100 bg-white/60 py-14 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600">Our team</span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">The people behind the platform</h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {team.map((member) => (
              <div key={member.name} className="card-surface flex h-full flex-col p-6 text-center transition hover:-translate-y-0.5 hover:shadow-card">
                <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br text-xl font-bold text-white shadow-lg ${member.color}`}>
                  {member.avatar}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{member.name}</h3>
                <p className="mt-0.5 text-xs font-bold text-brand-600">{member.role}</p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{member.desc}</p>
                {member.link && (
                  <a
                    href={member.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary mt-4 w-full"
                  >
                    Contact <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="container-page py-14 sm:py-20">
        <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-card sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-50" />
          <h2 className="relative text-center text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Platform at a glance
          </h2>
          <div className="relative mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon
              return (
                <div key={stat.label} className="text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">{stat.value}</div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-500">{stat.label}</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page">
        <div className="relative overflow-hidden rounded-2xl bg-slate-950 p-8 text-center text-white sm:rounded-3xl sm:p-14">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Join our growing community</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300 sm:text-base">
              Be part of the future of polytechnic education in Bangladesh.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register" className="btn-primary w-full sm:w-auto">
                Get started free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 sm:w-auto"
              >
                Explore courses
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
