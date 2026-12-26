import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { BodyflowMark } from '@/components/brand/Brand';
import { Button, Card, EmptyState } from '@/components/ui';

export default function OfflinePage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        background: 'var(--bg-canvas)',
        gap: '1.5rem',
      }}
    >
      <BodyflowMark size="md" />
      <Card padding="lg" style={{ maxWidth: 420, width: '100%' }}>
        <EmptyState
          icon={<WifiOff size={22} />}
          title="You're currently offline"
          description="Some BODYFLOW views require an internet connection to sync with Firebase. Reconnect when ready and your session will pick up right where you left off."
          action={
            <Link href="/home">
              <Button variant="primary" size="sm">
                Try Again
              </Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
