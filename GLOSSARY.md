# Weekly Report Builder

Created: 2026-09-09

Last updated: 2026-12-16

Weekly Report Builder is an authoring workspace for composing Decks of Pages, reviewing them on a presentation Stage, and exporting them for a shared deck. The weekly report is one workflow on top of it (see [ADR-0001](docs/adr/0001-decouple-weekly-report-from-slide-core.md)).

## Decks

**Deck**:
An ordered set of Pages authored and exported together, stored as one JSON file.
_Avoid_: Week Document, presentation, slideshow

**Deck ID**:
The path-safe identifier of a Deck (lowercase letters, digits, and hyphens) that names its file and its HTML Page folder. A Weekly Series Deck uses its Monday date.
_Avoid_: Monday, file name

**Deck Period**:
Optional start and end dates a Deck reports on. It produces the Frame Label and bounds Trend & Target observations; a Deck without one has neither.
_Avoid_: Reporting week, date range

**Deck Title**:
The author-facing name of a Deck shown on its Stage footer; distinct from the Deck ID that names its file.
_Avoid_: Deck name, file name, Deck ID

**Weekly Series**:
The weekly-report workflow: Decks named by their Monday, each with a Monday-to-Friday Deck Period. The first is created from a selected Deck Template; later Decks use the latest Weekly Series Deck, with authored copy cleared.
_Avoid_: Weeks, report history

**Deck Template**:
An existing Deck used to create a new one that keeps its layouts, order, structure, and Eyebrows, keeps Hidden Pages hidden, and clears authored copy and speaker notes.
_Avoid_: Clone, copy

**Demo Deck Set**:
The fictional, public Decks shipped with the repo that seed a new local authoring store and show every Structured Layout and HTML Page under every Deck Theme. Each is named for its Deck Theme and can serve as a Deck Template.
_Avoid_: Sample decks, fixtures, examples

**Builder Commit**:
The builder commit a Deck declares it was authored and verified against. The author writes it; the builder only reads and compares it.
_Avoid_: export version, generator

## Page layouts

**Structured Layout**:
A reusable Page format organized around a recurring communication job and supported throughout authoring, preview, reuse through a Deck Template, and export.
_Avoid_: Production layout, template

**Layout Variant**:
An alternative composition of a Structured Layout that preserves its communication job and content meaning.
_Avoid_: New layout, theme

**Editorial Layout Family**:
The three Structured Layouts—Overview, Evidence-backed Decision, and Next Actions—that communicate what changed, what the evidence supports, and what happens next.
_Avoid_: Prototype layouts, three layouts

**Two-column Layout**:
The existing general-purpose Structured Layout that presents three parallel narrative items beside a panel; the items carry no order or priority. It coexists with the Editorial Layout Family.
_Avoid_: Legacy layout, deprecated layout

**Trend & Target**:
A Structured Layout that presents one metric's time series, at a weekly or monthly Cadence, against a fixed target threshold.
_Avoid_: Trend panel, KPI dashboard

**HTML Page**:
A one-off Page whose Stage content is supplied as standalone HTML instead of a Structured Layout.
_Avoid_: Structured Layout, HTML layout

## Editorial content

**Outcome**:
A reported change that pairs a result with its impact and associates them with a secondary workstream and Status Signal.
_Avoid_: Task, activity, update

**Status Signal**:
An author-written label paired with one of three semantic tones: positive, caution, or neutral.
_Avoid_: Status color, traffic light

**Comparison Metric**:
A named measure that compares numeric baseline and candidate values expressed with one shared unit and display format.
_Avoid_: Bar, chart value

**Cadence**:
The period one Trend & Target position covers: a week starting on Monday or a calendar month starting on its first day.
_Avoid_: Frequency, granularity

**Observation**:
A position in a Trend & Target series associated with one period of its Cadence. It contains a measured value, a Missing Observation, or an Unfilled Observation.
_Avoid_: Chart point, data row

**Missing Observation**:
An author's explicit statement that a period's measurement is unavailable. It differs from both a measured zero and unfinished authoring.
_Avoid_: Empty value, zero

**Unfilled Observation**:
An Observation for which neither a measured value nor an explicit missing state has been authored.
_Avoid_: Missing observation, zero

**Measurement Context**:
Visible author-written context describing the source or measurement conditions of a Trend & Target series, so its evidence can be understood without a speaker.
_Avoid_: Speaker notes, hidden metadata

**Commitment**:
A priority action that pairs an intended outcome with a verification checkpoint.
_Avoid_: Task, to-do

**Headline**:
The conclusion a Structured Layout page leads with: at the top of the Editorial Frame, or as a Cover's title. Export Readiness requires one; an HTML Page's title is only a workshop label and is not a Headline.
_Avoid_: Title, central conclusion, heading

**Editorial Frame**:
The shared context around an editorial page: its Eyebrow, Headline, Frame Label, optional Boundary Note, Deck Title, and Page Position. It surrounds Editorial Layout Family pages, Trend & Target, Closing, Side-by-side Comparison, Full-width Panel, and Two-column Layout.
_Avoid_: Header, wrapper

