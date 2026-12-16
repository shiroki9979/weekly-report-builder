# ADR-0003：Deck 由作者宣告驗證時的 builder commit，builder 只讀取與比對

> - Related: [ADR-0002](0002-deck-theme.md)

## Plain Language Summary

在其他 repo 用腳本產生的 Deck（一份投影片檔），匯出成 PNG 時用的是當下機器上的 builder 版本，日後要重出同一批圖，無從得知當初是哪個版本產生的。因此決定讓 Deck 檔記錄作者當初製作並驗證時的 builder commit，由作者或作者的腳本寫入，builder 只讀取、保留並和自己的 commit 比對，存檔與匯出都不寫它。版本不一致時只提示、不阻擋匯出。代價是沒有宣告的 Deck 得不到任何版本資訊，宣告是否正確也全靠作者維護。

## Decision

[Builder Commit](../../GLOSSARY.md#decks) 是 [Deck](../../GLOSSARY.md#decks) 根層級的選填欄位，記錄作者宣告「這份 Deck 是對哪個 builder commit 製作並驗證過的」。builder 讀入時驗證形狀、存檔時原樣保留、沒有宣告時也不補上；從 [Deck Template](../../GLOSSARY.md#decks) 建立的新 Deck 不帶入它，因為新 Deck 尚未被任何 builder 驗證過。欄位格式與 Deck Template 政策見 [Deck JSON 格式](../reference/deck-json-format.md#builder-commit)。

欄位的意思是「驗證於」，不是「最後存檔於」或「匯出於」：只有作者確認過輸出的那一刻才知道哪個 commit 是對的，builder 在存檔或匯出時寫入自己的 commit，會把未經驗證的版本記成已驗證。匯出也不能改寫 Deck 檔，否則每次匯出都會在作者的 repo 留下差異。

builder 的 commit 與宣告不同時，Workshop 提示作者但仍照常匯出（[#110](https://github.com/shiroki9979/weekly-report-builder/issues/110)）：Stage 上方顯示一則同時列出宣告與執行中 commit 的提示（位於 Stage 外，不會被截進 PNG），批次匯出摘要也附上同一句；Export Readiness 不受影響。builder 的 commit 在產生頁面時讀取：一個 vite plugin 在轉換 `index.html` 時執行 git，把結果寫進 `<meta name="builder-commit">`，Workshop 從頁面讀取。dev server 每次載入頁面都重新轉換，所以 `git checkout`、commit 或 stash 後重新整理頁面就會看到新的 commit；`pnpm build` 只轉換一次，commit 固定在產出的頁面。不在建置設定載入時一次算好，是因為 dev server 會長時間執行，作者在它執行期間切換 commit 時，提示就會比對到舊的 commit。追蹤中的檔案有未提交的變更時帶 `-dirty` 後綴（未追蹤的檔案不算），這種 builder 對任何宣告都算不一致，因為它不對應任何可 checkout 的 commit。builder 目錄不在 git checkout 內，或只是外層 repo 的子目錄（不是 checkout 的頂層）時，執行中 commit 為 `unknown`，同樣算不一致，以免把外層 repo 的 commit 當成 builder 的。升級 builder 不應讓既有 Deck 無法匯出；作者看到提示後，可以更新宣告，或切回宣告的 commit 重出。

## Considered Options

- **存檔時寫入 builder 自己的 commit**：不需作者維護，但欄位就變成「最後存檔於」，在 Workshop 改一個標題就會蓋掉作者驗證過的版本。
- **匯出時寫入**：同樣記到未經驗證的版本，且匯出會修改作者 repo 裡的 Deck 檔。
- **用 builder 的套件版本號**：版本號不會每次變更都更新，無法精確切回當時的程式碼；完整 commit SHA 可以直接 checkout。
- **版本不一致時阻擋匯出**：能防止誤用，但每次升級 builder 都會讓所有既有 Deck 卡住，作者只能回頭改宣告。

## Consequences

- 字型不屬於這個欄位。Chromium 與 renderer 由 builder 的 lockfile 鎖定，字型由 Deck 自己的 CSS 帶入；三者加上 Builder Commit 才足以重建相同輸出。
- 欄位用物件而不是單一字串，保留日後加入其他 builder 端事實的空間，不必改 schema。
- Weekly Series 的 Deck 目前都沒有宣告，行為不變。

## Compliance

- `tests/unit/decks-store.test.ts` 透過 Deck 檔驗證：宣告在讀入與 Workshop 存檔後逐字保留、存檔不會補上宣告、從 Deck Template 建立的 Deck 沒有宣告、形狀錯誤或含未知鍵的宣告在讀入時以 `Invalid deck` 錯誤拒絕。
- `tests/unit/builder-commit.test.ts` 驗證比對規則：沒有宣告不提示、相同為一致、不同或執行中 commit 帶 `-dirty` 為不一致；並以暫存 git repo 驗證執行中 commit 的讀取：未追蹤檔案不算 `-dirty`、追蹤檔案有變更才算、builder 目錄不是 checkout 頂層或不在 checkout 內時為 `unknown`，以及每次轉換頁面都重新讀取 commit。`tests/e2e/builder-commit.spec.ts` 以宣告不可能 commit 的 Deck 驗證 Stage 提示、匯出完成且摘要含提示，以及沒有宣告的 Deck 不提示。
- Deck Template 的根欄位政策以型別要求每個根欄位都有一條政策；新增根欄位卻漏寫政策時 `pnpm typecheck` 失敗。
