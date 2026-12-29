import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { prisma } from '@/lib/prisma'

/**
 * Purpose-scoped, hashed one-time codes.
 *
 * Previously OTPs were stored in plaintext with a bare email identifier, so a
 * registration code also worked as a password-reset code and guesses were
 * unlimited. Now: identifier is `verify:<email>` or `reset:<email>`, only the
 * SHA-256 hash is stored, and a code is invalidated after 5 wrong attempts.
 */

export type OtpPurpose = 'verify' | 'reset'
export const OTP_MAX_ATTEMPTS = 5

export function createOtp(): string {
  return randomInt(100000, 1000000).toString()
}

export function otpIdentifier(purpose: OtpPurpose, email: string): string {
  return `${purpose}:${email.trim().toLowerCase()}`
}

export function hashOtp(otp: string): string {
  return createHash('sha256').update(otp).digest('hex')
}

export async function issueOtp(purpose: OtpPurpose, email: string, ttlMinutes: number): Promise<string> {
  const otp = createOtp()
  const identifier = otpIdentifier(purpose, email)
  await prisma.verification.deleteMany({ where: { identifier } })
  await prisma.verification.create({
    data: {
      identifier,
      value: hashOtp(otp),
      attempts: 0,
      expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000),
    },
  })
  return otp
}

export type OtpCheck = 'ok' | 'invalid' | 'expired' | 'locked'

export async function checkOtp(purpose: OtpPurpose, email: string, otp: string): Promise<OtpCheck> {
  const identifier = otpIdentifier(purpose, email)
  const verification = await prisma.verification.findFirst({ where: { identifier } })
  if (!verification) return 'invalid'
  if (verification.expiresAt < new Date()) {
    await prisma.verification.deleteMany({ where: { identifier } })
    return 'expired'
  }
  if ((verification.attempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    await prisma.verification.deleteMany({ where: { identifier } })
    return 'locked'
  }
  const candidate = Buffer.from(hashOtp(otp.trim()))
  const stored = Buffer.from(verification.value)
  const matches = candidate.length === stored.length && timingSafeEqual(candidate, stored)
  if (!matches) {
    const attempts = (verification.attempts ?? 0) + 1
    if (attempts >= OTP_MAX_ATTEMPTS) {
      await prisma.verification.deleteMany({ where: { identifier } })
      return 'locked'
    }
    await prisma.verification.update({
      where: { id: verification.id },
      data: { attempts },
    })
    return 'invalid'
  }
  await prisma.verification.deleteMany({ where: { identifier } })
  return 'ok'
}

/** True if a code for this purpose/email was issued within `seconds`. */
export async function otpRecentlyIssued(
  purpose: OtpPurpose,
  email: string,
  ttlMinutes: number,
  seconds: number
): Promise<boolean> {
  const recent = await prisma.verification.findFirst({
    where: {
      identifier: otpIdentifier(purpose, email),
      expiresAt: { gt: new Date(Date.now() + (ttlMinutes * 60 - seconds) * 1000) },
    },
    select: { id: true },
  })
  return Boolean(recent)
}
