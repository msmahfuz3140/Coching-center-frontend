'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'
import DashboardLayout from '@/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import ConfirmModal from '@/components/ui/ConfirmModal'
import PageHeader from '@/components/ui/PageHeader'
import SmartImage from '@/components/ui/SmartImage'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton, SkeletonStats } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import { invalidateSubjectVideoCache } from '@/lib/subjectCache'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock3,
  Film,
  Folder,
  FolderOpen,
  FolderPlus,
  Lock,
  Pencil,
  Play,
  Plus,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'

interface Subject {
  id: string
  name: string
  description: string | null
  orderIndex: number
  _count: { videos: number }
}

interface Video {
  id: string
  title: string
  description: string | null
  youtubeUrl: string
  duration: number | null
  orderIndex: number
  isFree: boolean
  createdAt: string
  subjectId: string | null
  subject?: { id: string; name: string } | null
}

type FolderFilter = 'all' | 'uncategorized' | string

const UNCATEGORIZED = 'uncategorized'

const EMPTY_VIDEO_FORM = {
  title: '',
  description: '',
  youtubeUrl: '',
  duration: '',
  orderIndex: '',
  isFree: false,
  subjectId: '',
}

const EMPTY_FOLDER_FORM = { name: '', description: '' }

const labelCls = 'mb-1.5 block text-xs font-bold text-slate-700'

