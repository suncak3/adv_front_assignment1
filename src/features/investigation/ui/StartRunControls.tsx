import { useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/shared/ui';

interface Props {
  disabled: boolean;
  loading: boolean;
  onStart: (depth: 1 | 2 | 3) => void;
}

export function StartRunControls({ disabled, loading, onStart }: Props) {
  const [depth, setDepth] = useState<1 | 2 | 3>(2);
  return (
    <div className="start-run">
      <label className="small muted" htmlFor="depth">
        Rounds
      </label>
      <select id="depth" value={depth} onChange={(e) => setDepth(Number(e.target.value) as 1 | 2 | 3)} disabled={disabled}>
        <option value={1}>1 · fast</option>
        <option value={2}>2 · balanced</option>
        <option value={3}>3 · thorough</option>
      </select>
      <Button size="sm" onClick={() => onStart(depth)} loading={loading} disabled={disabled}>
        <Play size={13} fill="currentColor" /> Run agents
      </Button>
    </div>
  );
}
