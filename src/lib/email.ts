import nodemailer from 'nodemailer'

type OtpPurpose = 'verification' | 'password-reset'

const otpEmailContent: Record<OtpPurpose, { subject: string; title: string }> = {
    verification: {
        subject: 'Email Verification - Coaching Center',
        title: 'Email Verification',
    },
    'password-reset': {
        subject: 'Password Reset Code - Coaching Center',
        title: 'Password Reset',
    },
}

function getTransporter() {
    const user = process.env.SMTP_EMAIL?.trim()
    const pass = process.env.SMTP_PASSWORD?.replace(/\s+/g, '')

    if (!user || !pass) {
        return null
    }

    // Direct SSL configuration on port 465 is significantly more reliable
    // than service: 'gmail' (port 587 STARTTLS) in serverless environments like Vercel
    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user,
            pass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 5000,
        socketTimeout: 15000,
    })
}

async function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

export async function sendVerificationEmail(
    email: string,
    otp: string,
    purpose: OtpPurpose = 'verification',
    expiresInMinutes = purpose === 'password-reset' ? 10 : 5
) {
    const { subject, title } = otpEmailContent[purpose]

    const transporter = getTransporter()
    
    if (!transporter) {
        console.warn(`[EMAIL] ⚠️ SMTP credentials not configured. Cannot send email to ${email}.`)
        console.warn(`[EMAIL] Set SMTP_EMAIL and SMTP_PASSWORD in .env or Vercel Environment Variables.`)
        if (process.env.NODE_ENV !== 'production') {
            console.log(`[EMAIL] [DEV MODE] ${purpose} OTP for ${email}: ${otp}`)
            // Return true in dev mode so registration flow continues locally
            return true
        }
        return false
    }

    const htmlContent = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
          <div style="background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 30px 20px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">📚 Coaching Center</h1>
          </div>
          <div style="padding: 30px 20px;">
            <h2 style="color: #1f2937; margin: 0 0 10px;">${title}</h2>
            <p style="color: #4b5563; font-size: 15px;">Your verification code is:</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 12px; text-align: center; margin: 20px 0;">
              <h1 style="color: #2563eb; letter-spacing: 6px; margin: 0; font-size: 36px; font-family: monospace;">${otp}</h1>
            </div>
            <p style="color: #6b7280; font-size: 14px;">⏰ This code expires in <strong>${expiresInMinutes} minutes</strong>.</p>
            <p style="color: #9ca3af; font-size: 12px; margin-top: 20px;">If you didn't request this, please ignore this email.</p>
          </div>
          <div style="background: #f9fafb; padding: 15px 20px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">© ${new Date().getFullYear()} Coaching Center. All rights reserved.</p>
          </div>
        </div>
      `

    const maxRetries = 2
    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
        try {
            console.log(`[EMAIL] Sending ${purpose} email to ${email} (attempt ${attempt})...`)

            await transporter.sendMail({
                from: `"Coaching Center" <${process.env.SMTP_EMAIL}>`,
                to: email,
                subject,
                html: htmlContent,
            })

            console.log(`[EMAIL] ✅ ${purpose} email sent successfully to ${email}`)
            return true
        } catch (error: any) {
            console.error(`[EMAIL] ❌ Attempt ${attempt} failed for ${email}:`, error?.message || error)
            
            // Log specific Gmail errors for debugging
            if (error?.responseCode) {
                console.error(`[EMAIL] SMTP Response Code: ${error.responseCode}`)
            }
            if (error?.code === 'EAUTH') {
                console.error(`[EMAIL] ⚠️ Authentication failed. Check SMTP_EMAIL and SMTP_PASSWORD (use App Password for Gmail).`)
                console.log(`\n==================================================`)
                console.log(`🔑 [DEV OTP FALLBACK] ${purpose} code for ${email}: ${otp}`)
                console.log(`==================================================\n`)
                // Don't retry on auth failures
                return false
            }
            if (error?.code === 'ECONNREFUSED' || error?.code === 'ESOCKET') {
                console.error(`[EMAIL] ⚠️ Connection refused. Gmail SMTP may be blocked in this environment.`)
                console.log(`\n==================================================`)
                console.log(`🔑 [DEV OTP FALLBACK] ${purpose} code for ${email}: ${otp}`)
                console.log(`==================================================\n`)
            }

            if (attempt <= maxRetries) {
                console.log(`[EMAIL] Retrying in 1 second...`)
                await sleep(1000)
            } else {
                console.error(`[EMAIL] ❌ All ${maxRetries + 1} attempts failed for ${email}`)
                console.log(`\n==================================================`)
                console.log(`🔑 [DEV OTP FALLBACK] ${purpose} code for ${email}: ${otp}`)
                console.log(`==================================================\n`)
                return false
            }
        }
    }
    
    return false
}

export async function sendPasswordResetEmail(
    email: string,
    resetLink: string
) {
    try {
        const transporter = getTransporter()
        
        if (!transporter) {
            console.warn(`[EMAIL] ⚠️ SMTP credentials not configured. Cannot send reset email to ${email}.`)
            if (process.env.NODE_ENV !== 'production') {
                console.log(`[EMAIL] [DEV MODE] Reset link for ${email}: ${resetLink}`)
                return true
            }
            return false
        }

        console.log(`[EMAIL] Sending password reset email to ${email}...`)

        await transporter.sendMail({
            from: `"Coaching Center" <${process.env.SMTP_EMAIL}>`,
            to: email,
            subject: 'Password Reset - Coaching Center',
            html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
          <div style="background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 30px 20px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">📚 Coaching Center</h1>
          </div>
          <div style="padding: 30px 20px;">
            <h2 style="color: #1f2937; margin: 0 0 10px;">Password Reset Request</h2>
            <p style="color: #4b5563; font-size: 15px;">Click the button below to reset your password:</p>
            <div style="text-align: center; margin: 25px 0;">
              <a href="${resetLink}" style="background: linear-gradient(135deg, #2563eb, #4f46e5); color: white; padding: 14px 36px; border-radius: 10px; text-decoration: none; display: inline-block; font-weight: 600; font-size: 15px;">Reset Password</a>
            </div>
            <p style="color: #6b7280; font-size: 14px;">⏰ This link expires in <strong>1 hour</strong>.</p>
            <p style="color: #9ca3af; font-size: 12px; margin-top: 20px;">If you didn't request this, please ignore this email.</p>
          </div>
          <div style="background: #f9fafb; padding: 15px 20px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">© ${new Date().getFullYear()} Coaching Center. All rights reserved.</p>
          </div>
        </div>
      `,
        })

        console.log(`[EMAIL] ✅ Password reset email sent successfully to ${email}`)
        return true
    } catch (error: any) {
        console.error(`[EMAIL] ❌ Failed to send password reset email to ${email}:`, error?.message || error)
        return false
    }
}
