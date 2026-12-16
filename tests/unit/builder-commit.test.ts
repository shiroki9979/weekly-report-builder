import { describe, expect, it } from "vitest"

import { compareBuilderCommit } from "@/lib/builder-commit"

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
