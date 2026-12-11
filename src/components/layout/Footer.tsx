import Link from 'next/link'
import { BookOpen, Mail, MapPin, Phone, Send } from 'lucide-react'
import NewsletterForm from './NewsletterForm'

/* Brand glyphs — lucide no longer ships trademarked logos. */
function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M14 9h3V5.5h-3c-2.2 0-4 1.8-4 4V12H7v3.5h3V22h3.5v-6.5H17l.5-3.5h-4V9.5c0-.3.2-.5.5-.5Z" />
    </svg>
  )
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15.2V8.8l5.2 3.2-5.2 3.2Z" />
    </svg>
  )
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6.5 0h3.8v1.7h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.5 4.78 5.75V21h-4v-5.65c0-1.35-.03-3.08-1.9-3.08-1.9 0-2.2 1.47-2.2 2.98V21h-4V9Z" />
    </svg>
  )
}

const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="relative mt-0 overflow-hidden bg-[#070b16] text-slate-400">
      <div className="h-1 w-full bg-gradient-to-r from-brand-600 via-accent-600 to-cyan-400" />
      <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-accent-600/15 blur-3xl" />

      {/* Newsletter */}
      <div className="relative border-b border-white/5">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-md">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-200">
                <Send className="h-3.5 w-3.5" /> Stay in the loop
              </p>
              <h3 className="mt-3 text-xl font-bold tracking-tight text-white sm:text-2xl">
                New courses, exam tips and notices — straight to your inbox.
              </h3>
              <p className="mt-1.5 text-sm text-slate-400">
                Join students who never miss an update from the coaching center.
              </p>
            </div>
            <NewsletterForm />
          </div>
        </div>
      </div>

      {/* Links */}
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-8">
          <div>
            <Link href="/" className="group flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-white shadow-lg shadow-brand-900/40 transition-transform duration-300 group-hover:-translate-y-0.5">
                <BookOpen className="h-6 w-6" strokeWidth={2.2} />
              </span>
              <span>
                <span className="block text-lg font-extrabold tracking-tight text-white">
                  PECC <span className="bg-gradient-to-r from-brand-300 to-cyan-300 bg-clip-text text-transparent">LMS</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Learn • Practice • Excel
                </span>
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-400">
              A modern learning platform built for polytechnic coaching centers — courses, video
              lessons and student progress in one calm, focused workspace.
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              <Social href="#" label="Facebook"><FacebookIcon className="h-4 w-4" /></Social>
              <Social href="#" label="YouTube"><YoutubeIcon className="h-4 w-4" /></Social>
              <Social href="#" label="LinkedIn"><LinkedinIcon className="h-4 w-4" /></Social>
              <Social href="mailto:polytechniceducationcc@gmail.com" label="Email"><Mail className="h-4 w-4" /></Social>
            </div>
          </div>

          <FooterColumn title="Platform">
            <FooterLink href="/">Home</FooterLink>
            <FooterLink href="/courses">Courses</FooterLink>
            <FooterLink href="/features">Features</FooterLink>
            <FooterLink href="/about">About us</FooterLink>
            <FooterLink href="/dashboard">Dashboard</FooterLink>
          </FooterColumn>

          <FooterColumn title="Support">
            <FooterLink href="/login">Sign in</FooterLink>
            <FooterLink href="/register">Create account</FooterLink>
            <FooterLink href="/forgot-password">Reset password</FooterLink>
            <FooterLink href="#">Help center</FooterLink>
            <FooterLink href="#">Privacy policy</FooterLink>
          </FooterColumn>

          <FooterColumn title="Contact">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-brand-300">
                <Mail className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-wide text-slate-500">Email</span>
                <a href="mailto:polytechniceducationcc@gmail.com" className="break-all text-sm text-slate-300 transition hover:text-white">
                  polytechniceducationcc@gmail.com
                </a>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-emerald-300">
                <Phone className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-wide text-slate-500">Phone</span>
                <a href="tel:+8801401431745" className="text-sm text-slate-300 transition hover:text-white">
                  +880 1401-431745
                </a>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-violet-300">
                <MapPin className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[11px] uppercase tracking-wide text-slate-500">Location</span>
                <span className="text-sm text-slate-300">Mymensingh Sadar, Bangladesh</span>
              </span>
            </li>
          </FooterColumn>
        </div>
      </div>

      <div className="relative border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p className="text-xs text-slate-500">
            © {currentYear} <span className="font-semibold text-slate-300">Polytechnic Education Coaching Center</span>. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="#" className="text-xs text-slate-500 transition hover:text-slate-300">Terms</Link>
            <Link href="#" className="text-xs text-slate-500 transition hover:text-slate-300">Privacy</Link>
            <Link href="#" className="text-xs text-slate-500 transition hover:text-slate-300">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white">
        <span className="h-px w-5 bg-gradient-to-r from-brand-400 to-transparent" />
        {title}
      </h4>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="group inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <span className="h-px w-0 rounded-full bg-brand-400 transition-all duration-300 group-hover:w-3" />
        {children}
      </Link>
    </li>
  )
}

function Social({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const isExternal = href.startsWith('http')
  return (
    <a
      href={href}
      aria-label={label}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 transition hover:-translate-y-0.5 hover:border-brand-400/40 hover:bg-brand-500/15 hover:text-white"
    >
      {children}
    </a>
  )
}
