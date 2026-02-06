/**
 * @deprecated Use useOrchestratorsContext from OrchestratorContext instead.
 * Re-exports for backward compatibility.
 */
import { useOrchestratorsContext } from '../contexts/OrchestratorContext';

export const useOrchestrators = () => {
  const { orchestrators } = useOrchestratorsContext();
  return { orchestrators };
};
