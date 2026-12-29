/**
 * Client-side profile-image compression.
 *
 * Resizes/crops to a 300x300 WebP in the browser before upload, so a 4 MB
 * phone photo becomes a ~20-40 KB file: less user bandwidth, less Vercel
 * function time/memory, and far less Cloudinary storage/bandwidth.
 */

export const PROFILE_IMAGE_SIZE = 300
export const PROFILE_IMAGE_MAX_INPUT_BYTES = 8 * 1024 * 1024

export async function compressProfileImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (jpg, png or webp).')
  }
  if (file.size > PROFILE_IMAGE_MAX_INPUT_BYTES) {
    throw new Error('Image is too large. Please choose an image under 8MB.')
  }

  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) {
    // Very old browser / unsupported format: fall back to the original file;
    // the server still validates and transforms it to 300x300 WebP.
    return file
  }

  try {
    const size = PROFILE_IMAGE_SIZE
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return file

    // Center-crop to a square, then draw at 300x300.
    const side = Math.min(bitmap.width, bitmap.height)
    const sx = (bitmap.width - side) / 2
    const sy = (bitmap.height - side) / 2
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.85)
    )
    if (!blob) return file
    // Never upload something larger than the original.
    if (blob.size >= file.size && file.size < 300 * 1024) return file
    return new File([blob], 'profile.webp', { type: 'image/webp' })
  } finally {
    bitmap.close()
  }
}
