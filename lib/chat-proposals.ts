import type { RerunProposal } from './types/chat';

export function dedupeRerunProposals(proposals: RerunProposal[]): RerunProposal[] {
  const seen = new Set<RerunProposal['tool_name']>();
  return proposals.filter((proposal) => {
    if (seen.has(proposal.tool_name)) return false;
    seen.add(proposal.tool_name);
    return true;
  });
}
