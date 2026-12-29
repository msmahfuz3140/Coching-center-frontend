import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import { auth } from '@/lib/auth'
import { getCloudinary } from '@/lib/cloudinary'

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`upload-thumbnail:${clientIp(request)}`, 30, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    // Auth check
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    // Check admin role
    if ((session.user as { role?: string })?.role !== 'ADMIN' && (session.user as { role?: string })?.role !== 'superadmin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const cloudinary = getCloudinary()
    if (!cloudinary) {
      console.error(
        'Cloudinary credentials missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.'
      )
      return NextResponse.json(
        { error: 'Image upload service not configured. Please contact admin.' },
        { status: 500 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Only image files are allowed (jpg, png, webp, gif)' },
        { status: 400 }
      )
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 5MB' }, { status: 400 })
    }

    // Convert file to base64 buffer for Cloudinary upload
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const base64 = `data:${file.type};base64,${buffer.toString('base64')}`

    // Upload to Cloudinary
    const uploadResult = await cloudinary.uploader.upload(base64, {
      folder: 'coching-center/thumbnails',
      overwrite: false,
      transformation: [
        { width: 800, height: 450, crop: 'fill', gravity: 'center' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    })

    const imageUrl = uploadResult.secure_url

    return NextResponse.json({ success: true, imageUrl })
  } catch (error) {
    console.error('Thumbnail upload error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
