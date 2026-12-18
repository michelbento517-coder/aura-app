import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        backgroundColor: 'var(--aura-surface)',
        borderColor: 'var(--aura-border)',
        color: 'var(--aura-text)',
      }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium"
    >
      <WifiOff className="w-3 h-3 text-amber-400 shrink-0" />
      <span>Offline</span>
    </div>
  );
};
