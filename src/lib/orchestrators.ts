import type { OrchestratorItem } from '../services/delegation/delegationService';

export const getOrchestratorDisplayName = (orch: OrchestratorItem): string => {
  const name = (orch as { ensIdentity?: { name?: string }; ensName?: string }).ensIdentity?.name
    ?? (orch as { ensName?: string }).ensName
    ?? orch.address;
  return name ?? 'Unknown Validator';
};

export const isOrchestratorNameAddress = (orch: OrchestratorItem): boolean => {
  const name = getOrchestratorDisplayName(orch);
  return name.toLowerCase().startsWith('0x');
};

export const filterOrchestratorsWithoutNames = (
  orchestrators: OrchestratorItem[]
): OrchestratorItem[] => {
  return orchestrators.filter((o) => !isOrchestratorNameAddress(o));
};
