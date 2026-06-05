import type { DiffToken } from '@/lib/types/output';

export function computeDiff(original: string, amended: string): DiffToken[] {
  // Split preserving whitespace so tokens rejoin exactly
  const a = original.split(/(\s+)/);
  const b = amended.split(/(\s+)/);
  const m = a.length;
  const n = b.length;

  // LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  // Backtrack
  const ops: DiffToken[] = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      ops.unshift({ t: 'same', s: a[i - 1] });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.unshift({ t: 'add', s: b[j - 1] });
      j--;
    } else {
      ops.unshift({ t: 'del', s: a[i - 1] });
      i--;
    }
  }

  // Merge consecutive same-type tokens
  return ops.reduce<DiffToken[]>((acc, tok) => {
    if (acc.length && acc[acc.length - 1].t === tok.t) {
      acc[acc.length - 1] = { t: tok.t, s: acc[acc.length - 1].s + tok.s };
    } else {
      acc.push({ ...tok });
    }
    return acc;
  }, []);
}
