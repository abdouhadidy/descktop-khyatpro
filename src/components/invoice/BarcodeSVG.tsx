'use client'

import React from 'react'

const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '*': 'nwnnwnwnn',
}

export default function BarcodeSVG({
  value,
  height = 34,
}: {
  value: string
  height?: number
}) {
  const clean = value
    .toUpperCase()
    .replace(/[^0-9A-Z-]/g, '')

  if (!clean) return null

  const fullText = `*${clean}*`
  const narrow = 1.4
  const wide = 3.2
  const quietZone = 8

  let x = quietZone
  const rects: { x: number; w: number }[] = []

  for (let c = 0; c < fullText.length; c++) {
    const pattern = CODE39_MAP[fullText[c]]
    if (!pattern) continue

    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === 'w' ? wide : narrow
      if (i % 2 === 0) {
        rects.push({ x, w })
      }
      x += w
    }
    // مسافة فاصلة بين كل حرف
    x += narrow
  }

  const totalWidth = x + quietZone

  return (
    <div style={{ textAlign: 'center', marginTop: '4px', width: '100%' }}>
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        style={{
          width: '88%',
          maxWidth: '180px',
          height: `${height}px`,
          display: 'block',
          margin: '0 auto',
          backgroundColor: '#ffffff',
        }}
        shapeRendering="crispEdges"
      >
        <rect x={0} y={0} width={totalWidth} height={height} fill="#ffffff" />
        {rects.map((r, idx) => (
          <rect key={idx} x={r.x} y={0} width={r.w} height={height} fill="#000000" />
        ))}
      </svg>
      <div
        style={{
          fontSize: '8px',
          fontWeight: 'bold',
          letterSpacing: '1.5px',
          color: '#000000',
          marginTop: '1px',
          direction: 'ltr',
        }}
      >
        {clean}
      </div>
    </div>
  )
}