export default function CourseVideosPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = String(params.id)

  const [isLoading, setIsLoading] = useState(true)
  const [courseName, setCourseName] = useState('')
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [videos, setVideos] = useState<Video[]>([])
  const [selectedFolder, setSelectedFolder] = useState<FolderFilter>('all')

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingVideo, setEditingVideo] = useState<Video | null>(null)
  const [isSubmittingVideo, setIsSubmittingVideo] = useState(false)
  const [formData, setFormData] = useState(EMPTY_VIDEO_FORM)
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null })

  const [folderModal, setFolderModal] = useState<{ isOpen: boolean; editing: Subject | null }>({ isOpen: false, editing: null })
  const [folderForm, setFolderForm] = useState(EMPTY_FOLDER_FORM)
  const [isSavingFolder, setIsSavingFolder] = useState(false)
  const [folderDelete, setFolderDelete] = useState<{
    isOpen: boolean
    id: string | null
    name: string
    videoCount: number
    force: boolean
    isLoading: boolean
  }>({ isOpen: false, id: null, name: '', videoCount: 0, force: false, isLoading: false })

  const loadSession = async () => {
    try {
      const { data } = await authClient.getSession()
      if (!data) {
        router.push('/login')
        return
      }
      if ((data.user as any)?.role !== 'ADMIN') {
        router.push('/dashboard')
        return
      }
      await Promise.all([loadCourseName(), loadSubjects(), loadVideos()])
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadCourseName = async () => {
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`)
      if (res.ok) {
        const course = await res.json()
        setCourseName(course.title || '')
      }
    } catch {
      /* ignore */
    }
  }

  const loadSubjects = async () => {
    try {
      const res = await fetch(`/api/admin/subjects?courseId=${encodeURIComponent(courseId)}`)
      if (res.ok) {
        const data: Subject[] = await res.json()
        setSubjects(data)
        setSelectedFolder((prev) => {
          if (prev === 'all' || prev === UNCATEGORIZED) return prev
          return data.some((s) => s.id === prev) ? prev : 'all'
        })
        return data
      }
    } catch (error) {
      console.error('Error loading subject folders:', error)
    }
    return []
  }

  const loadVideos = async () => {
    try {
      const res = await fetch(`/api/admin/videos?courseId=${encodeURIComponent(courseId)}`)
      if (res.ok) {
        const data = await res.json()
        setVideos(data)
      }
    } catch (error) {
      console.error('Error loading videos:', error)
    }
  }

  const refreshAfterMutation = async () => {
    invalidateSubjectVideoCache()
    await Promise.all([loadSubjects(), loadVideos()])
  }

  useEffect(() => {
    loadSession()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Subject folder actions ──────────────────────────────────────────────
  const openFolderModal = (subject: Subject | null = null) => {
    setFolderModal({ isOpen: true, editing: subject })
    setFolderForm(subject ? { name: subject.name, description: subject.description || '' } : EMPTY_FOLDER_FORM)
  }

  const closeFolderModal = () => {
    setFolderModal({ isOpen: false, editing: null })
    setFolderForm(EMPTY_FOLDER_FORM)
  }

  const handleFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = folderForm.name.trim()
    if (!name) {
      toast.error('Folder name is required')
      return
    }

    setIsSavingFolder(true)
    try {
      const editing = folderModal.editing
      const res = await fetch(editing ? `/api/admin/subjects/${editing.id}` : '/api/admin/subjects', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editing ? { name, description: folderForm.description } : { courseId, name, description: folderForm.description }
        ),
      })

      if (res.ok) {
        toast.success(editing ? 'Folder renamed' : 'Folder created')
        closeFolderModal()
        await refreshAfterMutation()
      } else {
        const error = await res.json().catch(() => ({}))
        toast.error(error.error || 'Failed to save folder')
      }
    } catch {
      toast.error('Failed to save folder')
    } finally {
      setIsSavingFolder(false)
    }
  }

  const askDeleteFolder = (subject: Subject) => {
    setFolderDelete({
      isOpen: true,
      id: subject.id,
      name: subject.name,
      videoCount: subject._count?.videos || 0,
      force: false,
      isLoading: false,
    })
  }

  const confirmDeleteFolder = async () => {
    if (!folderDelete.id) return
    setFolderDelete((prev) => ({ ...prev, isLoading: true }))

    try {
      const res = await fetch(`/api/admin/subjects/${folderDelete.id}${folderDelete.force ? '?force=true' : ''}`, {
        method: 'DELETE',
      })

      if (res.status === 409) {
        const error = await res.json().catch(() => ({}))
        setFolderDelete((prev) => ({
          ...prev,
          isLoading: false,
          force: true,
          videoCount: error.videoCount ?? prev.videoCount,
        }))
        return
      }

      if (res.ok) {
        toast.success(folderDelete.force ? 'Folder deleted, videos moved to Uncategorized' : 'Folder deleted')
        if (selectedFolder === folderDelete.id) setSelectedFolder('all')
        setFolderDelete({ isOpen: false, id: null, name: '', videoCount: 0, force: false, isLoading: false })
        await refreshAfterMutation()
      } else {
        const error = await res.json().catch(() => ({}))
        toast.error(error.error || 'Failed to delete folder')
        setFolderDelete((prev) => ({ ...prev, isLoading: false }))
      }
    } catch {
      toast.error('Failed to delete folder')
      setFolderDelete((prev) => ({ ...prev, isLoading: false }))
    }
  }

  // ── Video actions ───────────────────────────────────────────────────────
  const openAddVideo = () => {
    if (subjects.length === 0) {
      toast.error('Create a subject folder first, then upload videos')
      openFolderModal()
      return
    }
    setFormData({
      ...EMPTY_VIDEO_FORM,
      subjectId: selectedFolder !== 'all' && selectedFolder !== UNCATEGORIZED ? selectedFolder : subjects[0].id,
    })
    setEditingVideo(null)
    setShowAddForm(true)
  }

  const closeVideoForm = () => {
    setFormData(EMPTY_VIDEO_FORM)
    setEditingVideo(null)
    setShowAddForm(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!editingVideo && !formData.subjectId) {
      toast.error('Select a subject folder before publishing the video')
      return
    }

    setIsSubmittingVideo(true)
    try {
      const method = editingVideo ? 'PATCH' : 'POST'
      const body: Record<string, unknown> = {
        title: formData.title,
        description: formData.description,
        youtubeUrl: formData.youtubeUrl,
        duration: formData.duration || undefined,
        orderIndex: formData.orderIndex ? parseInt(formData.orderIndex) : undefined,
        isFree: formData.isFree,
        courseId,
        subjectId: formData.subjectId || null,
      }
      if (editingVideo) body.id = editingVideo.id

      const res = await fetch('/api/admin/videos', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        const folder = subjects.find((s) => s.id === formData.subjectId)
        toast.success(editingVideo ? 'Video updated!' : `Video added to ${folder?.name || 'folder'}!`)
        closeVideoForm()
        await refreshAfterMutation()
      } else {
        const error = await res.json().catch(() => ({}))
        toast.error(error.error || 'Failed to save video')
      }
    } catch {
      toast.error('Failed to save video')
    } finally {
      setIsSubmittingVideo(false)
    }
  }

  const handleDelete = (id: string) => {
    setDeleteModal({ isOpen: true, id })
  }

  const confirmDelete = async () => {
    if (!deleteModal.id) return
    try {
      const res = await fetch(`/api/admin/videos?id=${deleteModal.id}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Video deleted')
        await refreshAfterMutation()
      } else {
        const error = await res.json().catch(() => ({}))
        toast.error(error.error || 'Failed to delete video')
      }
    } catch {
      toast.error('Failed to delete video')
    }
    setDeleteModal({ isOpen: false, id: null })
  }

  const getYoutubeThumbnail = (url: string) => {
    const match = url.match(/(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/)
    if (match) return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`
    return null
  }

  const uncategorizedCount = useMemo(() => videos.filter((v) => !v.subjectId).length, [videos])

  const filteredVideos = useMemo(() => {
    if (selectedFolder === 'all') return videos
    if (selectedFolder === UNCATEGORIZED) return videos.filter((v) => !v.subjectId)
    return videos.filter((v) => v.subjectId === selectedFolder)
  }, [videos, selectedFolder])

  const selectedFolderName = useMemo(() => {
    if (selectedFolder === 'all') return 'All videos'
    if (selectedFolder === UNCATEGORIZED) return 'Uncategorized'
    return subjects.find((s) => s.id === selectedFolder)?.name || 'Folder'
  }, [selectedFolder, subjects])

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-5 sm:space-y-6">
          <Skeleton className="h-40 rounded-3xl" />
          <SkeletonStats count={3} />
          <Skeleton className="h-56 rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card-surface overflow-hidden">
                <Skeleton className="aspect-video rounded-none" />
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <div>
          <Link
            href="/admin/courses"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to courses
          </Link>
          <PageHeader
            eyebrow="Course content"
            title="Course videos"
            description={courseName || 'Organise lectures into subject folders and publish them to students.'}
            icon={<Film className="h-7 w-7" />}
            actions={
              <>
                <button
                  type="button"
                  onClick={() => openFolderModal()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <FolderPlus className="h-4 w-4" /> New folder
                </button>
                <button
                  type="button"
                  onClick={() => (showAddForm ? closeVideoForm() : openAddVideo())}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
                >
                  {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {showAddForm ? 'Cancel' : 'Add video'}
                </button>
              </>
            }
            stats={
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                  <Folder className="h-3.5 w-3.5 text-amber-300" /> {subjects.length} folders
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                  <Film className="h-3.5 w-3.5" /> {videos.length} videos
                </span>
              </>
            }
          />
        </div>

        {/* Subject folders */}
        <div className="card-surface p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <FolderOpen className="h-4.5 w-4.5 text-amber-500" /> Subject folders
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Each course has its own folders. Students see these folders inside the course.
              </p>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
              {subjects.length} folder{subjects.length === 1 ? '' : 's'}
            </span>
          </div>

          {subjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center">
              <Folder className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-800">No subject folders yet</p>
              <p className="mt-1 text-xs text-slate-500">Create folders like Math, English or Physics — only for this course.</p>
              <button
                type="button"
                onClick={() => openFolderModal()}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700"
              >
                <Plus className="h-3.5 w-3.5" /> Create first folder
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {subjects.map((subject) => {
                const active = selectedFolder === subject.id
                return (
                  <div
                    key={subject.id}
                    className={cn(
                      'group relative rounded-xl border p-4 transition',
                      active ? 'border-brand-400 bg-brand-50/60 shadow-sm' : 'border-slate-200 hover:border-brand-200 hover:bg-slate-50'
                    )}
                  >
                    <button type="button" className="w-full text-left" onClick={() => setSelectedFolder(active ? 'all' : subject.id)}>
                      <div className="flex items-start gap-3">
                        <span
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                            active ? 'bg-brand-100 text-brand-600' : 'bg-amber-50 text-amber-500'
                          )}
                        >
                          <Folder className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">{subject.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {subject._count?.videos || 0} video{subject._count?.videos === 1 ? '' : 's'}
                          </p>
                          {subject.description && <p className="mt-1 truncate text-[11px] text-slate-400">{subject.description}</p>}
                        </div>
                      </div>
                    </button>
                    <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition focus-within:opacity-100 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => openFolderModal(subject)}
                        title="Edit folder"
                        aria-label="Edit folder"
                        className="rounded-lg bg-white/90 p-1.5 text-brand-600 shadow-sm transition hover:bg-brand-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => askDeleteFolder(subject)}
                        title="Delete folder"
                        aria-label="Delete folder"
                        className="rounded-lg bg-white/90 p-1.5 text-rose-600 shadow-sm transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Add/Edit form */}
        {showAddForm && (
          <div className="card-surface p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
              <Film className="h-4.5 w-4.5 text-brand-500" /> {editingVideo ? 'Edit video' : 'Add new video'}
            </h2>

            {subjects.length === 0 && (
              <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="text-sm text-amber-800">
                  <p className="font-semibold">Create a subject folder first</p>
                  <p className="mt-0.5 text-xs">Videos must belong to a folder so students see them under the right subject.</p>
                  <button type="button" onClick={() => openFolderModal()} className="mt-2 text-xs font-bold text-amber-900 underline">
                    Create folder
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>Subject folder *</label>
                  <select
                    required={!editingVideo}
                    value={formData.subjectId}
                    onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                    className="field"
                  >
                    <option value="">{editingVideo ? 'Uncategorized (legacy video)' : 'Select a subject folder…'}</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Video title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="field"
                    placeholder="e.g. Introduction to Algebra"
                  />
                </div>
                <div>
                  <label className={labelCls}>YouTube URL *</label>
                  <input
                    type="text"
                    required
                    value={formData.youtubeUrl}
                    onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                    className="field"
                    placeholder="https://youtube.com/watch?v=… or video ID"
                  />
                </div>
                <div>
                  <label className={labelCls}>Duration (seconds)</label>
                  <input
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="field"
                    placeholder="e.g. 3600"
                  />
                </div>
                <div>
                  <label className={labelCls}>Order index</label>
                  <input
                    type="number"
                    value={formData.orderIndex}
                    onChange={(e) => setFormData({ ...formData, orderIndex: e.target.value })}
                    className="field"
                    placeholder="Auto"
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="field"
                  placeholder="Optional description…"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={formData.isFree}
                  onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                  className="h-4 w-4 rounded accent-brand-600"
                />
                <span className="text-sm text-slate-700">Free preview — anyone can watch without enrollment</span>
              </label>
              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isSubmittingVideo || (!editingVideo && subjects.length === 0)}
                  className="btn-primary"
                >
                  {isSubmittingVideo ? 'Saving…' : editingVideo ? 'Update video' : 'Add video'}
                </button>
                <button type="button" onClick={closeVideoForm} className="btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Folder filter */}
        <div className="card-surface flex flex-wrap gap-1.5 p-4">
          <button
            type="button"
            onClick={() => setSelectedFolder('all')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition',
              selectedFolder === 'all' ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            )}
          >
            All videos <span className={cn('text-[10px]', selectedFolder === 'all' ? 'text-white/70' : 'text-slate-400')}>{videos.length}</span>
          </button>
          {subjects.map((subject) => (
            <button
              key={subject.id}
              type="button"
              onClick={() => setSelectedFolder(subject.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition',
                selectedFolder === subject.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              <Folder className="h-3.5 w-3.5" /> {subject.name}
              <span className={cn('text-[10px]', selectedFolder === subject.id ? 'text-white/70' : 'text-slate-400')}>
                {subject._count?.videos || 0}
              </span>
            </button>
          ))}
          {uncategorizedCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedFolder(UNCATEGORIZED)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition',
                selectedFolder === UNCATEGORIZED ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              Uncategorized <span className={cn('text-[10px]', selectedFolder === UNCATEGORIZED ? 'text-white/70' : 'text-slate-400')}>{uncategorizedCount}</span>
            </button>
          )}
        </div>

        {/* Videos list */}
        {filteredVideos.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<Film className="h-7 w-7" />}
              title={subjects.length === 0 ? 'No folders or videos yet' : `No videos in ${selectedFolderName}`}
              description={
                subjects.length === 0
                  ? 'Create a subject folder first, then add YouTube videos to it.'
                  : 'Add a video to this folder or choose another folder.'
              }
              action={
                <button type="button" onClick={() => (subjects.length === 0 ? openFolderModal() : openAddVideo())} className="btn-primary">
                  <Plus className="h-4 w-4" /> {subjects.length === 0 ? 'Create first folder' : 'Add video'}
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredVideos.map((video) => (
              <div key={video.id} className="card-surface group overflow-hidden transition hover:shadow-card">
                <div className="relative aspect-video bg-slate-900">
                  {getYoutubeThumbnail(video.youtubeUrl) ? (
                    <SmartImage src={getYoutubeThumbnail(video.youtubeUrl)!} alt={video.title} sizes="(max-width: 768px) 100vw, 50vw" className="opacity-80" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Film className="h-12 w-12 text-white/25" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600/90 shadow-lg transition group-hover:bg-rose-600">
                      <Play className="ml-0.5 h-6 w-6 text-white" fill="currentColor" />
                    </span>
                  </div>
                  <div className="absolute right-2 top-2 flex gap-1">
                    {video.isFree && <span className="rounded bg-emerald-500 px-2 py-1 text-[10px] font-bold text-white">Free</span>}
                    {video.duration && (
                      <span className="rounded bg-black/60 px-2 py-1 text-[10px] font-medium text-white">
                        {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-white/90 px-2 py-1 text-[10px] font-bold text-slate-700">
                    <Folder className="h-3 w-3 text-amber-500" /> {video.subject?.name || 'Uncategorized'}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Video {video.orderIndex + 1}</p>
                      <h3 className="truncate text-sm font-bold text-slate-900">{video.title}</h3>
                      {video.description && <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{video.description}</p>}
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVideo(video)
                          setFormData({
                            title: video.title,
                            description: video.description || '',
                            youtubeUrl: video.youtubeUrl,
                            duration: video.duration?.toString() || '',
                            orderIndex: video.orderIndex.toString(),
                            isFree: video.isFree,
                            subjectId: video.subjectId || '',
                          })
                          setShowAddForm(true)
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
                        title="Edit or move folder"
                        aria-label="Edit video"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(video.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete"
                        aria-label="Delete video"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Folder create/edit modal */}
      {folderModal.isOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeFolderModal()
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <FolderPlus className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{folderModal.editing ? 'Edit folder' : 'New subject folder'}</h2>
                  <p className="mt-0.5 text-xs text-slate-400">Folders are independent for each course.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeFolderModal}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleFolderSubmit} className="space-y-4 p-5">
              <div>
                <label className={labelCls}>Folder name *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  autoFocus
                  value={folderForm.name}
                  onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                  className="field"
                  placeholder="e.g. Math, English, Physics"
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={folderForm.description}
                  onChange={(e) => setFolderForm({ ...folderForm, description: e.target.value })}
                  className="field"
                  placeholder="Optional"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={closeFolderModal} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={isSavingFolder} className="btn-primary flex-1">
                  {isSavingFolder ? 'Saving…' : folderModal.editing ? 'Save changes' : 'Create folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete video"
        message="Are you sure you want to delete this video? This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="red"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: null })}
      />

      <ConfirmModal
        isOpen={folderDelete.isOpen}
        title={folderDelete.force ? 'Delete folder & move videos' : 'Delete subject folder'}
        message={
          folderDelete.force
            ? `"${folderDelete.name}" contains ${folderDelete.videoCount} video${folderDelete.videoCount === 1 ? '' : 's'}. They will be moved to Uncategorized (not deleted). Delete this folder?`
            : `Delete "${folderDelete.name}"? This cannot be undone.`
        }
        confirmLabel={folderDelete.force ? 'Delete & move videos' : 'Delete folder'}
        confirmColor="red"
        isLoading={folderDelete.isLoading}
        onConfirm={confirmDeleteFolder}
        onCancel={() => setFolderDelete({ isOpen: false, id: null, name: '', videoCount: 0, force: false, isLoading: false })}
      />
    </DashboardLayout>
  )
}
