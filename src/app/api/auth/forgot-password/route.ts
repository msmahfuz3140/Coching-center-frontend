import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'

function createOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const rawInput = body.email || body.identifier || body.phone || ''

    if (!rawInput) {
      return NextResponse.json({ success: false, message: 'Email, Phone or Username is required.' }, { status: 400 })
    }

    const trimmedInput = String(rawInput).trim()
    const normalizedInput = trimmedInput.toLowerCase()

    // Find user by email, username, or phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedInput },
          { username: normalizedInput },
          { phone: trimmedInput },
        ],
      },
    })

    if (!user || !user.email) {
      // Return safe message so existence of account cannot be easily enumerated
      return NextResponse.json({
        success: true,
        message: 'If that account exists, a reset code has been sent to the registered email.',
      })
    }

    const targetEmail = user.email.toLowerCase()
    const otp = createOtp()

    // Delete existing verification tokens for this account
    await prisma.verification.deleteMany({
      where: {
        identifier: { in: [targetEmail, normalizedInput, trimmedInput] },
      },
    })

    // Store verification token for target email
    await prisma.verification.create({
      data: {
        identifier: targetEmail,
        value: otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    })

    // Also store for input identifier if different (e.g. phone or username)
    if (normalizedInput !== targetEmail) {
      await prisma.verification.create({
        data: {
          identifier: normalizedInput,
          value: otp,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      })
    }

    console.log(`[FORGOT PASSWORD] Generated OTP for ${targetEmail}: ${otp}`)
    const emailSent = await sendVerificationEmail(targetEmail, otp, 'password-reset')

    if (!emailSent) {
      // In development or if SMTP is failing, allow test to continue by returning dev-mode message
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`[FORGOT PASSWORD] ⚠️ Email sending failed, but in dev mode OTP was logged to console: ${otp}`)
        return NextResponse.json({
          success: true,
          email: targetEmail,
          message: `If that account exists, a reset code has been sent. (Dev mode: Check terminal console for OTP: ${otp})`,
        })
      }

      return NextResponse.json(
        { success: false, message: 'Failed to send reset email. Please check your SMTP configuration.' },
        { status: 503 }
      )
    }

    return NextResponse.json({
      success: true,
      email: targetEmail,
      message: 'If that email exists, a reset code has been sent. Check your inbox and spam folder.',
    })
  } catch (error) {
    console.error('Forgot password error', error)
    return NextResponse.json({ success: false, message: 'Failed to process password reset.' }, { status: 500 })
  }
}
