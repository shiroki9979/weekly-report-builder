import { execFileSync } from "node:child_process"
import { realpathSync } from "node:fs"
import type { Plugin } from "vite"

// 讀取 builder 自身 checkout 的 commit；追蹤中的檔案有未提交變更時加上 -dirty，未追蹤檔案不算。
// 不在 git checkout 內（例如解壓的原始碼），或 builder 目錄只是外層 repo 的子目錄時回傳 unknown，比對一律視為不一致。
export function readBuilderCommit(cwd: string): string {
  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim()
    if (
      realpathSync(git("rev-parse", "--show-toplevel")) !== realpathSync(cwd)
    ) {
      return "unknown"
    }
    const sha = git("rev-parse", "HEAD")
    return git("status", "--porcelain", "--untracked-files=no")
      ? `${sha}-dirty`
      : sha
  } catch {
    return "unknown"
  }
}

// 把執行中的 commit 寫進 index.html 的 <meta name="builder-commit">。
// dev server 每次載入頁面都重新轉換 index.html，所以 checkout、commit 或 stash 後重新整理就會讀到新 commit；
// pnpm build 只轉換一次，commit 固定在產出的 dist/index.html。
export function builderCommitPlugin(root: string): Plugin {
  return {
    name: "builder-commit",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { name: "builder-commit", content: readBuilderCommit(root) },
          injectTo: "head",
        },
      ]
    },
  }
}
