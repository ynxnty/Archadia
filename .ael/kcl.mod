[package]
name = "archadia"
edition = "v0.13.3"
version = "0.1.0"

[dependencies]
ael = { path = ".gen/ael" }
packs = { path = ".gen/packs" }

[ael]
# Repository-relative globs excluded from source indexing.
ignore = [
  "design/**",
  "e2e/**",
  "scripts/**",
  "electron.vite.config.ts",
  "playwright.config.ts",
  "vitest.config.mts",
  "steiger.config.mjs",
]