**Eyebrow**:
The short label above an Editorial Frame Headline naming the page's communication job. An author may write one; otherwise the Structured Layout's default applies, and the Two-column Layout has none.
_Avoid_: Kicker, subtitle, section label, tag

## Editorial layouts

**Overview**:
A Structured Layout containing one Lead Outcome and between one and three Supporting Outcomes.
_Avoid_: Overview grid, status dashboard

**Lead Outcome**:
The single Outcome that carries the strongest visual priority on an Overview.
_Avoid_: Primary card, first item

**Supporting Outcome**:
An Outcome that adds evidence or context beneath the Lead Outcome without competing for visual priority.
_Avoid_: Secondary card, extra item

**Evidence-backed Decision**:
A Structured Layout that presents a verdict before one or two Comparison Metrics and one or two short interpretations.
_Avoid_: Comparison chart, decision dashboard

**Next Actions**:
A Structured Layout containing between two and four ordered Commitments.
_Avoid_: Task board, checklist

**Next Actions Rows**:
A Layout Variant of Next Actions that presents ordered Commitments in full-width rows, with each action and intended outcome beside its verification checkpoint.
_Avoid_: Action table, task list

**Cover**:
A Structured Layout that opens a Deck with a Headline (separate from the Deck Title), an optional subtitle and byline, and the Frame Label when the Deck has a period.
_Avoid_: Title slide, hero

**Closing**:
A Structured Layout that ends a Deck with a Headline, up to four takeaways, and an optional contact or next-step line.
_Avoid_: Thank-you slide, Q&A slide

**Side-by-side Comparison**:
A Structured Layout that sets two labeled columns of points against each other without numeric metrics, optionally marking one column as chosen and explaining the trade-off.
_Avoid_: Evidence-backed Decision, versus slide, two-card layout

**Full-width Panel**:
A Structured Layout that gives one panel (table, flow, checklist, or chart) the whole Stage body with no narrative items beside it.
_Avoid_: Two-column Layout, wide table

## Visual language

**Deck Theme**:
The visual language a Deck's Stage renders with—color roles, type, and spacing—chosen once per Deck and shared by every Page. The default theme matches the team presentation template.
_Avoid_: Style, skin, palette, color scheme

**Stage Element**:
A visual unit reused across Structured Layouts, such as a tag, a card, or a single emphasized figure. It has no communication job of its own; the Structured Layout that places it does.
_Avoid_: Component, widget, panel, template

**Boundary Note**:
An optional one-line Stage Element on the Editorial Frame stating the scope, verification, or limit a page's claim holds under.
_Avoid_: Speaker notes, footnote, disclaimer

**Tradeoff Callout**:
A Stage Element on a Side-by-side Comparison that states why the chosen column was preferred and what it costs.
_Avoid_: Pros and cons, note

## Page context

**Page ID**:
A non-empty identifier that is unique within a Deck and remains attached to the same Page when pages are reordered.
_Avoid_: Page index, array position

**Hidden Page**:
A Page retained for authoring and individual preview or copy, but excluded from batch export and Page Position.
_Avoid_: Deleted page, unsupported page

**Draft Page**:
A Structured Layout with required authored content still missing. It can be saved and previewed, but cannot be copied or included in batch export.
_Avoid_: Invalid page, broken page

**Content-complete Page**:
A Structured Layout whose visible authored fields are populated and whose numeric content satisfies its layout rules.
_Avoid_: Valid page, finished slide

**Overflowing Page**:
A Content-complete Page whose rendered content exceeds the canonical 1280 × 720 capture Stage. It remains editable and previewable, but cannot be copied or included in batch export.
_Avoid_: Long page, invalid page

**Export Readiness**:
The assessment that a page is supported and either its Structured Layout is Content-complete and measurably fits the canonical capture Stage, or its HTML Page content has loaded successfully. It is required for individual copy and batch export independently of whether the page is hidden; a failed capture measurement or HTML Load Failure is not ready.
_Avoid_: Schema validity, preview status

**HTML Load Failure**:
A failure to obtain an HTML Page's referenced content because its file reference is invalid, its load request fails, or loading does not finish within the allowed time.
_Avoid_: Overflowing Page, missing authored content

**Page Position**:
A Page's stable order among all supported, non-hidden pages in its Deck, regardless of whether those pages are Draft or Overflowing. Cover, Closing, Side-by-side Comparison, Full-width Panel, Editorial Layout Family pages, Trend & Target pages, HTML Pages, and Two-column Layouts with table, chart, flow, or checklist panels are supported; unknown layouts and the fields panel are not. A hidden page has no Page Position.
_Avoid_: Array index, layout page number

**Frame Label**:
The Deck Period shown as an ISO date range on the Editorial Frame; empty when the Deck has no period.
_Avoid_: Week Label, localized date label

## Authoring

**Editing Session**:
The Workshop's unsaved working state for one open Deck, lasting from opening that Deck until another is opened; saving does not end it.
_Avoid_: Week Draft, working copy, unsaved deck

**Metric Input**:
The verbatim text an author typed for a Comparison Metric value or a Trend & Target numeric or date field (target, Observation value, or series start), kept for the rest of the Editing Session. An invalid Metric Input blocks Save and Copy, and batch export skips its page.
_Avoid_: Metric draft, raw buffer
