// 由 vite.config.ts 與 vitest.config.ts 的 define 注入：builder 自身的完整 commit SHA，工作樹不乾淨時加上 -dirty
declare const __BUILDER_COMMIT__: string
