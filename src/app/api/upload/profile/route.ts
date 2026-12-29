import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import { auth } from '@/lib/auth'
import { getCloudinary } from '@/lib/cloudinary'

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`upload-profile:${clientIp(request)}`, 20, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    // Auth check
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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

    // Validate file size (max 5MB; the client normally sends ~30KB WebP)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 5MB' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Verify magic bytes — never trust the client-supplied MIME type alone.
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    const isGif = buffer.subarray(0, 3).toString('ascii') === 'GIF'
    if (!isJpeg && !isPng && !isWebp && !isGif) {
      return NextResponse.json({ error: 'File is not a valid image' }, { status: 400 })
    }
    const base64 = `data:${file.type};base64,${buffer.toString('base64')}`

    // Upload to Cloudinary
    const uploadResult = await cloudinary.uploader.upload(base64, {
      folder: 'coching-center/profiles',
      // Deterministic public_id + overwrite: replacing a picture never
      // leaves orphaned copies in Cloudinary storage.
      public_id: `profile_${session.user.id}`,
      overwrite: true,
      invalidate: true, // purge CDN cache of the previous avatar
      format: 'webp',
      transformation: [
        { width: 300, height: 300, crop: 'fill', gravity: 'face' },
        { quality: 'auto:good', fetch_format: 'webp' },
      ],
    })

    // Cache-busting version so browsers never show the previous avatar after overwrite.
    const imageUrl = `${uploadResult.secure_url}?v=${Date.now()}`

    return NextResponse.json({ success: true, imageUrl })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
