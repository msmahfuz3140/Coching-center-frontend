'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import toast from 'react-hot-toast'
import VideoPlayer from '@/components/VideoPlayer'
import {
  fetchSubjectVideos,
  peekSubjectVideos,
  type SubjectVideo,
  type SubjectVideoPage,
} from '@/lib/subjectCache'

interface Subject {
  id: string
  name: string
  description: string | null
  orderIndex: number
  _count?: { videos: number }
}

interface Course {
  id: string
  title: string
  slug: string
  description?: string
  thumbnail?: string
  price: number
  category: string
  semester?: number
  duration?: string
  instructor: { id: string; name?: string; email: string; phone?: string }
  isPublished: boolean
  syllabus?: any[]
  subjects?: Subject[]
  videos?: SubjectVideo[]
  _count?: { enrollments: number; videos: number }
}

type Video = SubjectVideo

const CATEGORIES = [
  { id: 'DIPLOMA', label: 'Diploma' },
  { id: 'DUET_TECH', label: 'DUET Tech' },
  { id: 'DUET_NON_TECH', label: 'DUET Non-Tech' },
  { id: 'SSC_9_10', label: 'SSC 9-10' },
  { id: 'POLYTECHNIC_ADMISSION', label: 'Polytechnic Admission' },
  { id: 'REFERRED_BATCH', label: 'Referred Batch' },
]

