import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'app.vercel.khayatpro1.twa',
          sha256_cert_fingerprints: [
            'C1:DC:3F:FE:8F:51:BD:9E:11:F4:66:6C:57:F5:87:52:F6:28:A0:61:30:7C:FB:1A:49:01:43:30:12:4E:35:D6',
          ],
        },
      },
    ],
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600',
      },
    }
  )
}
