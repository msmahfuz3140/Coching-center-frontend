import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import { checkOtp } from '@/lib/otp'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`verify:${clientIp(request)}`, 20, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    const body = await request.json().catch(() => null)
    const email = body?.email
    const otp = body?.otp
    if (!email || !otp) {
      return NextResponse.json({ success: false, message: 'Email and OTP are required.' }, { status: 400 })
    }
    const normalizedEmail = String(email).trim().toLowerCase()
    const accountLimit = checkRateLimit(`verify-acct:${normalizedEmail}`, 10, 10 * 60_000)
    if (!accountLimit.allowed) return rateLimitResponse(accountLimit.retryAfterSeconds)

    const result = await checkOtp('verify', normalizedEmail, String(otp))
    if (result === 'expired') {
      return NextResponse.json({ success: false, message: 'Verification code has expired.' }, { status: 400 })
    }
    if (result !== 'ok') {
      return NextResponse.json({ success: false, message: 'Invalid verification code.' }, { status: 400 })
    }

    await prisma.user.update({
      where: { email: normalizedEmail },
      data: { emailVerified: true },
    })
    return NextResponse.json({ success: true, message: 'Email verified successfully.' })
  } catch (error) {
    console.error('Verification error', error)
    return NextResponse.json({ success: false, message: 'Failed to verify email.' }, { status: 500 })
  }
}
