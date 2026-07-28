import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'

function createOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Email is required.' },
        { status: 400 }
      )
    }

    const normalizedEmail = String(email).trim().toLowerCase()

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'No account found with this email.' },
        { status: 404 }
      )
    }

    if (user.emailVerified) {
      return NextResponse.json(
        { success: false, message: 'This email is already verified. You can login directly.' },
        { status: 400 }
      )
    }

    // Rate limiting: check if there's a recent verification (less than 30 seconds ago)
    const recentVerification = await prisma.verification.findFirst({
      where: {
        identifier: normalizedEmail,
        expiresAt: { gt: new Date(Date.now() + 4.5 * 60 * 1000) }, // Created less than 30s ago (5min expiry - 4.5min = 30s)
      },
    })

    if (recentVerification) {
      return NextResponse.json(
        { success: false, message: 'Please wait before requesting a new code.' },
        { status: 429 }
      )
    }

    // Generate new OTP
    const otp = createOtp()

    // Delete old verifications and create new one
    await prisma.verification.deleteMany({ where: { identifier: normalizedEmail } })
    await prisma.verification.create({
      data: {
        identifier: normalizedEmail,
        value: otp,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
    })

    // Send email
    const emailSent = await sendVerificationEmail(normalizedEmail, otp)
    if (!emailSent) {
      console.error(`[RESEND] Failed to send verification email to ${normalizedEmail}`)
      return NextResponse.json(
        { success: false, message: 'Failed to send verification email. Please try again later.' },
        { status: 503 }
      )
    }

    console.log(`[RESEND] ✅ Verification code resent to ${normalizedEmail}`)
    return NextResponse.json({
      success: true,
      message: 'A new verification code has been sent to your email.',
      email: normalizedEmail,
    })
  } catch (error: any) {
    console.error('[RESEND] Error:', error?.message || error)
    return NextResponse.json(
      { success: false, message: 'Failed to resend code. Please try again.' },
      { status: 500 }
    )
  }
}
