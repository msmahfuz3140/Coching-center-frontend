import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { getCloudinary } from '@/lib/cloudinary'

export async function POST(request: Request) {
  try {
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
      folder: 'coching-center/profiles',
      public_id: `profile_${session.user.id}`,
      overwrite: true,          // same user always overwrites old image
      transformation: [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' }, // auto crop to face
        { quality: 'auto', fetch_format: 'auto' },                   // auto optimize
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
