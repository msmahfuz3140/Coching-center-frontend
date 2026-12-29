'use client'

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'
import { getSessionShared } from '@/lib/sessionClient'
import { fetchEnrollments, EnrollmentAuthError } from '@/lib/enrollmentClient'
import {
  getNotificationsState,
  subscribeNotifications,
} from '@/lib/notificationsClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import StatCard from '@/components/ui/StatCard'
import Avatar from '@/components/ui/Avatar'
import { Skeleton, SkeletonStats } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import { PROFILE_IMAGE_UPDATED_EVENT } from '@/lib/authEvents'
import { compressProfileImage } from '@/lib/imageCompress'
import {
  BadgeCheck,
  Bell,
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardList,
  Compass,
  Crown,
  GraduationCap,
  Info,
  KeyRound,
  Loader2,
  Mail,
  Megaphone,
  Pencil,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  X,
} from 'lucide-react'

type SessionUser = {
  id: string
  name?: string | null
  email?: string
  username?: string | null
  role?: string
  createdAt?: string | Date
  image?: string | null
  emailVerified?: boolean
}

type EnrollmentStats = {
  enrolledCount: number
  completedCount: number
  pendingCount: number
}

type AdminStats = {
  totalUsers: number
  totalCourses: number
  totalEnrollments: number
  pendingEnrollments: number
}

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editUsername, setEditUsername] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [enrollmentStats, setEnrollmentStats] = useState<EnrollmentStats>({
    enrolledCount: 0,
    completedCount: 0,
    pendingCount: 0,
  })
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  // Notification data comes from the shared polling store, so this page does
  // not fire its own extra request.
  const { notifications: recentNotifications, unreadCount: unreadNotifications } =
    useSyncExternalStore(
      subscribeNotifications,
      getNotificationsState,
      getNotificationsState
    )
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSavingPassword, setIsSavingPassword] = useState(false)
  const [isHoveringAvatar, setIsHoveringAvatar] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const lastUploadedImageRef = useRef<string | null>(null)

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    // Skip re-uploading the exact same file (same name/size/modified time).
    const fingerprint = `${file.name}:${file.size}:${file.lastModified}`
    if (fingerprint === lastUploadedImageRef.current) {
      toast.success('That profile picture is already uploaded.')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setIsUploadingImage(true)
    try {
      // Compress/resize to 300x300 WebP in the browser before uploading.
      const optimized = await compressProfileImage(file)
      const formData = new FormData()
      formData.append('file', optimized)
      const res = await fetch('/api/upload/profile', { method: 'POST', body: formData })
      const data = await res.json().catch(() => ({} as { error?: string; imageUrl?: string }))

      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Upload failed. Please try again.')
      }

      const { error: updateError } = await authClient.updateUser({ image: data.imageUrl })
      if (updateError) throw new Error(updateError.message || 'Failed to update user profile image')

      lastUploadedImageRef.current = fingerprint
      setUser((prev) => (prev ? { ...prev, image: data.imageUrl } : prev))
      toast.success('Profile picture updated!')
      window.dispatchEvent(new Event(PROFILE_IMAGE_UPDATED_EVENT))
      router.refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }
        setUser(data.user as SessionUser)
        setEditName((data.user as SessionUser).name || '')
        setEditUsername((data.user as SessionUser).username || '')

        const role = (data.user as SessionUser).role
        if (role === 'ADMIN') {
          const res = await fetch('/api/admin/stats')
          const d = await res.json()
          if (d.success) setAdminStats(d.stats)
        } else {
          const enrollments = (await fetchEnrollments()) as { status: string }[]
          setEnrollmentStats({
            enrolledCount: enrollments.filter((e) => e.status === 'APPROVED').length,
            completedCount: enrollments.filter((e) => e.status === 'COMPLETED').length,
            pendingCount: enrollments.filter((e) => e.status === 'PENDING').length,
          })
        }
      } catch (err) {
        if (err instanceof EnrollmentAuthError && err.status === 401) {
          router.push('/login')
          return
        }
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }
    init()
  }, [router])

  const createdAtLabel = (() => {
    if (!user?.createdAt) return 'N/A'
    const d = typeof user.createdAt === 'string' ? new Date(user.createdAt) : user.createdAt
    return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  })()

  const isAdmin = user?.role === 'ADMIN'

  async function handleSaveProfile() {
    if (!editName.trim()) {
      toast.error('Name cannot be empty')
      return
    }
    const trimmedUsername = editUsername.trim().toLowerCase()
    if (trimmedUsername) {
      if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmedUsername)) {
        toast.error('Username must be 3-20 characters and contain only letters, numbers, or underscores.')
        return
      }
    }
    setIsSaving(true)
    try {
      const { error: updateError } = await authClient.updateUser({
        name: editName.trim(),
        username: trimmedUsername || null,
      })
      if (updateError) throw new Error(updateError.message || 'Update failed')
      setUser((prev) => (prev ? { ...prev, name: editName.trim(), username: trimmedUsername || null } : prev))
      setIsEditing(false)
      toast.success('Profile updated successfully!')
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleChangePassword() {
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error('All fields are required')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setIsSavingPassword(true)
    try {
      const { error } = await authClient.changePassword({
        currentPassword: oldPassword,
        newPassword,
        revokeOtherSessions: false,
      })
      if (error) {
        toast.error(error.message || 'Failed to change password. Check your current password.')
        return
      }
      toast.success('Password changed successfully!')
      setIsChangingPassword(false)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsSavingPassword(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-3xl" />
          <SkeletonStats count={4} />
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-6">
              <Skeleton className="h-72 rounded-2xl" />
              <Skeleton className="h-56 rounded-2xl" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-40 rounded-2xl" />
              <Skeleton className="h-64 rounded-2xl" />
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!user) return null

  const quickActions = isAdmin
    ? [
        { href: '/admin/users', label: 'Manage users', text: 'View and manage students', icon: Users, tone: 'text-brand-600 bg-brand-50' },
        { href: '/admin/courses', label: 'Manage courses', text: 'Create and edit courses', icon: BookOpen, tone: 'text-violet-600 bg-violet-50' },
        { href: '/admin/enrollments', label: 'Enrollments', text: 'Approve or reject requests', icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
        { href: '/admin/notices', label: 'Notices', text: 'Post announcements', icon: Megaphone, tone: 'text-amber-600 bg-amber-50' },
      ]
    : [
        { href: '/dashboard/courses', label: 'My courses', text: 'View enrolled courses', icon: BookOpen, tone: 'text-brand-600 bg-brand-50' },
        { href: '/dashboard/assignments', label: 'Assignments', text: 'Check syllabus topics', icon: ClipboardList, tone: 'text-violet-600 bg-violet-50' },
        { href: '/dashboard/notifications', label: 'Notifications', text: 'Course updates and alerts', icon: Bell, tone: 'text-rose-600 bg-rose-50' },
        { href: '/courses', label: 'Browse courses', text: 'Explore the catalogue', icon: Compass, tone: 'text-emerald-600 bg-emerald-50' },
      ]

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-white/10 text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.75)] sm:rounded-3xl">
          <div className="absolute inset-0" style={{ background: 'linear-gradient(120deg, #0b1220 0%, #14245c 46%, #3b2fb8 100%)' }} />
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.12]" />
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />

          <div className="relative flex flex-col gap-6 px-5 py-6 sm:flex-row sm:items-center sm:px-8 sm:py-8">
            <div
              className="relative h-24 w-24 shrink-0 cursor-pointer"
              onMouseEnter={() => setIsHoveringAvatar(true)}
              onMouseLeave={() => setIsHoveringAvatar(false)}
              onClick={() => !isUploadingImage && fileInputRef.current?.click()}
              title="Click to change profile picture"
            >
              <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-white/25 bg-white/10 shadow-lg">
                {isUploadingImage ? (
                  <div className="flex h-full w-full items-center justify-center">
                    <Loader2 className="h-7 w-7 animate-spin text-white" />
                  </div>
                ) : (
                  <Avatar src={user.image} name={user.name} size="xl" className="!h-full !w-full !text-2xl" />
                )}
              </div>
              <div
                className={cn(
                  'absolute inset-0 flex flex-col items-center justify-center rounded-full transition-opacity',
                  isHoveringAvatar && !isUploadingImage ? 'bg-slate-950/55 opacity-100' : 'opacity-0'
                )}
              >
                <Camera className="h-6 w-6 text-white" />
                <span className="mt-0.5 text-[10px] font-semibold text-white">Change</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarUpload}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{user.name || 'User'}</h1>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold',
                    isAdmin ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/30' : 'bg-brand-400/20 text-brand-100 ring-1 ring-brand-300/30'
                  )}
                >
                  {isAdmin ? <Crown className="h-3 w-3" /> : <GraduationCap className="h-3 w-3" />}
                  {isAdmin ? 'ADMIN' : 'STUDENT'}
                </span>
                {user.emailVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-300/30">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </span>
                )}
              </div>
              <p className="mt-1.5 break-all text-sm text-slate-300">
                {user.username ? `@${user.username} · ` : ''}
                {user.email}
              </p>
              <p className="mt-1 text-xs text-slate-400">Member since {createdAtLabel}</p>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <Pencil className="h-4 w-4" /> Edit profile
            </button>
          </div>
        </section>

        {/* Stats */}
        {isAdmin ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total users" value={adminStats?.totalUsers ?? 0} icon={<Users className="h-5 w-5" />} tone="brand" />
            <StatCard label="Total courses" value={adminStats?.totalCourses ?? 0} icon={<BookOpen className="h-5 w-5" />} tone="violet" />
            <StatCard label="Enrollments" value={adminStats?.totalEnrollments ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
            <StatCard label="Pending requests" value={adminStats?.pendingEnrollments ?? 0} icon={<ClipboardList className="h-5 w-5" />} tone="amber" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Active courses" value={enrollmentStats.enrolledCount} icon={<BookOpen className="h-5 w-5" />} tone="brand" />
            <StatCard label="Unread notifications" value={unreadNotifications} icon={<Bell className="h-5 w-5" />} tone="rose" />
            <StatCard label="Pending enrollment" value={enrollmentStats.pendingCount} icon={<ClipboardList className="h-5 w-5" />} tone="amber" />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* Left column */}
          <div className="space-y-6">
            <div className="card-surface p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Info className="h-4 w-4" />
                </span>
                Account information
              </h2>
              <dl className="divide-y divide-slate-100">
                {[
                  { label: 'Full name', value: user.name || '—' },
                  { label: 'Username', value: user.username ? `@${user.username}` : 'Not set' },
                  { label: 'Email address', value: user.email || '—' },
                  { label: 'Role', value: isAdmin ? 'Administrator' : 'Student' },
                  { label: 'Email verified', value: user.emailVerified ? 'Yes' : 'No' },
                  { label: 'Member since', value: createdAtLabel },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                    <dt className="w-36 shrink-0 text-xs font-semibold text-slate-500">{row.label}</dt>
                    <dd className="break-all text-right text-sm font-semibold text-slate-900">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {!isAdmin && (
              <div className="card-surface p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                      <Bell className="h-4 w-4" />
                    </span>
                    Recent notifications
                    {unreadNotifications > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        {unreadNotifications}
                      </span>
                    )}
                  </h2>
                  <Link href="/dashboard/notifications" className="text-xs font-bold text-brand-600 transition hover:text-brand-700">
                    View all
                  </Link>
                </div>
                {recentNotifications.length === 0 ? (
                  <p className="text-sm text-slate-500">No notifications yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {recentNotifications.map((n) => (
                      <Link
                        key={n.id}
                        href="/dashboard/notifications"
                        className={cn(
                          'block rounded-xl border p-3.5 transition-colors',
                          !n.isRead ? 'border-brand-100 bg-brand-50' : 'border-slate-100 hover:bg-slate-50'
                        )}
                      >
                        <p className={cn('text-sm font-semibold', !n.isRead ? 'text-slate-900' : 'text-slate-600')}>{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.message}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="card-surface p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Sparkles className="h-4 w-4" />
                </span>
                Quick actions
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {quickActions.map((action) => {
                  const Icon = action.icon
                  return (
                    <Link
                      key={action.href}
                      href={action.href}
                      className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand-200 hover:bg-brand-50/40"
                    >
                      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', action.tone)}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 transition group-hover:text-brand-700">{action.label}</p>
                        <p className="truncate text-xs text-slate-500">{action.text}</p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <div className="card-surface p-5 sm:p-6">
              <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                Security
              </h2>
              <p className="mb-4 text-sm leading-relaxed text-slate-500">
                Keep your account secure by updating your password regularly.
              </p>
              <button
                type="button"
                onClick={() => setIsChangingPassword(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50"
              >
                <KeyRound className="h-4 w-4" /> Change password
              </button>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-slate-950 p-6 text-white">
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-brand-500/25 blur-2xl" />
              <div className="relative text-center">
                <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                  {isAdmin ? <Crown className="h-7 w-7 text-amber-300" /> : <GraduationCap className="h-7 w-7 text-brand-300" />}
                </span>
                <h3 className="text-lg font-bold">{isAdmin ? 'Administrator' : 'Student'}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {isAdmin
                    ? 'You have full access to manage the coaching center platform.'
                    : 'You are enrolled as a student in the coaching center.'}
                </p>
                <div className="mt-4 border-t border-white/10 pt-4">
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">Account ID</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{user.id}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setIsEditing(false)
              setEditName(user.name || '')
              setEditUsername(user.username || '')
            }
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <UserRound className="h-5 w-5" />
                </span>
                <h3 className="text-sm font-bold text-slate-900">Edit profile</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false)
                  setEditName(user.name || '')
                  setEditUsername(user.username || '')
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Full name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="field"
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Username</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="field"
                  placeholder="e.g. john_doe123"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Email address</label>
                <input type="email" value={user.email || ''} disabled className="field cursor-not-allowed bg-slate-50 text-slate-400" />
                <p className="mt-1 text-[11px] text-slate-400">Email cannot be changed here.</p>
              </div>
            </div>
            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false)
                  setEditName(user.name || '')
                  setEditUsername(user.username || '')
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button type="button" onClick={handleSaveProfile} disabled={isSaving} className="btn-primary flex-1">
                {isSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {isChangingPassword && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setIsChangingPassword(false)
              setOldPassword('')
              setNewPassword('')
              setConfirmPassword('')
            }
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <KeyRound className="h-5 w-5" />
                </span>
                <h3 className="text-sm font-bold text-slate-900">Change password</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsChangingPassword(false)
                  setOldPassword('')
                  setNewPassword('')
                  setConfirmPassword('')
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Current password</label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="field"
                  placeholder="Enter current password"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">New password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="field"
                  placeholder="Minimum 6 characters"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Confirm new password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="field"
                  placeholder="Re-enter new password"
                />
              </div>
            </div>
            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setIsChangingPassword(false)
                  setOldPassword('')
                  setNewPassword('')
                  setConfirmPassword('')
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={isSavingPassword}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {isSavingPassword ? 'Updating…' : 'Update password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
