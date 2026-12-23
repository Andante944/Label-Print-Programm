# Changelog

All notable changes to StickerPrint are documented here.

## 0.3.8 — 2026-12-23

- **Print panel: a clear copies block.** "Копий на макет" (copies of the whole layout) and, when a
  serial barcode is on the label, "Копий на каждый номер" are edited right in the panel. A formula
  line shows how the total is made up, for example `3 (строки) × 10 (номеров серии) × 2 (на номер) × 1 (на макет) = 60 этикеток`.
- **Gap labels are consistent** in the print panel and the page setup dialog: "Зазор между колонками",
  "Зазор по длине рулона", and "Между колонками / Между строками" for sheets.

## 0.3.7 — 2026-12-09

- **In-place text toolbar now has font family and font size**, next to B / I / U and colour.
- **The text block grows immediately** when text no longer fits: after paste, after changing the
  font or size, and while typing. The whole text is visible at once.
- The same auto-fit runs after pasting in the inspector editor and after applying the large text
  editor.

## 0.3.6 — 2026-12-09

- Fixed the in-place editor: typing and formatting now apply to the text content itself, so
  saving no longer nests an extra `<div>` and the mini toolbar affects the right text.

## 0.3.5 — 2026-12-09

- **Edit text directly on the canvas**: double-click a text block and type in place, with a
  floating mini toolbar (B / I / U, colour, clear formatting, Done). Word paste works there too;
  `Esc` or `Ctrl+Enter` finishes editing.
- The block grows in height automatically if the edited text needs more space.
- The large "Edit text…" modal and the inline inspector editor are still available.

## 0.3.4 — 2026-12-09

- **Large text editor**: the text inspector has a new **Edit text…** button that opens a big
  modal editor with B / I / U / S, colour, "clear formatting", Word paste and plain paste.
- **No more blank gaps after Word paste**: line breaks and indentation from Word HTML are
  normalised, empty paragraphs removed, so long pasted text renders without extra blank lines.
- The inline editor stays for quick edits; the modal is for large text.

## 0.3.3 — 2026-12-09

- Fixed the large empty space at the top after pasting from Word: empty Word paragraphs and
  leading/trailing line breaks are removed, so the pasted text starts on the first line.
- Plain-text paste (`Ctrl+Shift+V`) also trims leading and trailing blank lines.

## 0.3.2 — 2026-12-09

- **Paste from Word keeps formatting**: bold, italic, underline, strikethrough, text colour and
  background colour survive paste into a text block. Paragraphs and table rows become line
  breaks; Word font names and font sizes are ignored so the label typography stays consistent.
- **Ctrl+Shift+V** in a text block pastes plain text without formatting.

## 0.3.1 — 2026-12-09

- **Drag & drop images and PDF**: drop a JPG, PNG, WebP, GIF, BMP or SVG file onto the window
  and it is added to the current label as an image element, centred and fitted to 60 % of the
  label while keeping its aspect ratio.
- **PDF**: the first page is rendered (PDF.js) and added as an image element.
- Fixed element geometry when adding a new element with explicit position and size.
- Added the PDF.js library (Apache-2.0) for offline PDF rendering.

## 0.3.0 — 2026-12-03

- **Excel and CSV import wizard** (button **Import** on Data & print):
  - `.xlsx`, `.xls`, `.csv` files — choose or drag into the dialog, or paste CSV text;
  - sheet selection for Excel workbooks, header-row toggle, append or replace;
  - interactive mapping of every file column to a label field, **Copies**, or skip;
  - automatic matching by field name and common aliases (Название / Name, Артикул / SKU,
    Цена / Price, Копии / Copies);
  - preview of the first rows plus a live label preview;
  - one row = one label.
- Added the SheetJS library (Apache-2.0) for reading Excel files offline.

## 0.2.19 — 2026-12-03

- **Digit spacing control**: next to the X/Y offsets the barcode inspector now has a
  "Digit spacing" field (mm). It changes the gap between digits, so the EAN-13/UPC-A number can
  be spread wider or compressed. Works for Code 128 / Code 39 captions too.

## 0.2.18 — 2026-12-03

- **Barcode text size is editable again**: EAN-13 / UPC-A digits no longer auto-scale to the
  full width, so changing "Text size" (pt) changes the digits immediately. The groups stay under
  the halves and the first digit stays outside the bars.

## 0.2.17 — 2026-12-03

- **EAN-13 / UPC-A digits follow the standard layout again**: the first digit is printed outside
  the bars, the six-digit groups sit under the left and right halves, and there is a clear
  separation in the middle. The digits are scaled to span the full barcode width.

## 0.2.16 — 2026-12-03

- **Update button moved into the version dialog**: no separate button in the title bar. When a
  new version is available the version badge is highlighted; clicking it opens the Updates
  dialog with the update already found and the **Update** button ready. One click downloads,
  verifies SHA-256, installs and restarts.
- **EAN-13 / UPC-A digits**: normal spaces between the number groups (`4 843503 000179`),
  uniform gaps, digits under the bars (move them with the X/Y offsets if needed).

## 0.2.15 — 2026-12-03

- **One-click update**: when a new version exists, an **Update** button appears in the title bar
  next to the version. One click checks, downloads, verifies SHA-256, installs and restarts the
  app. The update dialog's main button now also checks and installs in one go, and the startup
  notification has a one-click Update action.
- **EAN-13 / UPC-A digits are evenly spaced**: a space between every digit, all gaps the same,
  across the whole number (no extra grouping gap in the middle).
- **Generate EAN-13 button** in the barcode inspector: creates a random valid number with the
  correct check digit and switches the barcode to EAN-13.

