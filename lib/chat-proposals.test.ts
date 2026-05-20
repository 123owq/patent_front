import { describe, expect, it } from 'vitest';
import { dedupeRerunProposals } from './chat-proposals';

describe('dedupeRerunProposals', () => {
  it('keeps only one rerun proposal per tool', () => {
    expect(
      dedupeRerunProposals([
        { tool_name: 'amendment', instruction: 'restore upper bound' },
        { tool_name: 'amendment', instruction: 'restore upper bound' },
        { tool_name: 'strategy', instruction: 'defensive strategy' },
        { tool_name: 'strategy', instruction: 'different wording' },
      ]),
    ).toEqual([
      { tool_name: 'amendment', instruction: 'restore upper bound' },
      { tool_name: 'strategy', instruction: 'defensive strategy' },
    ]);
  });
});
