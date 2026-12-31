import { connectionStatus } from '../utils/format.js';
import StatusBadge from './StatusBadge.jsx';

export default function ConnectionIndicator({ state, detail }) {
  const { tone, label } = connectionStatus[state] ?? connectionStatus.unverified;

  return (
    <span role="status" title={detail ?? undefined}>
      <StatusBadge tone={tone}>{label}</StatusBadge>
    </span>
  );
}
