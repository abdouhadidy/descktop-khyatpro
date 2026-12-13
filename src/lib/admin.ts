// Source wahda l-email dyal l-super admin.
// Khassek tkoun NEXT_PUBLIC_ADMIN_EMAIL m7ddda f Vercel w f .env.local
export function isAdminEmail(email?: string | null): boolean {
  const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || '').trim().toLowerCase()
  if (!adminEmail || !email) return false
  return email.trim().toLowerCase() === adminEmail
}
