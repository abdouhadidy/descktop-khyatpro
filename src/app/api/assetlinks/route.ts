import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'app.vercel.khayatpro.twa',
          sha256_cert_fingerprints: [
            'E8:F3:61:65:02:6D:F5:A5:7F:C4:5D:31:74:7B:46:36:1F:DF:BB:E1:50:5C:EC:0E:C4:28:68:40:0B:EB:B9:4A',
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