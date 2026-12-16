import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "@playwright/test"

import { e2eDecksDir, resetE2eDecks } from "./decks-reset"

// 全零 SHA 不可能是執行中的 builder commit，無論工作樹是否乾淨
const IMPOSSIBLE_COMMIT = "0000000000000000000000000000000000000000"

test.beforeEach(() => {
  resetE2eDecks()
})

test("warns about a Builder Commit mismatch on the Stage and in the export summary without blocking export", async ({
  page,
}) => {
  const deckPath = path.join(e2eDecksDir(), "2026-08-31.json")
  const week = JSON.parse(readFileSync(deckPath, "utf8"))
  week.builder = { commit: IMPOSSIBLE_COMMIT }
  const declaredDeck = JSON.stringify(week)
  writeFileSync(deckPath, declaredDeck)

  await page.goto("/?deck=2026-08-31")
  await expect(
    page.getByRole("heading", { name: "Valid HTML Page" })
  ).toBeVisible()
  const notice = page
    .getByRole("status")
    .filter({ hasText: "Builder Commit mismatch" })
  await expect(notice).toContainText(
    `this Deck declares ${IMPOSSIBLE_COMMIT}, but the running builder is`
  )
  await expect(page.getByTestId("stage-frame")).not.toContainText(
    "Builder Commit mismatch"
  )

  const downloads: string[] = []
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename())
  )
  await page.getByRole("button", { name: "Download PNGs" }).click()
  await expect
    .poll(() => downloads)
    .toEqual(["2026-08-31-p01.png", "2026-08-31-p02.png"])
  const summary = page
    .getByRole("status")
    .filter({ hasText: "Downloads triggered" })
  await expect(summary).toContainText(
    "Export for 2026-08-31: Downloads triggered: 2; Skipped: 0; Failed: 0; Not attempted: 0."
  )
  await expect(summary).toContainText(
    `Builder Commit mismatch: this Deck declares ${IMPOSSIBLE_COMMIT}`
  )
  expect(readFileSync(deckPath, "utf8")).toBe(declaredDeck)
})

test("shows no Builder Commit notice for a Deck without a declaration", async ({
  page,
}) => {
  await page.goto("/?deck=2026-08-31")
  await expect(
    page.getByRole("heading", { name: "Valid HTML Page" })
  ).toBeVisible()
  await expect(page.getByText("Builder Commit mismatch")).toHaveCount(0)
})
