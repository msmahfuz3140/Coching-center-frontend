import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const limit = Math.min(500, Math.max(1, Number(searchParams.get('limit')) || 200))
    const where = { email: { notIn: ['asif@gmail.com'] } }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        isBlocked: true,
        image: true,
        createdAt: true,
        updatedAt: true,
      },
      }),
      prisma.user.count({ where }),
    ])

    // Admin data: never cached by browsers or the CDN.
    return NextResponse.json(
      { success: true, users, total, page, limit },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (error) {
    console.error('Get users error', error)
    return NextResponse.json({ success: false, message: 'Failed to load users.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    const userId = typeof body?.userId === 'string' ? body.userId : ''
    const role = body?.role
    const action = body?.action

    if (!userId) {
      return NextResponse.json({ success: false, message: 'User ID is required.' }, { status: 400 })
    }

    if (userId === session.user.id && (action === 'BLOCK' || action === 'DELETE' || (role && role !== userRole))) {
      return NextResponse.json(
        { success: false, message: 'You cannot block, delete or demote your own account.' },
        { status: 400 }
      )
    }

    // Protect master admins
    const targetUser = await prisma.user.findUnique({ where: { id: userId } })
    if (
      !targetUser ||
      ['asif@gmail.com', 'polytechniceducationcc@gmail.com'].includes(targetUser.email.toLowerCase())
    ) {
      return NextResponse.json(
        { success: false, message: 'This master admin account is protected and cannot be modified or deleted.' },
        { status: 403 }
      )
    }

    // action: 'BLOCK' | 'UNBLOCK' | 'DELETE'
    if (action) {
      if (action === 'BLOCK') {
        const updatedUser = await prisma.user.update({
          where: { id: userId },
          data: { isBlocked: true },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            emailVerified: true,
            isBlocked: true,
            image: true,
            createdAt: true,
            updatedAt: true,
          },
        })

        await prisma.session.deleteMany({ where: { userId } })
        return NextResponse.json({ success: true, user: updatedUser })
      }

      if (action === 'UNBLOCK') {
        const updatedUser = await prisma.user.update({
          where: { id: userId },
          data: { isBlocked: false },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            emailVerified: true,
            isBlocked: true,
            image: true,
            createdAt: true,
            updatedAt: true,
          },
        })

        return NextResponse.json({ success: true, user: updatedUser })
      }

      if (action === 'DELETE') {
        await prisma.session.deleteMany({ where: { userId } })
        await prisma.user.delete({ where: { id: userId } })
        return NextResponse.json({ success: true, deletedUserId: userId })
      }

      return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 })
    }

    if (!role) {
      return NextResponse.json({ success: false, message: 'Role is required.' }, { status: 400 })
    }
    if (!['ADMIN', 'STUDENT', 'superadmin'].includes(role)) {
      return NextResponse.json({ success: false, message: 'Invalid role.' }, { status: 400 })
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        image: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await prisma.session.deleteMany({ where: { userId } })
    return NextResponse.json({ success: true, user: updatedUser })
  } catch (error) {
    console.error('Update user error', error)
    return NextResponse.json({ success: false, message: 'Failed to update user.' }, { status: 500 })
  }
}