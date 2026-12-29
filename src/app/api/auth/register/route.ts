import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'
import { issueOtp } from '@/lib/otp'

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`register:${clientIp(request)}`, 10, 60_000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds)
    const body = await request.json()
    const { name, email, password, username } = body


    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'Name, email, and password are required.' },
        { status: 400 }
      )
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { success: false, message: 'Password must be at least 6 characters.' },
        { status: 400 }
      )
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    
    let normalizedUsername = null
    if (username) {
      normalizedUsername = String(username).trim().toLowerCase()
      if (!/^[a-zA-Z0-9_]{3,20}$/.test(normalizedUsername)) {
        return NextResponse.json(
          { success: false, message: 'Username must be 3-20 characters long and contain only letters, numbers, or underscores.' },
          { status: 400 }
        )
      }
      
      const existingUsernameUser = await prisma.user.findFirst({
        where: {
          username: normalizedUsername,
          email: { not: normalizedEmail }
        }
      })
      if (existingUsernameUser) {
        return NextResponse.json(
          { success: false, message: 'Username is already taken.' },
          { status: 409 }
        )
      }
    }

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } })

    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    if (existingUser) {
      if (existingUser.emailVerified) {
        return NextResponse.json(
          { success: false, message: 'An account with this email already exists.' },
          { status: 409 }
        )
      }
      // SECURITY: never overwrite an existing unverified account's name,
      // username or password from an unauthenticated request (pre-hijack).
      // Only resend a fresh verification code to the account's email; the
      // original password stays valid once the owner verifies.
      const otp = await issueOtp('verify', normalizedEmail, 5)
      const emailSent = await sendVerificationEmail(normalizedEmail, otp)
      return NextResponse.json({
        success: true,
        message: emailSent
          ? 'Verification code sent to your email.'
          : 'Account exists but email sending failed. Please use "Resend Code".',
        email: normalizedEmail,
        ...(emailSent ? {} : { emailFailed: true }),
      })
    }

    // Create new user
    const user = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        username: normalizedUsername,
        role: 'STUDENT',
        emailVerified: false,
      },
    })

    await prisma.account.create({
      data: {
        accountId: `credential:${normalizedEmail}`,
        providerId: 'credential',
        userId: user.id,
        password: hashedPassword,
      },
    })

    const otp = await issueOtp('verify', normalizedEmail, 5)

    const emailSent = await sendVerificationEmail(normalizedEmail, otp)
    if (!emailSent) {
      console.error(`[REGISTER] ❌ Failed to send verification email to ${normalizedEmail}`)
      // Still return success since account was created - user can use resend
      return NextResponse.json({
        success: true,
        message: 'Account created but email sending failed. Please use "Resend Code" to get your verification code.',
        email: normalizedEmail,
        emailFailed: true,
      })
    }

    return NextResponse.json({ success: true, message: 'Verification code sent to your email.', email: normalizedEmail })
  } catch (error: any) {
    console.error('[REGISTER] ❌ Registration error:', error?.message || error)
    console.error('[REGISTER] Full error:', JSON.stringify(error, null, 2))
    
    // Handle specific Prisma errors
    if (error?.code === 'P2002') {
      const target = error?.meta?.target
      if (target?.includes('email')) {
        return NextResponse.json(
          { success: false, message: 'An account with this email already exists.' },
          { status: 409 }
        )
      }
      if (target?.includes('username')) {
        return NextResponse.json(
          { success: false, message: 'This username is already taken.' },
          { status: 409 }
        )
      }
    }

    return NextResponse.json(
      { success: false, message: 'Failed to create account. Please try again.' },
      { status: 500 }
    )
  }
}
