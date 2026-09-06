import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const { email, otp, password } = await request.json()

    if (!email || !otp || !password) {
      return NextResponse.json({ success: false, message: 'Email/ID, OTP, and password are required.' }, { status: 400 })
    }

    const trimmedInput = String(email).trim()
    const normalizedInput = trimmedInput.toLowerCase()
    const cleanOtp = String(otp).trim()

    // Find the user by email, username, or phone
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedInput },
          { username: normalizedInput },
          { phone: trimmedInput },
        ],
      },
    })

    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found.' }, { status: 404 })
    }

    const targetEmail = user.email.toLowerCase()

    // Find verification code matching target email or input identifier
    const verification = await prisma.verification.findFirst({
      where: {
        identifier: { in: [targetEmail, normalizedInput, trimmedInput] },
        value: cleanOtp,
      },
    })

    if (!verification) {
      return NextResponse.json({ success: false, message: 'Invalid reset code.' }, { status: 400 })
    }

    if (verification.expiresAt < new Date()) {
      return NextResponse.json({ success: false, message: 'Reset code has expired.' }, { status: 400 })
    }

    const hashedPassword = bcrypt.hashSync(String(password), 10)

    // Update credential account password
    const accountUpdate = await prisma.account.updateMany({
      where: { userId: user.id, providerId: 'credential' },
      data: { password: hashedPassword },
    })

    // If no credential account existed, create one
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

    // Clean up used verification codes
    await prisma.verification.deleteMany({
      where: {
        identifier: { in: [targetEmail, normalizedInput, trimmedInput] },
      },
    })

    return NextResponse.json({ success: true, message: 'Password reset successfully. You can sign in now.' })
  } catch (error) {
    console.error('Reset password error', error)
    return NextResponse.json({ success: false, message: 'Failed to reset password.' }, { status: 500 })
  }
}
