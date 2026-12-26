import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { BodyflowMark } from '@/components/brand/Brand';
import { Button, Card, EmptyState } from '@/components/ui';
import styles from '@/components/auth/AuthLayout.module.css';

export default function OfflinePage() {
  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>
        <header className={styles.chromeBar}>
          <div className={styles.brandTab}>
            <BodyflowMark size="sm" />
          </div>
        </header>
        <main className={styles.canvas}>
          <div className={styles.center}>
            <Card padding="lg" style={{ maxWidth: 420, width: '100%' }}>
              <EmptyState
                icon={<WifiOff size={22} />}
                title="You're currently offline"
                description="Reconnect to sync your BODYFLOW profile and journey with Firebase."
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
        </main>
      </div>
    </div>
  );
}
