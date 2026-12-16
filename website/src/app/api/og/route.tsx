import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get('title') || '折栈 Fealdhord';
  const desc =
    searchParams.get('desc') ||
    '安静高效的本地优先桌面阅读工作台 · macOS / Windows / Linux';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #1e1b4b 100%)',
          color: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              fontWeight: 700,
              color: '#ffffff',
            }}
          >
            折
          </div>
          <span style={{ fontSize: 26, fontWeight: 600, color: '#cbd5e1' }}>
            折栈 Fealdhord
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              fontSize: 56,
              fontWeight: 800,
              lineHeight: 1.18,
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.45,
              color: '#94a3b8',
              maxWidth: '90%',
            }}
          >
            {desc}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 20,
            color: '#64748b',
          }}
        >
          <span>订阅和阅读都无需配置 AI · 本地优先</span>
          <span>fealdhord.vercel.app</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
