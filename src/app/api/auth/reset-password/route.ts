import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import { checkOtp } from '@/lib/otp'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`reset:${clientIp(request)}`, 20, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    const body = await request.json().catch(() => null)
    const email = body?.email
    const otp = body?.otp
    const password = body?.password
    if (!email || !otp || !password) {
      return NextResponse.json({ success: false, message: 'Email/ID, OTP, and password are required.' }, { status: 400 })
    }
    if (String(password).length < 8) {
      return NextResponse.json({ success: false, message: 'Password must be at least 8 characters.' }, { status: 400 })
    }
    const trimmedInput = String(email).trim()
    const normalizedInput = trimmedInput.toLowerCase()
    const accountLimit = checkRateLimit(`reset-acct:${normalizedInput}`, 10, 10 * 60_000)
    if (!accountLimit.allowed) return rateLimitResponse(accountLimit.retryAfterSeconds)

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedInput }, { username: normalizedInput }, { phone: trimmedInput }],
      },
    })
    if (!user) {
      return NextResponse.json({ success: false, message: 'Invalid reset code.' }, { status: 400 })
    }
    const targetEmail = user.email.toLowerCase()
    const result = await checkOtp('reset', targetEmail, String(otp))
    if (result === 'expired') {
      return NextResponse.json({ success: false, message: 'Reset code has expired.' }, { status: 400 })
    }
    if (result !== 'ok') {
      return NextResponse.json({ success: false, message: 'Invalid reset code.' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(String(password), 10)
    const accountUpdate = await prisma.account.updateMany({
      where: { userId: user.id, providerId: 'credential' },
      data: { password: hashedPassword },
    })
    if (accountUpdate.count === 0) {
      await prisma.account.create({
        data: {
          accountId: `credential:${targetEmail}`,
          providerId: 'credential',
          userId: user.id,
          password: hashedPassword,
        },
      })
    }
    // Revoke all existing sessions so a stolen session dies with the reset.
    await prisma.session.deleteMany({ where: { userId: user.id } })
    return NextResponse.json({ success: true, message: 'Password reset successfully. Please log in.' })
  } catch (error) {
    console.error('Reset password error', error)
    return NextResponse.json({ success: false, message: 'Failed to reset password.' }, { status: 500 })
  }
}
