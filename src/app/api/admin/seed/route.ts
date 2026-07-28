import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    // 1. Seed 'admin123'
    const adminEmail = 'admin123@coaching.dev'
    const salt1 = await bcrypt.genSalt(10)
    const adminHashedPassword = await bcrypt.hash('admin12321', salt1)

    let adminUser = await prisma.user.findUnique({ where: { email: adminEmail } })

    if (!adminUser) {
      adminUser = await prisma.user.create({
        data: {
          name: 'admin123',
          email: adminEmail,
          username: 'admin123',
          role: 'ADMIN',
          emailVerified: true,
        },
      })
    } else {
      // Update role and details to ensure it is admin
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { role: 'ADMIN', emailVerified: true, username: 'admin123' }
      })
    }

    const existingAdminAccount = await prisma.account.findFirst({
      where: { userId: adminUser.id, providerId: 'credential' }
    })

    if (existingAdminAccount) {
      await prisma.account.update({
        where: { id: existingAdminAccount.id },
        data: { password: adminHashedPassword }
      })
    } else {
      await prisma.account.create({
        data: {
          accountId: `credential:${adminEmail}`,
          providerId: 'credential',
          userId: adminUser.id,
          password: adminHashedPassword,
        },
      })
    }

    // 2. Seed 'mahfuz'
    const mahfuzEmail = 'mahfuz@coaching.dev'
    const salt2 = await bcrypt.genSalt(10)
    const mahfuzHashedPassword = await bcrypt.hash('31403140', salt2)

    let mahfuzUser = await prisma.user.findUnique({ where: { email: mahfuzEmail } })

    if (!mahfuzUser) {
      mahfuzUser = await prisma.user.create({
        data: {
          name: 'Mahfuz Admin',
          email: mahfuzEmail,
          username: 'mahfuz',
          role: 'ADMIN',
          emailVerified: true,
        },
      })
    } else {
      // Update role and details to ensure it is admin
      await prisma.user.update({
        where: { id: mahfuzUser.id },
        data: { role: 'ADMIN', emailVerified: true, username: 'mahfuz' }
      })
    }

    const existingMahfuzAccount = await prisma.account.findFirst({
      where: { userId: mahfuzUser.id, providerId: 'credential' }
    })

    if (existingMahfuzAccount) {
      await prisma.account.update({
        where: { id: existingMahfuzAccount.id },
        data: { password: mahfuzHashedPassword }
      })
    } else {
      await prisma.account.create({
        data: {
          accountId: `credential:${mahfuzEmail}`,
          providerId: 'credential',
          userId: mahfuzUser.id,
          password: mahfuzHashedPassword,
        },
      })
    }

    return NextResponse.json({
      success: true,
      message: 'Admin accounts seeded/updated successfully.',
      admins: [
        { username: 'admin123', email: adminEmail },
        { username: 'mahfuz', email: mahfuzEmail }
      ]
    })
  } catch (error) {
    console.error('Seed admin error', error)
    return NextResponse.json({ success: false, message: 'Failed to seed admin.' }, { status: 500 })
  }
}
