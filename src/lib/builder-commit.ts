export type BuilderCommitCheck =
  | { kind: "none" }
  | { kind: "match" }
  | { kind: "mismatch"; declared: string; running: string }

const DIRTY_SUFFIX = "-dirty"

// 執行中的 builder commit 由 vite / vitest 設定在建置時注入
export const RUNNING_BUILDER_COMMIT: string = __BUILDER_COMMIT__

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
  const check = compareBuilderCommit(declared, RUNNING_BUILDER_COMMIT)
  if (check.kind !== "mismatch") {
    return null
  }
  return `Builder Commit mismatch: this Deck declares ${check.declared}, but the running builder is ${check.running}.`
}