export default function CourseDetailsPage() {
  const params = useParams()
  const [course, setCourse] = useState<Course | null>(null)
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)
  const [currentVideo, setCurrentVideo] = useState<Video | null>(null)
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)

  // Subject-wise navigation
  const [activeSubject, setActiveSubject] = useState<{ id: string; name: string; description?: string | null } | null>(null)
  const [subjectVideos, setSubjectVideos] = useState<SubjectVideo[]>([])
  const [subjectTotal, setSubjectTotal] = useState(0)
  const [subjectPage, setSubjectPage] = useState(1)
  const [subjectHasMore, setSubjectHasMore] = useState(false)
  const [loadingSubjectVideos, setLoadingSubjectVideos] = useState(false)

  const applyVideoPage = (data: SubjectVideoPage, append: boolean) => {
    setSubjectVideos(prev => {
      if (!append) return data.videos
      const seen = new Set(prev.map(v => v.id))
      return [...prev, ...data.videos.filter(v => !seen.has(v.id))]
    })
    setSubjectTotal(data.total)
    setSubjectPage(data.page)
    setSubjectHasMore(data.hasMore)
    setHasAccess(data.hasAccess)
  }

  const openSubject = async (subject: { id: string; name: string; description?: string | null }) => {
    setActiveSubject(subject)
    setCurrentVideo(null)
    setSubjectVideos([])
    setSubjectTotal(0)
    setSubjectPage(1)
    setSubjectHasMore(false)

    const cacheParams = {
      courseSlug: String(params.slug),
      subjectId: subject.id,
      page: 1,
      limit: 12,
    }

    const cached = peekSubjectVideos(cacheParams)
    if (cached) {
      applyVideoPage(cached, false)
      return
    }

    setLoadingSubjectVideos(true)
    try {
      const data = await fetchSubjectVideos(cacheParams)
      applyVideoPage(data, false)
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load videos')
    } finally {
      setLoadingSubjectVideos(false)
    }
  }

  const loadMoreSubjectVideos = async () => {
    if (!activeSubject || loadingSubjectVideos || !subjectHasMore) return
    setLoadingSubjectVideos(true)
    try {
      const data = await fetchSubjectVideos({
        courseSlug: String(params.slug),
        subjectId: activeSubject.id,
        page: subjectPage + 1,
        limit: 12,
      })
      applyVideoPage(data, true)
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load more videos')
    } finally {
      setLoadingSubjectVideos(false)
    }
  }

  const backToSubjects = () => {
    setActiveSubject(null)
    setSubjectVideos([])
    setCurrentVideo(null)
    setSubjectTotal(0)
  }

  const loadCourseAndSession = async () => {
    try {
      setLoading(true)
      const { data: sessionData } = await authClient.getSession()
      setSession(sessionData)

      const res = await fetch(`/api/courses/${params.slug}`)
      if (!res.ok) throw new Error('Course not found')
      const courseData = await res.json()
      const normalizedCourse = courseData?.course || courseData
      setCourse(normalizedCourse)

      if (sessionData?.user) {
        const user = sessionData.user as any
        // Admin always has access to all courses
        if (user.role === 'ADMIN') {
          setHasAccess(true)
        } else {
          const enrollRes = await fetch('/api/enrollments', { credentials: 'include' })
          if (enrollRes.ok) {
            const enrollments = await enrollRes.json()
            setHasAccess(enrollments.some((e: any) => e.courseId === courseData.id && e.status === 'APPROVED'))
          }
        }
      }
    } catch (error) {
      toast.error('Failed to load course')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCourseAndSession() }, [params.slug])

  const handleRequestAccess = async () => {
    if (!session) { toast.error('Please login'); return }
    if (!course) return
    try {
      setRequesting(true)
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ courseId: course.id }),
      })
      if (!res.ok) throw new Error((await res.json()).error || 'Failed')
      toast.success('Enrollment request sent! Admin will review')
      setIsEnrollModalOpen(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed')
    } finally {
      setRequesting(false)
    }
  }

  const handleEnrollClick = () => {
    if (!session) {
      toast.error('Please login to enroll')
      return
    }
    setIsEnrollModalOpen(true)
  }

  const getLabel = (cat: string) => CATEGORIES.find(c => c.id === cat)?.label || cat

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center max-w-md">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Course not found</h1>
          <p className="text-gray-500 text-sm">This course does not exist or has been removed.</p>
        </div>
      </div>
    )
  }

  const canWatch = (v: Video) => hasAccess || v.isFree

  const subjects = course.subjects ?? []
  const uncategorizedVideos = (course.videos ?? []).filter(v => !v.subjectId)
  const totalVideos = course._count?.videos ?? course.videos?.length ?? 0

  const getYoutubeId = (url: string) =>
    url.match(/(?:youtube\.com\/embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1] || ''

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2.5 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-md">{getLabel(course.category)}</span>
            {course.semester && <span className="px-2.5 py-1 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-md">Semester {course.semester}</span>}
          </div>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{course.title}</h1>
              {course.description && <p className="text-gray-500 mt-1 max-w-2xl">{course.description}</p>}
              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-gray-500">
                {course.instructor?.name && <span>{course.instructor.name}</span>}
                {totalVideos > 0 && <span>{totalVideos} videos</span>}
                {!hasAccess && (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Locked — Enroll to watch
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleEnrollClick}
                disabled={requesting || hasAccess}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition ${hasAccess
                    ? 'bg-green-100 text-green-700 cursor-default'
                    : 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-400'
                  }`}
              >
                {requesting ? 'Enrolling...' : hasAccess ? 'Enrolled' : 'Enroll Now'}
              </button>
            </div>
          </div>
        </div>
      </div>


      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main */}
          <div className="lg:col-span-2 space-y-6">
            {activeSubject ? (
              <div className="space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button onClick={backToSubjects} className="w-9 h-9 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center flex-shrink-0 transition" title="Back to subjects">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <div className="min-w-0">
                      <h2 className="font-bold text-gray-900 truncate">📁 {activeSubject.name}</h2>
                      <p className="text-xs text-gray-500">{subjectTotal} video{subjectTotal === 1 ? '' : 's'} in this folder</p>
                    </div>
                  </div>
                  <button onClick={backToSubjects} className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap">All Subjects</button>
                </div>

                {currentVideo && (
                  <VideoPlayer video={currentVideo} hasAccess={hasAccess} />
                )}

                {loadingSubjectVideos && subjectVideos.length === 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[0, 1, 2, 3].map(i => (
                      <div key={i} className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
                        <div className="aspect-video bg-gray-200" />
                        <div className="p-3 space-y-2">
                          <div className="h-3.5 bg-gray-200 rounded w-3/4" />
                          <div className="h-3 bg-gray-100 rounded w-1/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : subjectVideos.length === 0 ? (
                  <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                    <div className="text-3xl mb-2">📂</div>
                    <p className="text-gray-500">No videos in this subject yet</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {subjectVideos.map((video) => {
                        const thumb = getYoutubeId(video.youtubeUrl)
                        return (
                          <button
                            key={video.id}
                            onClick={() => setCurrentVideo(video)}
                            className={`group text-left bg-white rounded-xl border overflow-hidden transition-all ${currentVideo?.id === video.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200 hover:border-blue-300 hover:shadow-md'}`}
                          >
                            <div className="relative aspect-video bg-gradient-to-br from-slate-800 to-slate-900">
                              {thumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={`https://img.youtube.com/vi/${thumb}/mqdefault.jpg`}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-3xl opacity-30">🎬</div>
                              )}

                              <div className="absolute inset-0 flex items-center justify-center">
                                <span className={`w-11 h-11 rounded-full flex items-center justify-center shadow-lg ${canWatch(video) ? 'bg-blue-600/90 group-hover:bg-blue-600' : 'bg-gray-900/80'}`}>
                                  {canWatch(video) ? (
                                    <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                  ) : (
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                  )}
                                </span>
                              </div>

                              {video.isFree && <span className="absolute top-2 left-2 px-2 py-0.5 bg-green-500 text-white text-[10px] font-bold rounded">Free</span>}
                              {video.duration ? (
                                <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/70 text-white text-[10px] rounded">{formatDuration(video.duration)}</span>
                              ) : null}
                            </div>
                            <div className="p-3">
                              <p className="text-sm font-semibold text-gray-900 line-clamp-2">{video.title}</p>
                              {!canWatch(video) && <p className="text-[11px] text-amber-600 font-medium mt-1">Enroll to watch</p>}
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {subjectHasMore && (
                      <div className="text-center">
                        <button
                          onClick={loadMoreSubjectVideos}
                          disabled={loadingSubjectVideos}
                          className="px-6 py-2.5 bg-white border border-gray-200 text-sm font-semibold text-gray-700 rounded-xl hover:bg-gray-50 transition disabled:opacity-50"
                        >
                          {loadingSubjectVideos ? 'Loading…' : 'Load more videos'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="mb-4">
                  <h2 className="font-bold text-gray-900">Subjects</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Choose a subject folder to see only its videos.</p>
                </div>

                {subjects.length === 0 && uncategorizedVideos.length === 0 ? (
                  <div className="py-8 text-center">
                    <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <p className="text-gray-500">No videos available yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {subjects.map(subject => (
                      <button
                        key={subject.id}
                        onClick={() => openSubject(subject)}
                        className="group flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-left"
                      >
                        <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center text-xl flex-shrink-0">📁</div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 truncate">{subject.name}</p>
                          <p className="text-xs text-gray-500">{subject._count?.videos ?? 0} video{(subject._count?.videos ?? 0) === 1 ? '' : 's'}</p>
                          {subject.description && <p className="text-[11px] text-gray-400 truncate mt-0.5">{subject.description}</p>}
                        </div>
                        <svg className="w-4 h-4 text-gray-300 group-hover:text-blue-500 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                      </button>
                    ))}

                    {uncategorizedVideos.length > 0 && (
                      <button
                        onClick={() => openSubject({ id: 'uncategorized', name: 'Uncategorized', description: 'Videos not yet assigned to a subject folder' })}
                        className="group flex items-center gap-3 p-4 rounded-xl border border-dashed border-gray-300 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-left"
                      >
                        <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-xl flex-shrink-0">📂</div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 truncate">Uncategorized</p>
                          <p className="text-xs text-gray-500">{uncategorizedVideos.length} video{uncategorizedVideos.length === 1 ? '' : 's'}</p>
                          <p className="text-[11px] text-gray-400 truncate mt-0.5">Videos not yet assigned to a folder</p>
                        </div>
                        <svg className="w-4 h-4 text-gray-300 group-hover:text-blue-500 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {course.syllabus && course.syllabus.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="font-bold text-gray-900 mb-4">Syllabus</h2>
                <div className="space-y-3">
                  {course.syllabus.map((item: any, i: number) => (
                    <div key={item.id || i} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                      <h3 className="font-medium text-gray-800 text-sm flex items-center gap-2">
                        <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{i + 1}</span>
                        {item.title || `Module ${i + 1}`}
                      </h3>
                      {item.topics?.length > 0 && (
                        <ul className="ml-8 mt-2 space-y-1">
                          {item.topics.map((t: any, ti: number) => (
                            <li key={t.id || ti} className="text-sm text-gray-600 flex items-center gap-1.5">
                              <svg className="w-3.5 h-3.5 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              {t.title || t}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 text-sm mb-3">Course Info</h2>
              <div className="space-y-2 text-sm">
                {course.duration && <div className="flex justify-between"><span className="text-gray-500">Duration</span><span className="font-medium">{course.duration}</span></div>}
                {course.semester && <div className="flex justify-between"><span className="text-gray-500">Semester</span><span className="font-medium">{course.semester}</span></div>}
                <div className="flex justify-between"><span className="text-gray-500">Category</span><span className="font-medium">{getLabel(course.category)}</span></div>
                {subjects.length > 0 && <div className="flex justify-between"><span className="text-gray-500">Subjects</span><span className="font-medium">{subjects.length}</span></div>}
                {totalVideos > 0 && <div className="flex justify-between"><span className="text-gray-500">Videos</span><span className="font-medium">{totalVideos}</span></div>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enrollment Modal */}
      {isEnrollModalOpen && course && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          onMouseDown={e => { if (e.target === e.currentTarget) setIsEnrollModalOpen(false) }}
        >
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #4f46e5 100%)' }}>
              <div>
                <h3 className="text-lg font-bold text-white">📚 Request Enrollment</h3>
                <p className="text-xs text-indigo-200 mt-0.5">{course.title}</p>
              </div>
              <button 
                onClick={() => setIsEnrollModalOpen(false)} 
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3 items-start">
                <span className="text-xl">ℹ️</span>
                <p className="text-xs text-blue-800 leading-relaxed font-medium">
                  To complete your enrollment and get approved, please contact the instructor/teacher below.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Teacher Contact Info</h4>
                
                <div className="space-y-3 bg-gray-50 rounded-2xl p-4 border border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                      👤
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-medium leading-none mb-0.5">Name</p>
                      <p className="text-sm font-semibold text-gray-800">{course.instructor?.name || 'MD MASUM AHMED'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border-t border-gray-150 pt-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm">
                      ✉️
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-medium leading-none mb-0.5">Email Address</p>
                      <p className="text-sm font-semibold text-gray-800 truncate max-w-[240px]">{course.instructor?.email || 'polytechniceducationcc@gmail.com'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 border-t border-gray-150 pt-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-sm">
                      📞
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400 font-medium leading-none mb-0.5">Phone Number</p>
                      <p className="text-sm font-semibold text-gray-800">{course.instructor?.phone || '01401431745'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex gap-3">
              <button 
                onClick={() => setIsEnrollModalOpen(false)} 
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestAccess}
                disabled={requesting}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition disabled:opacity-50 shadow-md shadow-blue-500/10"
              >
                {requesting ? 'Enrolling...' : 'Confirm Enrollment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
