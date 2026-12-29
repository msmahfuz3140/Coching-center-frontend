import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import { issueOtp, otpRecentlyIssued } from '@/lib/otp'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'

const GENERIC = {
  success: true,
  message: 'If an unverified account exists for this email, a new verification code has been sent.',
}

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`resend:${clientIp(request)}`, 10, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    const body = await request.json().catch(() => null)
    if (!body?.email) {
      return NextResponse.json({ success: false, message: 'Email is required.' }, { status: 400 })
    }
    const normalizedEmail = String(body.email).trim().toLowerCase()
    const accountLimit = checkRateLimit(`resend-acct:${normalizedEmail}`, 5, 10 * 60_000)
    if (!accountLimit.allowed) return rateLimitResponse(accountLimit.retryAfterSeconds)

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    // Uniform response: do not reveal whether the account exists/is verified.
    if (!user || user.emailVerified) return NextResponse.json(GENERIC)
    if (await otpRecentlyIssued('verify', normalizedEmail, 5, 30)) {
      return NextResponse.json(
        { success: false, message: 'Please wait before requesting a new code.' },
        { status: 429 }
      )
    }
    const otp = await issueOtp('verify', normalizedEmail, 5)
    const emailSent = await sendVerificationEmail(normalizedEmail, otp)
    if (!emailSent) {
      return NextResponse.json(
        { success: false, message: 'Failed to send verification email. Please try again later.' },
        { status: 503 }
      )
    }
    return NextResponse.json(GENERIC)
  } catch (error) {
    console.error('Resend code error', error)
    return NextResponse.json({ success: false, message: 'Failed to resend code. Please try again.' }, { status: 500 })
  }
}
