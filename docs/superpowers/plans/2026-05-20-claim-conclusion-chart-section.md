# Claim Conclusion Chart Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show claim-level conclusion verdicts and strict/loose agreement summary on the existing chart page.

**Architecture:** Keep the backend API unchanged because `claim_conclusion` arrives through the existing `AnalysisResult` response. Add TypeScript types, a focused chart-page section component, and a small tested summary helper.

**Tech Stack:** Next.js 14 App Router, TypeScript, Tailwind CSS, Vitest.

---

### Task 1: Add Types

**Files:**
- Modify: `lib/types/output.ts`
- Modify: `lib/types/analysis.ts`

- [x] Add `Verdict`, `ClaimConclusionItem`, and `ClaimConclusionResult`.
- [x] Add optional `claim_conclusion?: ClaimConclusionResult | null` to `AnalysisResult`.

### Task 2: Add Tested Summary Logic

**Files:**
- Create: `components/chart/ClaimConclusionSection.test.ts`
- Create: `components/chart/ClaimConclusionSection.utils.ts`

- [x] Write a failing Vitest test for strict and loose counts.
- [x] Implement `summarizeClaimConclusions`.
- [x] Verify the focused test passes with `npm.cmd run test -- components/chart/ClaimConclusionSection.test.ts`.

### Task 3: Add Chart Page UI

**Files:**
- Create: `components/chart/ClaimConclusionSection.tsx`
- Modify: `app/analysis/[id]/(results)/chart/page.tsx`

- [x] Render strict/loose summary tiles.
- [x] Render claim-level verdict cards.
- [x] Return `null` when `claim_conclusion` is missing or empty.
- [x] Mount the section below `ClaimChartList`.

### Task 4: Verify And Commit

**Files:**
- All files above

- [x] Run `npm.cmd run test -- components/chart/ClaimConclusionSection.test.ts`.
- [x] Run `npm.cmd run typecheck`.
- [x] Run `npm.cmd run build` if typecheck passes.
- [x] Commit only this feature's files.
