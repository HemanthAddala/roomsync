'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertOctagon, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log telemetry to console
    console.error('RoomSync Global Layout/Provider Error Boundary caught:', error);
  }, [error]);

  return (
    <html lang="en">
      <body className="antialiased" style={{ margin: 0, padding: 0, background: '#0a0f1e', fontFamily: 'system-ui, sans-serif' }}>
        <div
          className="min-h-dvh flex flex-col items-center justify-center p-6 overflow-hidden relative"
        >
          {/* Glow orb */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
            <div
              className="glow-orb w-80 h-80 top-1/4 left-1/2 -translate-x-1/2"
              style={{
                position: 'absolute',
                width: '320px',
                height: '320px',
                borderRadius: '50%',
                top: '25%',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'radial-gradient(circle, rgba(239,68,68,0.45) 0%, transparent 70%)',
                filter: 'blur(50px)'
              }}
            />
          </div>

          <div className="relative z-10 w-full max-w-md space-y-6 text-center" style={{ position: 'relative', zIndex: 10, textAlign: 'center' }}>
            {/* Animated warning sign */}
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '28px',
                margin: '0 auto 24px auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.05))',
                border: '1.5px solid rgba(239, 68, 68, 0.35)',
                boxShadow: '0 0 30px rgba(239,68,68,0.25)',
              }}
            >
              <AlertOctagon size={36} style={{ color: '#f87171' }} />
            </div>

            <div className="space-y-2" style={{ marginBottom: '24px' }}>
              <h1
                style={{
                  fontSize: '30px',
                  fontWeight: 900,
                  letterSpacing: '-0.025em',
                  color: 'white',
                  margin: '0 0 8px 0'
                }}
              >
                Critical Error
              </h1>
              <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
                A critical system crash occurred in the application shell.
              </p>
            </div>

            {/* Error snippet */}
            <div
              style={{
                padding: '16px',
                borderRadius: '20px',
                background: 'rgba(239, 68, 68, 0.03)',
                border: '1px solid rgba(239, 68, 68, 0.15)',
                textAlign: 'left',
                maxHeight: '192px',
                overflowY: 'auto',
                marginBottom: '24px'
              }}
            >
              <p style={{ fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#f87171', margin: '0 0 4px 0' }}>
                Technical Info
              </p>
              <p style={{ fontSize: '12px', fontFamily: 'monospace', wordBreak: 'break-all', fontWeight: 600, color: '#64748b', margin: 0 }}>
                {error.message || 'Fatal system crash'}
              </p>
            </div>

            {/* Actions */}
            <div>
              <button
                onClick={() => reset()}
                style={{
                  width: '100%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '14px',
                  fontWeight: 600,
                  fontSize: '15px',
                  transition: 'all 0.2s',
                  cursor: 'pointer',
                  border: 'none',
                  outline: 'none',
                  background: 'linear-gradient(135deg, #22c55e, #15803d)',
                  color: 'white',
                  padding: '14px 24px',
                  boxShadow: '0 4px 20px rgba(34,197,94,0.35)',
                }}
              >
                <RefreshCw size={16} />
                Reset App Shell
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
