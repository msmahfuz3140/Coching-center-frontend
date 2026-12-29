import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

/**
 * SECURITY: this endpoint creates/promotes admin accounts. It was previously
 * callable by anyone. It now only runs when ADMIN_SEED_SECRET is configured
 * AND the caller sends it in the x-admin-seed-secret header. Rotate every
 * seeded admin password and delete this route once seeding is done.
 */
export async function POST(request: Request) {
  const configuredSecret = process.env.ADMIN_SEED_SECRET
  const providedSecret = request.headers.get('x-admin-seed-secret') || ''
  const { timingSafeEqual } = await import('node:crypto')
  const authorized =
    !!configuredSecret &&
    configuredSecret.length >= 24 &&
    providedSecret.length === configuredSecret.length &&
    timingSafeEqual(Buffer.from(providedSecret), Buffer.from(configuredSecret))
  if (!authorized) {
    return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  }
  try {
    // 1. Seed / Ensure 'polytechniceducationcc@gmail.com' master admin
    const polytechnicEmail = 'polytechniceducationcc@gmail.com'
    const polytechnicDefaultPass = '31403140'
    const polytechnicHashed = await bcrypt.hash(polytechnicDefaultPass, 10)

    let polytechnicUser = await prisma.user.findUnique({ where: { email: polytechnicEmail } })

    if (!polytechnicUser) {
      polytechnicUser = await prisma.user.create({
        data: {
          name: 'Polytechnic Education Admin',
          email: polytechnicEmail,
          username: 'polytechnic',
          role: 'ADMIN',
          emailVerified: true,
          isBlocked: false,
        },
      })
    } else {
      // Always guarantee role is ADMIN, emailVerified is true, and not blocked
      await prisma.user.update({
        where: { id: polytechnicUser.id },
        data: {
          role: 'ADMIN',
          emailVerified: true,
          isBlocked: false,
          username: polytechnicUser.username || 'polytechnic',
        },
      })
    }

    const existingPolytechnicAccount = await prisma.account.findFirst({
      where: { userId: polytechnicUser.id, providerId: 'credential' },
    })

    if (!existingPolytechnicAccount) {
      // Only set initial password if account doesn't exist yet
      await prisma.account.create({
        data: {
          accountId: `credential:${polytechnicEmail}`,
          providerId: 'credential',
          userId: polytechnicUser.id,
          password: polytechnicHashed,
        },
      })
    }

    // 2. Seed 'admin123'
    const adminEmail = 'admin123@coaching.dev'
    let adminUser = await prisma.user.findUnique({ where: { email: adminEmail } })

    if (!adminUser) {
      const salt1 = await bcrypt.genSalt(10)
      const adminHashedPassword = await bcrypt.hash('admin12321', salt1)
      adminUser = await prisma.user.create({
        data: {
          name: 'admin123',
          email: adminEmail,
          username: 'admin123',
          role: 'ADMIN',
          emailVerified: true,
          isBlocked: false,
        },
      })
      await prisma.account.create({
        data: {
          accountId: `credential:${adminEmail}`,
          providerId: 'credential',
          userId: adminUser.id,
          password: adminHashedPassword,
        },
      })
    } else {
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { role: 'ADMIN', emailVerified: true, isBlocked: false },
      })
    }

    // 3. Seed 'mahfuz'
    const mahfuzEmail = 'mahfuz@coaching.dev'
    let mahfuzUser = await prisma.user.findUnique({ where: { email: mahfuzEmail } })

    if (!mahfuzUser) {
      const salt2 = await bcrypt.genSalt(10)
      const mahfuzHashedPassword = await bcrypt.hash('31403140', salt2)
      mahfuzUser = await prisma.user.create({
        data: {
          name: 'Mahfuz Admin',
          email: mahfuzEmail,
          username: 'mahfuz',
          role: 'ADMIN',
          emailVerified: true,
          isBlocked: false,
        },
      })
      await prisma.account.create({
        data: {
          accountId: `credential:${mahfuzEmail}`,
          providerId: 'credential',
          userId: mahfuzUser.id,
          password: mahfuzHashedPassword,
        },
      })
    } else {
      await prisma.user.update({
        where: { id: mahfuzUser.id },
        data: { role: 'ADMIN', emailVerified: true, isBlocked: false },
      })
    }

    // 4. Personal admin account (works with email OR username login)
    const personalEmail = 'mdmahfuzulhaque3140@gmil.com'
    const personalUsername = 'mdmahfuzulhaque3140'
    const personalPassword = '31403140'

    let personalUser = await prisma.user.findUnique({ where: { email: personalEmail } })

    if (!personalUser) {
      const usernameTaken = await prisma.user.findFirst({
        where: { username: personalUsername },
        select: { id: true },
      })
      personalUser = await prisma.user.create({
        data: {
          name: 'MD Mahfuzul Haque',
          email: personalEmail,
          username: usernameTaken ? `${personalUsername}1` : personalUsername,
          role: 'ADMIN',
          emailVerified: true,
          isBlocked: false,
        },
      })
    } else {
      await prisma.user.update({
        where: { id: personalUser.id },
        data: {
          role: 'ADMIN',
          emailVerified: true,
          isBlocked: false,
          username: personalUser.username || personalUsername,
        },
      })
    }

    const existingPersonalAccount = await prisma.account.findFirst({
      where: { userId: personalUser.id, providerId: 'credential' },
    })

    if (!existingPersonalAccount) {
      const personalHashed = await bcrypt.hash(personalPassword, 10)
      await prisma.account.create({
        data: {
          accountId: `credential:${personalEmail}`,
          providerId: 'credential',
          userId: personalUser.id,
          password: personalHashed,
        },
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Admin accounts verified/seeded successfully without overriding existing passwords.',
      admins: [
        { username: 'polytechnic', email: polytechnicEmail },
        { username: 'admin123', email: adminEmail },
        { username: 'mahfuz', email: mahfuzEmail },
        { username: personalUser.username || personalUsername, email: personalEmail },
      ],
    })
  } catch (error) {
    console.error('Seed admin error', error)
    return NextResponse.json({ success: false, message: 'Failed to seed admin.' }, { status: 500 })
  }
}
