'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import DashboardLayout from '@/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { invalidateSubjectVideoCache } from '@/lib/subjectCache'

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

const inputCls = 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500'
const labelCls = 'block text-sm font-medium text-gray-700 mb-1'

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

  // Subject folder management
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
      if (!data) { router.push('/login'); return }
      if ((data.user as any)?.role !== 'ADMIN') { router.push('/dashboard'); return }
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
    } catch { }
  }

  const loadSubjects = async () => {
    try {
      const res = await fetch(`/api/admin/subjects?courseId=${encodeURIComponent(courseId)}`)
      if (res.ok) {
        const data: Subject[] = await res.json()
        setSubjects(data)
        setSelectedFolder(prev => {
          if (prev === 'all' || prev === UNCATEGORIZED) return prev
          return data.some(s => s.id === prev) ? prev : 'all'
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
    if (!name) { toast.error('Folder name is required'); return }

    setIsSavingFolder(true)
    try {
      const editing = folderModal.editing
      const res = await fetch(
        editing ? `/api/admin/subjects/${editing.id}` : '/api/admin/subjects',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            editing
              ? { name, description: folderForm.description }
              : { courseId, name, description: folderForm.description }
          ),
        }
      )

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
    setFolderDelete(prev => ({ ...prev, isLoading: true }))

    try {
      const res = await fetch(
        `/api/admin/subjects/${folderDelete.id}${folderDelete.force ? '?force=true' : ''}`,
        { method: 'DELETE' }
      )

      if (res.status === 409) {
        const error = await res.json().catch(() => ({}))
        setFolderDelete(prev => ({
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
        setFolderDelete(prev => ({ ...prev, isLoading: false }))
      }
    } catch {
      toast.error('Failed to delete folder')
      setFolderDelete(prev => ({ ...prev, isLoading: false }))
    }
  }

  // ── Video actions ───────────────────────────────────────────────────────
  const openAddVideo = () => {
    if (subjects.length === 0) {
      toast.error('Create a subject folder first, then upload videos')
      openFolderModal()
      return
    }
    setFormData({ ...EMPTY_VIDEO_FORM, subjectId: selectedFolder !== 'all' && selectedFolder !== UNCATEGORIZED ? selectedFolder : subjects[0].id })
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
        const folder = subjects.find(s => s.id === formData.subjectId)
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

  const uncategorizedCount = useMemo(() => videos.filter(v => !v.subjectId).length, [videos])

  const filteredVideos = useMemo(() => {
    if (selectedFolder === 'all') return videos
    if (selectedFolder === UNCATEGORIZED) return videos.filter(v => !v.subjectId)
    return videos.filter(v => v.subjectId === selectedFolder)
  }, [videos, selectedFolder])

  const selectedFolderName = useMemo(() => {
    if (selectedFolder === 'all') return 'All Videos'
    if (selectedFolder === UNCATEGORIZED) return 'Uncategorized'
    return subjects.find(s => s.id === selectedFolder)?.name || 'Folder'
  }, [selectedFolder, subjects])

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button onClick={() => router.push('/admin/courses')} className="text-sm text-blue-600 hover:text-blue-700 mb-2 inline-flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              Back to Courses
            </button>
            <h1 className="text-3xl font-bold text-gray-900">Course Videos</h1>
            <p className="text-gray-600 mt-1">{courseName || 'Loading...'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openFolderModal()}
              className="inline-flex items-center px-4 py-2.5 border border-gray-200 bg-white text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-all shadow-sm"
            >
              <svg className="w-5 h-5 mr-2 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7a2 2 0 012-2h4l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /></svg>
              New Folder
            </button>
            <button
              onClick={() => (showAddForm ? closeVideoForm() : openAddVideo())}
              className="inline-flex items-center px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              {showAddForm ? 'Cancel' : 'Add Video'}
            </button>
          </div>
        </div>

        {/* Subject folders */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Subject Folders</h2>
              <p className="text-xs text-gray-500 mt-0.5">Each course has its own independent folders. Students see these folders inside the course.</p>
            </div>
            <span className="text-xs font-semibold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">{subjects.length} folder{subjects.length === 1 ? '' : 's'}</span>
          </div>

          {subjects.length === 0 ? (
            <div className="border border-dashed border-gray-300 rounded-xl p-6 text-center">
              <div className="text-3xl mb-2">📁</div>
              <p className="text-sm font-semibold text-gray-800">No subject folders yet</p>
              <p className="text-xs text-gray-500 mt-1 mb-3">Create folders like Math, English, Physics — only for this course.</p>
              <button onClick={() => openFolderModal()} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                + Create first folder
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {subjects.map(subject => {
                const active = selectedFolder === subject.id
                return (
                  <div
                    key={subject.id}
                    className={`group relative rounded-xl border p-4 transition-all ${active ? 'border-blue-400 bg-blue-50/60 shadow-sm' : 'border-gray-200 hover:border-blue-200 hover:bg-gray-50'}`}
                  >
                    <button className="text-left w-full" onClick={() => setSelectedFolder(active ? 'all' : subject.id)}>
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${active ? 'bg-blue-100' : 'bg-amber-50'}`}>📁</div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 truncate">{subject.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{subject._count?.videos || 0} video{subject._count?.videos === 1 ? '' : 's'}</p>
                          {subject.description && <p className="text-xs text-gray-400 truncate mt-1">{subject.description}</p>}
                        </div>
                      </div>
                    </button>
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                      <button onClick={() => openFolderModal(subject)} title="Edit folder" className="p-1.5 bg-white/90 rounded-lg text-blue-600 hover:bg-blue-50 shadow-sm">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button onClick={() => askDeleteFolder(subject)} title="Delete folder" className="p-1.5 bg-white/90 rounded-lg text-red-600 hover:bg-red-50 shadow-sm">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              {editingVideo ? 'Edit Video' : 'Add New Video'}
            </h2>

            {subjects.length === 0 && (
              <div className="mb-4 p-4 rounded-xl border border-amber-200 bg-amber-50 flex items-start gap-3">
                <span className="text-lg">⚠️</span>
                <div className="text-sm text-amber-800">
                  <p className="font-semibold">Create a subject folder first</p>
                  <p className="text-xs mt-0.5">Videos must belong to a folder so students see them in the right subject.</p>
                  <button type="button" onClick={() => openFolderModal()} className="mt-2 text-xs font-bold text-amber-900 underline">+ Create folder</button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Subject Folder *</label>
                  <select
                    required={!editingVideo}
                    value={formData.subjectId}
                    onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                    className={inputCls}
                  >
                    <option value="">{editingVideo ? 'Uncategorized (legacy video)' : 'Select a subject folder…'}</option>
                    {subjects.map(subject => (
                      <option key={subject.id} value={subject.id}>{subject.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Video Title *</label>
                  <input type="text" required value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className={inputCls} placeholder="e.g., Introduction to Algebra" />
                </div>
                <div>
                  <label className={labelCls}>YouTube URL *</label>
                  <input type="text" required value={formData.youtubeUrl}
                    onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                    className={inputCls} placeholder="https://youtube.com/watch?v=... or video ID" />
                </div>
                <div>
                  <label className={labelCls}>Duration (seconds)</label>
                  <input type="number" value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className={inputCls} placeholder="e.g., 3600" />
                </div>
                <div>
                  <label className={labelCls}>Order Index</label>
                  <input type="number" value={formData.orderIndex}
                    onChange={(e) => setFormData({ ...formData, orderIndex: e.target.value })}
                    className={inputCls} placeholder="Auto" />
                </div>
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea rows={2} value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className={inputCls} placeholder="Optional description..." />
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={formData.isFree}
                  onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded" />
                <span className="text-sm text-gray-700">Free preview (anyone can watch without enrollment)</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSubmittingVideo || (!editingVideo && subjects.length === 0)}
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg disabled:opacity-50"
                >
                  {isSubmittingVideo ? 'Saving…' : editingVideo ? 'Update Video' : 'Add Video'}
                </button>
                <button type="button" onClick={closeVideoForm} className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Folder filter */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedFolder('all')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${selectedFolder === 'all' ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
          >
            All Videos <span className={`ml-1 text-xs ${selectedFolder === 'all' ? 'text-blue-100' : 'text-gray-400'}`}>{videos.length}</span>
          </button>
          {subjects.map(subject => (
            <button
              key={subject.id}
              onClick={() => setSelectedFolder(subject.id)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${selectedFolder === subject.id ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              📁 {subject.name} <span className={`ml-1 text-xs ${selectedFolder === subject.id ? 'text-blue-100' : 'text-gray-400'}`}>{subject._count?.videos || 0}</span>
            </button>
          ))}
          {uncategorizedCount > 0 && (
            <button
              onClick={() => setSelectedFolder(UNCATEGORIZED)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${selectedFolder === UNCATEGORIZED ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            >
              Uncategorized <span className={`ml-1 text-xs ${selectedFolder === UNCATEGORIZED ? 'text-blue-100' : 'text-gray-400'}`}>{uncategorizedCount}</span>
            </button>
          )}
        </div>

        {/* Videos list */}
        {filteredVideos.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-12 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {subjects.length === 0 ? 'No Folders or Videos Yet' : `No Videos in ${selectedFolderName}`}
            </h3>
            <p className="text-gray-600 mb-6">
              {subjects.length === 0
                ? 'Create a subject folder first, then add YouTube videos to it'
                : 'Add a video to this folder or choose another folder'}
            </p>
            <button onClick={() => (subjects.length === 0 ? openFolderModal() : openAddVideo())} className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              {subjects.length === 0 ? 'Create First Folder' : 'Add Video'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredVideos.map((video) => (
              <div key={video.id} className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-shadow">
                {/* Thumbnail */}
                <div className="relative bg-gray-900 aspect-video">
                  {getYoutubeThumbnail(video.youtubeUrl) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={getYoutubeThumbnail(video.youtubeUrl)!}
                      alt={video.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover opacity-80"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-12 h-12 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center shadow-lg opacity-90 hover:opacity-100 transition-opacity cursor-pointer">
                      <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                    </div>
                  </div>
                  <div className="absolute top-2 right-2 flex gap-1">
                    {video.isFree && <span className="px-2 py-1 bg-green-500 text-white text-xs rounded font-medium">Free</span>}
                    {video.duration && (
                      <span className="px-2 py-1 bg-black/60 text-white text-xs rounded">
                        {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-1 bg-white/90 text-gray-700 text-xs rounded font-semibold">
                      📁 {video.subject?.name || 'Uncategorized'}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-gray-500 mb-1">Video {video.orderIndex + 1}</div>
                      <h3 className="font-semibold text-gray-900 truncate">{video.title}</h3>
                      {video.description && <p className="text-sm text-gray-500 mt-1 line-clamp-1">{video.description}</p>}
                    </div>
                    <div className="flex gap-2 ml-3">
                      <button onClick={() => {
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
                      }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit / move folder">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button onClick={() => handleDelete(video.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onMouseDown={e => { if (e.target === e.currentTarget) closeFolderModal() }}
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, #0f172a, #1e3a8a)' }}>
              <div>
                <h2 className="text-lg font-bold text-white">{folderModal.editing ? '✏️ Edit Folder' : '📁 New Subject Folder'}</h2>
                <p className="text-indigo-300 text-xs mt-0.5">Folders are independent for each course</p>
              </div>
              <button onClick={closeFolderModal} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition">✕</button>
            </div>
            <form onSubmit={handleFolderSubmit} className="p-6 space-y-4">
              <div>
                <label className={labelCls}>Folder Name *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  autoFocus
                  value={folderForm.name}
                  onChange={e => setFolderForm({ ...folderForm, name: e.target.value })}
                  className={inputCls}
                  placeholder="e.g., Math, English, Physics"
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={folderForm.description}
                  onChange={e => setFolderForm({ ...folderForm, description: e.target.value })}
                  className={inputCls}
                  placeholder="Optional"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeFolderModal} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition">
                  Cancel
                </button>
                <button type="submit" disabled={isSavingFolder} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition disabled:opacity-50">
                  {isSavingFolder ? 'Saving…' : folderModal.editing ? 'Save Changes' : 'Create Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Video"
        message="Are you sure you want to delete this video? This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="red"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: null })}
      />

      <ConfirmModal
        isOpen={folderDelete.isOpen}
        title={folderDelete.force ? 'Delete Folder & Move Videos' : 'Delete Subject Folder'}
        message={
          folderDelete.force
            ? `"${folderDelete.name}" contains ${folderDelete.videoCount} video${folderDelete.videoCount === 1 ? '' : 's'}. They will be moved to Uncategorized (not deleted). Delete this folder?`
            : `Delete "${folderDelete.name}"? This cannot be undone.`
        }
        confirmLabel={folderDelete.force ? 'Delete & Move Videos' : 'Delete Folder'}
        confirmColor="red"
        isLoading={folderDelete.isLoading}
        onConfirm={confirmDeleteFolder}
        onCancel={() => setFolderDelete({ isOpen: false, id: null, name: '', videoCount: 0, force: false, isLoading: false })}
      />
    </DashboardLayout>
  )
}
