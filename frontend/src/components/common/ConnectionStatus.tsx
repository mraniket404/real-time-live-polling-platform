import {
  Wifi,
  WifiOff,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import {
  Button,
} from '../ui/Button';

import type {
  ConnectionState,
} from '../../types/realtime.types';

interface ConnectionStatusProps {
  state: ConnectionState;
  error?: string | null;
  onReconnect?: () => void;
}

const configurations = {
  CONNECTED: {
    icon: Wifi,
    title: 'Live connection',
    description:
      'Receiving real-time updates',
    color: 'text-success',
    background: 'bg-success-soft',
    animate: false,
  },

  CONNECTING: {
    icon: LoaderCircle,
    title: 'Connecting',
    description:
      'Establishing live connection',
    color: 'text-info',
    background: 'bg-info-soft',
    animate: true,
  },

  RECONNECTING: {
    icon: RefreshCw,
    title: 'Reconnecting',
    description:
      'Trying to restore connection',
    color: 'text-warning',
    background: 'bg-warning-soft',
    animate: true,
  },

  DISCONNECTED: {
    icon: WifiOff,
    title: 'Disconnected',
    description:
      'Live updates unavailable',
    color: 'text-danger',
    background: 'bg-danger-soft',
    animate: false,
  },

  ERROR: {
    icon: AlertCircle,
    title: 'Connection unavailable',
    description:
      'Unable to receive live updates',
    color: 'text-danger',
    background: 'bg-danger-soft',
    animate: false,
  },
};

export function ConnectionStatus({
  state,
  error,
  onReconnect,
}: ConnectionStatusProps) {
  const configuration =
    configurations[state];

  const Icon =
    configuration.icon;

  const canReconnect =
    state === 'ERROR' ||
    state === 'DISCONNECTED';

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-3 sm:p-4"
    >

      <div className="flex min-w-0 flex-1 items-center gap-3">

        <div
          className={`
            flex size-11 shrink-0
            items-center justify-center
            rounded-xl
            ${configuration.background}
            ${configuration.color}
          `}
        >

          <Icon
            size={21}
            className={
              configuration.animate
                ? 'motion-safe:animate-spin'
                : ''
            }
          />

        </div>

        <div className="min-w-0">

          <p
            className={`
              break-words text-sm
              font-bold
              ${configuration.color}
            `}
          >

            {configuration.title}

          </p>

          <p className="mt-1 break-words text-xs text-muted">

            {error ||
              configuration.description}

          </p>

        </div>

      </div>

      {canReconnect &&
        onReconnect && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={
              <RefreshCw size={15} />
            }
            onClick={onReconnect}
          >

            Reconnect

          </Button>
        )}

    </div>
  );
}