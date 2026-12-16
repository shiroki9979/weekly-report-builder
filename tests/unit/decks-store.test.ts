import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { parseDeck } from "@/lib/deck"
import { setPageHidden, setPageTitle } from "@/lib/deck-editor"
import {
  createDeckFromTemplateFile,
  createWeekFromPrevious,
  listDecksInDirectory,
  DeckAlreadyExistsError,
  readDeckFile,
  writeDeckFile,
} from "../../server/decks-store"

const cloneFixturePath = join(
  import.meta.dirname,
  "../fixtures/clone-previous-week.json"
)

describe("decks-store", () => {
  it("creates the first week from the selected Deck with its theme and HTML assets", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "first-week-template-"))
    const template = parseDeck({
      theme: "observatory",
      title: "Pilot review",
      pages: [
        { id: "map", layout: "html", title: "Pilot map", htmlFile: "map.html" },
      ],
    })

    try {
      writeDeckFile(tempDir, "my-pilot", template)
      mkdirSync(join(tempDir, "my-pilot"))
      writeFileSync(join(tempDir, "my-pilot", "map.html"), "<p>Pilot map</p>")

      const created = createWeekFromPrevious(tempDir, "2026-08-31", "my-pilot")

      expect(created.theme).toBe("observatory")
      expect(created.title).toBe("Pilot review")
      expect(created.period).toEqual({ start: "2026-08-31", end: "2026-09-04" })
      expect(created.pages).toEqual([
        { id: "map", layout: "html", title: "", htmlFile: "map.html" },
      ])
      expect(readDeckFile(tempDir, "2026-08-31")).toEqual(created)
      expect(
        readFileSync(join(tempDir, "2026-08-31", "map.html"), "utf8")
      ).toBe("<p>Pilot map</p>")
      expect(readDeckFile(tempDir, "my-pilot")).toEqual(template)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("keeps Deck Theme and Deck Title in the next Weekly Series Deck on disk", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-theme-"))
    const previous = parseDeck({
      ...JSON.parse(readFileSync(cloneFixturePath, "utf-8")),
      theme: "observatory",
      title: "Harbor Forecast pilot review",
    })

    try {
      writeDeckFile(tempDir, "2026-08-24", previous)

      const created = createWeekFromPrevious(tempDir, "2026-08-31")

      expect(created.theme).toBe("observatory")
      expect(created.title).toBe("Harbor Forecast pilot review")
      expect(readDeckFile(tempDir, "2026-08-31")).toEqual(created)
      expect(created.pages.every((page) => page.title === "")).toBe(true)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("writes a week file that reloads with the same content and hide flag", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const sourceWeek = parseDeck({
      period: { start: "2026-08-24", end: "2026-08-28" },
      pages: [
        {
          id: "p01",
          layout: "two-column",
          title: "Weekly Report",
          items: [
            { heading: "One", body: "First" },
            { heading: "Two", body: "Second" },
            { heading: "Three", body: "Third" },
          ],
          panel: {
            kind: "table",
            title: "Summary",
            columns: ["A", "B"],
            rows: [{ cells: ["x", "y"] }],
          },
        },
      ],
    })

    try {
      const edited = setPageHidden(
        setPageTitle(sourceWeek, 0, "Weekly Report · saved"),
        0,
        true
      )

      writeDeckFile(tempDir, "2026-08-24", edited)
      expect(listDecksInDirectory(tempDir)).toEqual(["2026-08-24"])

      const reloaded = readDeckFile(tempDir, "2026-08-24")
      const raw = readFileSync(join(tempDir, "2026-08-24.json"), "utf-8")
      const parsedAgain = parseDeck(JSON.parse(raw))

      expect(reloaded.pages[0].title).toBe("Weekly Report · saved")
      expect(reloaded.pages[0].hidden).toBe(true)
      expect(parsedAgain).toEqual(reloaded)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("creates a new week file by cloning the latest week with cleared copy", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const previousRaw = readFileSync(cloneFixturePath, "utf-8")
    const previous = parseDeck(JSON.parse(previousRaw))

    try {
      writeDeckFile(tempDir, "2026-08-24", previous)
      const created = createWeekFromPrevious(tempDir, "2026-08-31")

      expect(listDecksInDirectory(tempDir)).toEqual([
        "2026-08-24",
        "2026-08-31",
      ])
      expect(created.period!.start).toBe("2026-08-31")
      expect(created.period!.end).toBe("2026-09-04")
      expect(created.pages).toHaveLength(previous.pages.length)
      expect(created.pages.every((page) => page.title === "")).toBe(true)
      expect(created.pages[1].hidden).toBe(true)

      const reloaded = readDeckFile(tempDir, "2026-08-31")
      expect(reloaded).toEqual(created)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("rejects creating a week that already exists with a WeekAlreadyExistsError", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const previous = parseDeck(
      JSON.parse(readFileSync(cloneFixturePath, "utf-8"))
    )

    try {
      writeDeckFile(tempDir, "2026-08-24", previous)

      expect(() => createWeekFromPrevious(tempDir, "2026-08-24")).toThrow(
        DeckAlreadyExistsError
      )
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("copies referenced html files into the new week directory during cloning", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const sourceWeek = parseDeck({
      period: { start: "2026-08-24", end: "2026-08-28" },
      pages: [
        {
          id: "p03",
          layout: "html",
          title: "HTML escape hatch",
          htmlFile: "p03.html",
          notes: "Speaker talking points",
        },
      ],
    })

    try {
      writeDeckFile(tempDir, "2026-08-24", sourceWeek)
      const sourceHtmlDir = join(tempDir, "2026-08-24")
      mkdirSync(sourceHtmlDir, { recursive: true })
      const htmlContent = '<div class="custom-chart">Content</div>'
      writeFileSync(join(sourceHtmlDir, "p03.html"), htmlContent, "utf-8")

      const created = createWeekFromPrevious(tempDir, "2026-08-31")
      expect(created.pages).toHaveLength(1)
      const clonedPage = created.pages[0]
      expect(clonedPage.layout).toBe("html")
      expect(clonedPage.title).toBe("")
      expect(clonedPage.notes).toBeUndefined()
      if (clonedPage.layout !== "html") {
        throw new Error("expected html page")
      }
      expect(clonedPage.htmlFile).toBe("p03.html")

      const targetHtmlFile = join(tempDir, "2026-08-31", "p03.html")
      expect(readFileSync(targetHtmlFile, "utf-8")).toBe(htmlContent)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("throws an error when a referenced html file does not exist during cloning", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const sourceWeek = parseDeck({
      period: { start: "2026-08-24", end: "2026-08-28" },
      pages: [
        {
          id: "p03",
          layout: "html",
          title: "HTML escape hatch",
          htmlFile: "missing.html",
        },
      ],
    })

    try {
      writeDeckFile(tempDir, "2026-08-24", sourceWeek)

      // 驗證當來源週次宣告的 htmlFile 實體檔案不存在時，clone 流程應立即拋出明確錯誤中斷，避免產生無效週次
      expect(() => createWeekFromPrevious(tempDir, "2026-08-31")).toThrow(
        /Referenced HTML file does not exist:/
      )
      expect(existsSync(join(tempDir, "2026-08-31.json"))).toBe(false)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("does not publish a week file when a referenced HTML path is not a file", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const sourceWeek = parseDeck({
      period: { start: "2026-08-24", end: "2026-08-28" },
      pages: [
        {
          id: "p03",
          layout: "html",
          title: "HTML escape hatch",
          htmlFile: "p03.html",
        },
      ],
    })

    try {
      writeDeckFile(tempDir, "2026-08-24", sourceWeek)
      mkdirSync(join(tempDir, "2026-08-24", "p03.html"), {
        recursive: true,
      })

      expect(() => createWeekFromPrevious(tempDir, "2026-08-31")).toThrow()
      expect(existsSync(join(tempDir, "2026-08-31.json"))).toBe(false)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("stores a deck under a non-date id and rejects ids that could escape the store", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const deck = parseDeck(JSON.parse(readFileSync(cloneFixturePath, "utf-8")))

    try {
      writeDeckFile(tempDir, "2026-08-24", deck)
      writeDeckFile(tempDir, "q4-roadmap", deck)

      expect(listDecksInDirectory(tempDir)).toEqual([
        "2026-08-24",
        "q4-roadmap",
      ])
      expect(readDeckFile(tempDir, "q4-roadmap")).toEqual(deck)
      for (const id of ["../escape", "Q4", "a/b", "a.b", "-lead", ""]) {
        expect(() => writeDeckFile(tempDir, id, deck)).toThrow(/Invalid/)
      }
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("clones a new week from the latest week, not from a later non-week deck", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const previous = parseDeck(
      JSON.parse(readFileSync(cloneFixturePath, "utf-8"))
    )
    const other = setPageTitle(previous, 0, "Roadmap only")

    try {
      writeDeckFile(tempDir, "2026-08-24", previous)
      writeDeckFile(tempDir, "zz-roadmap", {
        ...other,
        pages: other.pages.slice(0, 1),
      })

      const created = createWeekFromPrevious(tempDir, "2026-08-31")

      expect(created.pages).toHaveLength(previous.pages.length)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("refuses to clone when the store holds no week to start from", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const deck = parseDeck(JSON.parse(readFileSync(cloneFixturePath, "utf-8")))

    try {
      writeDeckFile(tempDir, "q4-roadmap", deck)

      expect(() => createWeekFromPrevious(tempDir, "2026-08-31")).toThrow(
        /No previous week/
      )
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("creates a non-week deck from a template, copying its HTML files", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const template = parseDeck({
      pages: [
        { id: "p01", layout: "html", title: "Map", htmlFile: "map.html" },
      ],
    })

    try {
      writeDeckFile(tempDir, "q3-roadmap", template)
      mkdirSync(join(tempDir, "q3-roadmap"))
      writeFileSync(join(tempDir, "q3-roadmap", "map.html"), "<p>map</p>")

      const created = createDeckFromTemplateFile(tempDir, {
        templateId: "q3-roadmap",
        deckId: "q4-roadmap",
      })

      expect(created).not.toHaveProperty("period")
      expect(created.pages[0].title).toBe("")
      expect(readDeckFile(tempDir, "q4-roadmap")).toEqual(created)
      expect(
        readFileSync(join(tempDir, "q4-roadmap", "map.html"), "utf-8")
      ).toBe("<p>map</p>")
      expect(() =>
        createDeckFromTemplateFile(tempDir, {
          templateId: "q3-roadmap",
          deckId: "q4-roadmap",
        })
      ).toThrow(DeckAlreadyExistsError)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  // Builder Commit 由作者宣告，builder 只讀不寫：讀入再存檔要逐字留下，Workshop 編輯也不能動它
  it("keeps a declared Builder Commit through read and Workshop save", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "builder-commit-"))
    const commit = "0123456789abcdef0123456789abcdef01234567"
    const raw =
      JSON.stringify(
        {
          builder: { commit },
          title: "Interview slides",
          pages: [
            { id: "p01", layout: "html", title: "Intro", htmlFile: "p01.html" },
          ],
        },
        null,
        2
      ) + "\n"

    try {
      writeFileSync(join(tempDir, "interview.json"), raw)

      writeDeckFile(tempDir, "interview", readDeckFile(tempDir, "interview"))
      expect(readFileSync(join(tempDir, "interview.json"), "utf-8")).toBe(raw)

      const edited = setPageTitle(
        readDeckFile(tempDir, "interview"),
        0,
        "Opening"
      )
      writeDeckFile(tempDir, "interview", edited)
      const saved = JSON.parse(
        readFileSync(join(tempDir, "interview.json"), "utf-8")
      )
      expect(saved.builder).toEqual({ commit })
      expect(saved.pages[0].title).toBe("Opening")
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("never adds a Builder Commit when saving a Deck that has none", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "builder-commit-"))
    const deck = parseDeck({
      pages: [
        { id: "p01", layout: "html", title: "Map", htmlFile: "map.html" },
      ],
    })

    try {
      writeDeckFile(tempDir, "plain", deck)
      writeDeckFile(tempDir, "plain", readDeckFile(tempDir, "plain"))

      const saved = JSON.parse(
        readFileSync(join(tempDir, "plain.json"), "utf-8")
      )
      expect(saved).not.toHaveProperty("builder")
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  // 新 Deck 尚未對任何 builder 驗證過，不能繼承範本的宣告
  it("creates a Deck from a template without the template's Builder Commit", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "builder-commit-"))
    const template = parseDeck({
      builder: { commit: "0123456789abcdef0123456789abcdef01234567" },
      pages: [
        { id: "p01", layout: "html", title: "Map", htmlFile: "map.html" },
      ],
    })

    try {
      writeDeckFile(tempDir, "q3-roadmap", template)
      mkdirSync(join(tempDir, "q3-roadmap"))
      writeFileSync(join(tempDir, "q3-roadmap", "map.html"), "<p>map</p>")

      createDeckFromTemplateFile(tempDir, {
        templateId: "q3-roadmap",
        deckId: "q4-roadmap",
      })

      const saved = JSON.parse(
        readFileSync(join(tempDir, "q4-roadmap.json"), "utf-8")
      )
      expect(saved).not.toHaveProperty("builder")
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it.each([
    ["a string", "abc123", "Invalid deck: builder must be an object"],
    ["null", null, "Invalid deck: builder must be an object"],
    ["missing commit", {}, "Invalid deck: builder.commit must be a string"],
    [
      "empty commit",
      { commit: "" },
      "Invalid deck: builder.commit must be a non-empty string",
    ],
    [
      "numeric commit",
      { commit: 123 },
      "Invalid deck: builder.commit must be a string",
    ],
    // 不認得的鍵若默默丟掉，存檔就會刪掉作者寫的內容
    [
      "carrying an unknown key",
      { commit: "0123456789abcdef0123456789abcdef01234567", branch: "main" },
      "Invalid deck: builder has unknown field branch",
    ],
  ])("rejects a Deck file whose builder is %s", (_case, builder, message) => {
    const tempDir = mkdtempSync(join(tmpdir(), "builder-commit-"))

    try {
      writeFileSync(
        join(tempDir, "broken.json"),
        JSON.stringify({
          builder,
          pages: [
            { id: "p01", layout: "html", title: "Map", htmlFile: "map.html" },
          ],
        })
      )

      expect(() => readDeckFile(tempDir, "broken")).toThrow(message)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it("rejects a week that is not a Monday before creating anything", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const previous = parseDeck(
      JSON.parse(readFileSync(cloneFixturePath, "utf-8"))
    )

    try {
      writeDeckFile(tempDir, "2026-08-24", previous)

      expect(() => createWeekFromPrevious(tempDir, "2026-09-01")).toThrow(
        "Week file name must be a Monday date: 2026-09-01"
      )
      expect(existsSync(join(tempDir, "2026-09-01.json"))).toBe(false)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  // dev server 對既有檔案一律回 409；目標不是週一也一樣，作者才知道是撞名而不是日期錯
  it("reports an existing non-Monday target as already existing", () => {
    const tempDir = mkdtempSync(join(tmpdir(), "weekly-report-builder-"))
    const previous = parseDeck(
      JSON.parse(readFileSync(cloneFixturePath, "utf-8"))
    )

    try {
      writeDeckFile(tempDir, "2026-08-24", previous)
      writeDeckFile(tempDir, "2026-09-01", previous)

      expect(() => createWeekFromPrevious(tempDir, "2026-09-01")).toThrow(
        DeckAlreadyExistsError
      )
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})
