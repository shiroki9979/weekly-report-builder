export type BuilderCommitCheck =
  | { kind: "none" }
  | { kind: "match" }
  | { kind: "mismatch"; declared: string; running: string }

const DIRTY_SUFFIX = "-dirty"

// 執行中的 builder commit 由 scripts/builder-commit.ts 的 vite plugin 寫進 index.html
export function runningBuilderCommit(): string {
  return (
    document
      .querySelector<HTMLMetaElement>('meta[name="builder-commit"]')
      ?.getAttribute("content") ?? "unknown"
  )
}

export function compareBuilderCommit(
  declared: string | undefined,
  running: string
): BuilderCommitCheck {
  if (declared === undefined) {
    return { kind: "none" }
  }
  // 有未提交變更的 builder 無法對應任何可 checkout 的 commit，一律視為不一致
  if (declared === running && !running.endsWith(DIRTY_SUFFIX)) {
    return { kind: "match" }
  }
  return { kind: "mismatch", declared, running }
}

// Stage 與批次匯出摘要共用同一句提示
export function builderCommitNotice(
  declared: string | undefined
): string | null {
  const check = compareBuilderCommit(declared, runningBuilderCommit())
  if (check.kind !== "mismatch") {
    return null
  }
  return `Builder Commit mismatch: this Deck declares ${check.declared}, but the running builder is ${check.running}.`
}
