import type { DelegatorTransaction } from '../contexts/DelegationContext';

export function getUnbondingTimeRemaining(
  pendingTransaction: DelegatorTransaction
): string | null {
  const tx = pendingTransaction as DelegatorTransaction & {
    timeRemainingFormatted?: string;
    daysRemaining?: number;
    withdrawRound?: string;
  };
  if (tx.timeRemainingFormatted) return tx.timeRemainingFormatted;
  if (tx.daysRemaining !== undefined) {
    const days = tx.daysRemaining;
    if (days === 0) return 'Ready now';
    return `${days} day${days !== 1 ? 's' : ''} remaining`;
  }
  if (tx.roundsRemaining !== undefined) {
    const rounds = tx.roundsRemaining;
    if (rounds === 0) return 'Ready now';
    return `${rounds} round${rounds !== 1 ? 's' : ''} remaining`;
  }
  return null;
}

export function getEarliestUnbondingTime(
  pendingTransactions: DelegatorTransaction[]
): string | null {
  if (pendingTransactions.length === 0) return null;
  const earliestTx = pendingTransactions.reduce((earliest, current) => {
    const c = current as DelegatorTransaction & { daysRemaining?: number; withdrawRound?: string };
    const e = earliest as DelegatorTransaction & { daysRemaining?: number; withdrawRound?: string };
    if (c.daysRemaining !== undefined && e.daysRemaining !== undefined) {
      return c.daysRemaining < e.daysRemaining ? current : earliest;
    }
    if (c.roundsRemaining !== undefined && e.roundsRemaining !== undefined) {
      return c.roundsRemaining < e.roundsRemaining ? current : earliest;
    }
    if (c.withdrawRound && e.withdrawRound) {
      return parseInt(c.withdrawRound, 10) < parseInt(e.withdrawRound, 10) ? current : earliest;
    }
    return earliest;
  }, pendingTransactions[0]);
  return getUnbondingTimeRemaining(earliestTx);
}
