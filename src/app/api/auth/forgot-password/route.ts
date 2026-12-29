import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import { issueOtp, otpRecentlyIssued } from '@/lib/otp'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'

const GENERIC = {
  success: true,
  message: 'If that account exists, a reset code has been sent to the registered email.',
}

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`forgot:${clientIp(request)}`, 10, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    const body = await request.json().catch(() => null)
    const rawInput = body?.email || body?.identifier || body?.phone || ''
    if (!rawInput) {
      return NextResponse.json({ success: false, message: 'Email, Phone or Username is required.' }, { status: 400 })
    }
    const trimmedInput = String(rawInput).trim()
    const normalizedInput = trimmedInput.toLowerCase()
    const accountLimit = checkRateLimit(`forgot-acct:${normalizedInput}`, 5, 10 * 60_000)
    if (!accountLimit.allowed) return rateLimitResponse(accountLimit.retryAfterSeconds)

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedInput }, { username: normalizedInput }, { phone: trimmedInput }],
      },
    })
    // Uniform response either way; never echo the account's real email.
    if (!user || !user.email) return NextResponse.json(GENERIC)

    const targetEmail = user.email.toLowerCase()
    // Cooldown prevents email bombing and invalidating the victim's live code.
    if (await otpRecentlyIssued('reset', targetEmail, 10, 60)) {
      return NextResponse.json(GENERIC)
    }
    const otp = await issueOtp('reset', targetEmail, 10)
    await sendVerificationEmail(targetEmail, otp, 'password-reset')
    return NextResponse.json(GENERIC)
  } catch (error) {
    console.error('Forgot password error', error)
    return NextResponse.json({ success: false, message: 'Failed to process password reset request.' }, { status: 500 })
  }
}
