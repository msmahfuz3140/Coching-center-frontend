import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { sendVerificationEmail } from '@/lib/email'

function createOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, email, password, username } = body

    console.log(`[REGISTER] Starting registration for email: ${email}`)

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

    console.log(`[REGISTER] Checking existing user for ${normalizedEmail}`)
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } })

    const otp = createOtp()
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    if (existingUser) {
      if (existingUser.emailVerified) {
        return NextResponse.json(
          { success: false, message: 'An account with this email already exists.' },
          { status: 409 }
        )
      }

      console.log(`[REGISTER] Updating existing unverified user ${normalizedEmail}`)

      // Update existing unverified user
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { 
          name: String(name).trim(),
          username: normalizedUsername
        },
      })

      const existingAccount = await prisma.account.findFirst({ where: { userId: existingUser.id, providerId: 'credential' } })
      if (existingAccount) {
        await prisma.account.update({
          where: { id: existingAccount.id },
          data: { password: hashedPassword },
        })
      } else {
        await prisma.account.create({
          data: {
            accountId: `credential:${normalizedEmail}`,
            providerId: 'credential',
            userId: existingUser.id,
            password: hashedPassword,
          },
        })
      }

      await prisma.verification.deleteMany({ where: { identifier: normalizedEmail } })
      await prisma.verification.create({
        data: {
          identifier: normalizedEmail,
          value: otp,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      })

      console.log(`[REGISTER] Sending verification email to ${normalizedEmail}`)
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

      console.log(`[REGISTER] ✅ Registration completed for ${normalizedEmail}`)
      return NextResponse.json({ success: true, message: 'Verification code sent to your email.', email: normalizedEmail })
    }

    // Create new user
    console.log(`[REGISTER] Creating new user for ${normalizedEmail}`)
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

    await prisma.verification.deleteMany({ where: { identifier: normalizedEmail } })
    await prisma.verification.create({
      data: {
        identifier: normalizedEmail,
        value: otp,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    })

    console.log(`[REGISTER] Sending verification email to ${normalizedEmail}`)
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

    console.log(`[REGISTER] ✅ New user registration completed for ${normalizedEmail}`)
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