## 0.2.13 — 2026-12-03

- **Barcode digits can be moved separately**: the barcode inspector now has "Digits offset X"
  and "Digits offset Y" in millimetres. Move the EAN-13/UPC-A number left/right or up/down
  (for example, closer to the bars or below the barcode). Works for Code 128/39 captions too.

## 0.2.12 — 2026-12-03

- EAN-13 / UPC-A digits got a small gap above and below, so they no longer touch the bars or the
  bottom edge of the barcode.

## 0.2.11 — 2026-12-03

- **EAN-13 / UPC-A digits now sit inside the symbol**: data bars are shortened, guard bars
  extend down and the number is placed between them (first digit in the left quiet zone, six
  digits under each half). Quiet zones added on both sides.
- **Multi-selection**: `Ctrl+A` selects every element; `Shift` or `Ctrl` + click adds or removes
  one element. The selection is moved, nudged and deleted as a group.
- **Elements can be parked outside the label**: drag a block away from the label and it stays
  visible on the canvas, but it is clipped in the preview and never printed.
- The canvas no longer clips the label contents, so off-label blocks remain visible.

## 0.2.9 — 2026-12-03

- **New template asks what you print first**: "Этикетка в рулоне" or "Лист A4", then shows only
  the matching sizes and sets the print mode of the new template.
- **Page setup no longer shows A4 fields for thermal labels**: sheet paper, margins and grid
  sections are hidden in thermal mode; the thermal sections are hidden in sheet mode.
- **Automatic updates from GitHub**: if there is no local update folder, the app uses
  `releases/latest/download/updates.json` from the GitHub repository. Every release now ships
  `updates.json` with the installer SHA-256, so other users get updates without configuring a
  source.
- Table column/row grips have a larger grab area (15 px instead of 11 px).

## 0.2.8 — 2026-12-03

- **Launching the app now always opens a window**: if an earlier copy is still running without a
  visible window, clicking the desktop icon or the Start menu entry brings up a window instead
  of doing nothing.
- **Hover highlight**: the element under the cursor is outlined on the canvas, so it is clear
  what a click will select.
- **Alt + click** on the canvas selects the next element in a stack of overlapping elements,
  so a block that lies under another can be reached without using the layers list.
- Clicking an empty part of the canvas clears the selection.
- EAN-13 / UPC-A digits sit flush under the bars.

## 0.2.7 — 2026-12-03

- **EAN-13 and UPC-A numbers are now grouped with spaces** in the human-readable text under
  the barcode: `4 843503 000179` instead of `4843503000179`. The check digit is added
  automatically when 12 (EAN-13) or 11 (UPC-A) digits are entered.
- The same grouped text is used on screen, in the print preview and on the printed label.

## 0.2.6 — 2026-12-03

- **Table line editing**: drag the inner vertical lines on the canvas to change column widths
  and the horizontal lines to change row heights. Sizes are saved in `.sticker` and scaled with
  the table.
- **Header background is off by default** — the grey header row is gone; enable
  "Header background" in the inspector if you need a fill. Tables created earlier lose the
  default grey fill automatically.
- New "Even out" button resets all columns and rows to equal size.
- Wider inspector labels so long English and Russian captions fit without clipping.

## 0.2.5 — 2026-12-01

- **Russian / English interface** with a `RU | EN` switch in the top bar; Russian stays the
  default, the choice is remembered. All screens, dialogs, hints, validation messages and
  print checks are translated; user data (template names, fields, CSV rows, label text) is
  never translated.
- **English documentation**: rewritten `README.md`, added `README.ru.md`, MIT license,
  screenshots and GitHub Actions build workflow.
- **Desktop shortcut**: the Windows installer now always creates a **StickerPrint** shortcut
  on the desktop and in the Start menu, and registers `.sticker` files.
- New `scripts/create-shortcut.ps1` and `npm run shortcut` to create a desktop shortcut for an
  unpacked, installed or portable build.
- `STICKER_USER_DATA` environment variable to run the app against an isolated data folder.
- Inspector labels wrap instead of being clipped in long languages.

## 0.2.4 — 2026-12-01

- New **table** element: rows and columns, header row, borders, font, padding, alignment,
  cell background and field placeholders inside cells.
- Full-screen table editor with add/remove row and column.
- Tables are printed, exported to PDF and saved in `.sticker` files.

## 0.2.3 — 2026-12-01

- Thermal roll layout with **1 / 2 / 3 labels across**, roll width and column gap; columns are
  limited by the roll width and the printer driver.
- Automatic feed gap (2 mm) for the 50 × 30 preset; page height = label height + gap.
- A4 sheet rows (2 or 3 rows) and per-page label limits.

## 0.2.2 — 2026-12-01

- **View rotation** `Ctrl+X` rotates the design view without changing the printed size.
- Job-level copy count up to 2000.
- **Barcode series**: from/to/step, copies per value, zero padding, `{{serial}}`.
- Thermal print method selector (direct thermal / thermal transfer) and label gap.
- Rich-text zoom and `.btw` text extraction with copy and TXT export.

## 0.2.1 — 2026-12-01

- Page setup dialog: margins, gaps, columns, rows and cell skip with live preview.
- Rich text inside one text block: bold, italic, underline, colour.
- Drag & drop of `.btw`, `.sticker` and `.json` files.

## 0.2.0 — 2026-12-01

- Workspace rulers, fixed element positioning and millimetre-accurate layout.
- `.sticker` and `.btw` file opening; BarTender preview as an underlay.
- In-app updates with SHA-256 verification.

## 0.1.0

- First working version: label designer, thermal and A4 printing, PDF export, templates.
