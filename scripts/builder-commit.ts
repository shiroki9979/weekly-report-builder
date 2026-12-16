import { execFileSync } from "node:child_process"

// 建置時讀取 builder 自身 checkout 的 commit；工作樹有未提交變更時加上 -dirty。
// 不在 git checkout 內（例如解壓的原始碼）時回傳 unknown，比對一律視為不一致。
export function readBuilderCommit(cwd: string): string {
  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd, encoding: "utf8" }).trim()
    const sha = git("rev-parse", "HEAD")
    return git("status", "--porcelain") ? `${sha}-dirty` : sha
  } catch {
    return "unknown"
  }
}
