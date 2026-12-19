import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Plugin } from "vite"
import { afterEach, describe, expect, it } from "vitest"

import {
  compareBuilderCommit,
  runningBuilderCommit,
} from "@/lib/builder-commit"
import {
  builderCommitPlugin,
  readBuilderCommit,
} from "../../scripts/builder-commit"

const DECLARED = "1111111111111111111111111111111111111111"
const OTHER = "2222222222222222222222222222222222222222"

describe("compareBuilderCommit", () => {
  it("gives no notice when the Deck declares no Builder Commit", () => {
    expect(compareBuilderCommit(undefined, OTHER)).toEqual({ kind: "none" })
  })

  it("matches when the running builder is the declared commit", () => {
    expect(compareBuilderCommit(DECLARED, DECLARED)).toEqual({
      kind: "match",
    })
  })

  it("reports both commits when the running builder differs", () => {
    expect(compareBuilderCommit(DECLARED, OTHER)).toEqual({
      kind: "mismatch",
      declared: DECLARED,
      running: OTHER,
    })
  })

  it("treats a -dirty running builder as a mismatch even on the declared commit", () => {
    expect(compareBuilderCommit(DECLARED, `${DECLARED}-dirty`)).toEqual({
      kind: "mismatch",
      declared: DECLARED,
      running: `${DECLARED}-dirty`,
    })
    expect(
      compareBuilderCommit(`${DECLARED}-dirty`, `${DECLARED}-dirty`).kind
    ).toBe("mismatch")
  })
})

// 用真實暫存 git repo 驗證 builder 讀到的執行中 commit
describe("readBuilderCommit", () => {
  const tempDirs: string[] = []

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  function git(cwd: string, ...args: string[]): string {
    return execFileSync(
      "git",
      [
        "-c",
        "user.name=Test",
        "-c",
        "user.email=test@example.com",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd, encoding: "utf8" }
    ).trim()
  }

  function makeRepo(): string {
    const dir = mkdtempSync(join(tmpdir(), "builder-repo-"))
    tempDirs.push(dir)
    git(dir, "init", "-q")
    writeFileSync(join(dir, "tracked.txt"), "one\n")
    git(dir, "add", "tracked.txt")
    git(dir, "commit", "-q", "-m", "first")
    return dir
  }

  it("reports the checkout's HEAD when tracked files are unchanged", () => {
    const repo = makeRepo()
    expect(readBuilderCommit(repo)).toBe(git(repo, "rev-parse", "HEAD"))
  })

  it("ignores untracked files when deciding whether the builder is dirty", () => {
    const repo = makeRepo()
    writeFileSync(join(repo, "scratch.txt"), "not tracked\n")
    expect(readBuilderCommit(repo)).toBe(git(repo, "rev-parse", "HEAD"))
  })

  it("adds -dirty when a tracked file has uncommitted changes", () => {
    const repo = makeRepo()
    writeFileSync(join(repo, "tracked.txt"), "two\n")
    expect(readBuilderCommit(repo)).toBe(
      `${git(repo, "rev-parse", "HEAD")}-dirty`
    )
  })

  // builder 被解壓進別的 repo 時，外層 repo 的 commit 不是 builder 的 commit
  it("reports unknown when the builder is not the top level of its own checkout", () => {
    const repo = makeRepo()
    const builderDir = join(repo, "vendor", "builder")
    mkdirSync(builderDir, { recursive: true })
    expect(readBuilderCommit(builderDir)).toBe("unknown")
  })

  it("reports unknown outside any git checkout", () => {
    const dir = mkdtempSync(join(tmpdir(), "builder-plain-"))
    tempDirs.push(dir)
    expect(readBuilderCommit(dir)).toBe("unknown")
  })

  // dev server 每次載入頁面都重新轉換 index.html，checkout 或 commit 後重新整理即可看到新 commit
  it("re-reads the commit each time the page HTML is transformed", () => {
    const repo = makeRepo()
    const plugin = builderCommitPlugin(repo)
    const first = git(repo, "rev-parse", "HEAD")
    expect(transformIndexHtml(plugin)).toEqual([builderCommitTag(first)])

    writeFileSync(join(repo, "tracked.txt"), "two\n")
    git(repo, "commit", "-q", "-am", "second")
    const second = git(repo, "rev-parse", "HEAD")
    expect(second).not.toBe(first)
    expect(transformIndexHtml(plugin)).toEqual([builderCommitTag(second)])
  })

  function transformIndexHtml(plugin: Plugin): unknown {
    const hook = plugin.transformIndexHtml
    if (typeof hook !== "function") throw new Error("expected a function hook")
    return (hook as () => unknown)()
  }

  function builderCommitTag(commit: string) {
    return {
      tag: "meta",
      attrs: { name: "builder-commit", content: commit },
      injectTo: "head",
    }
  }
})

describe("runningBuilderCommit", () => {
  afterEach(() => {
    document.head.querySelector('meta[name="builder-commit"]')?.remove()
  })

  it("reads the commit the page was served with", () => {
    const meta = document.createElement("meta")
    meta.name = "builder-commit"
    meta.content = DECLARED
    document.head.append(meta)
    expect(runningBuilderCommit()).toBe(DECLARED)
  })

  it("is unknown when the page carries no commit", () => {
    expect(runningBuilderCommit()).toBe("unknown")
  })
})
