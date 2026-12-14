import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { NotificationKind } from '@/shared/api/contracts';

const icons = { info: Info, success: CheckCircle2, warning: AlertTriangle, error: XCircle } as const;

export function KindIcon({ kind, size = 16, className }: { kind: NotificationKind; size?: number; className?: string }) {
  const Icon = icons[kind];
  return <Icon size={size} strokeWidth={1.9} className={className} aria-label={kind} />;
}
