# StickerPrint — Label Print Programme

[Русская версия](README.ru.md) · [Download](https://github.com/Andante944/Label-Print-Programm/releases/latest) · [Changelog](CHANGELOG.md)

A local desktop application for designing and printing labels and stickers — a simplified,
practical alternative to BarTender. Built with Electron and plain JavaScript; no server,
account or internet connection is required.

![StickerPrint](docs/screenshot-en.png)

## Features

- **Label designer** in millimetres with workspace rulers (like Photoshop/CorelDRAW),
  grid snapping, drag & drop, resize, rotation, layers and opacity.
- **Multi-selection:** `Ctrl+A` selects all elements, `Shift`/`Ctrl`+click adds or removes one;
  the whole selection can be moved or deleted together.
- **Off-label elements:** an element dragged outside the label stays visible on the canvas
  (so it can be parked aside) but is clipped in the preview and never printed.
- **Elements:** text, barcode (Code 128, EAN-13, Code 39, UPC-A), QR code,
  image/logo, rectangle, ellipse, line and **table**.
- **Barcode digits offset:** move the number under/inside a barcode left/right and up/down
  with two millimetre values in the inspector, and change the gap between digits with the third
  value next to them. EAN-13/UPC-A follow the standard layout: first digit outside the bars, six
  digits under each half, a separation in the middle. The **Generate EAN-13** button creates a
  random valid number with the correct check digit.
- **Rich text:** bold, italic, underline and colour for individual words inside one text block.
- **Paste from Word:** bold, italic, underline, strikethrough and text/background colours are
  kept; `Ctrl+Shift+V` pastes plain text.
- **Large text editor:** a full-size modal with B / I / U / S, colour and "clear formatting" for
  long texts.
- **In-place text editing:** double-click a text block on the canvas to type directly, with a
  floating B / I / U / colour toolbar, font family and font size.
- **Data fields** with formatting: text, number, price, date. Insert `{{name}}`, `{{price}}`,
  `{{date}}`, `{{counter}}`, `{{serial}}` into text, barcodes and table cells.
- **Excel and CSV import** with sheet selection, header row, interactive column mapping to label
  fields, live label preview and append/replace.
- **Serial barcodes:** step through a number range (e.g. 20 → 11 descending), with copies
  per value; the job can be repeated as a whole.
- **Print copies:** job-level copy count (up to 2000) plus per-row copies.
- **Thermal roll layout:** 1/2/3 labels across the roll, configurable roll width,
  column gap and feed gap. The step is label width + gap; the app limits columns by roll width.
- **Thermal printing:** exact page size, auto gap for 50 × 30 presets, direct thermal or
  thermal transfer selection (the method itself is set in the printer driver).
- **A4 sheets:** columns, **rows**, margins, gaps, cell skip for a partially used sheet and a
  live preview.
- **Canvas view rotation:** `Ctrl+X` or the “View” button rotates the design view 90° without
  changing the printed orientation or size.
- **Silent printing** to the selected Windows printer, plus PDF export.
- **Tables:** header row, borders, fonts, padding, alignment and field placeholders.
- **Templates:** create, duplicate, rename, import/export `.sticker`, open with `Ctrl+O`.
- **Open, view and extract text from BarTender `.btw`** files: embedded preview as an underlay,
  text strings with copy and “Save as TXT”.
- **File drag & drop:** drop `.btw`, `.sticker` or `.json` onto the window, or drop a
  **JPG/PNG/WebP/SVG image** / **PDF** to add it to the current label (the first PDF page becomes
  an image element).
- **Automatic updates:** check an update source, verify SHA-256 and install with one click.
- **Russian / English UI** with a language switch (default Russian).
- **Local data only** — no cloud, no telemetry.

## Download and install

Download the latest installer from
[GitHub Releases](https://github.com/Andante944/label-print-programm/releases/latest).

- **`StickerPrint-Setup-0.3.7.exe`** — Windows installer.
- **`StickerPrint-Portable-0.3.7.exe`** — portable build, no installation.

The installer:

- installs for the current user (no administrator rights needed);
- creates a **StickerPrint** shortcut on the **desktop** and in the Start menu;
- registers the `.sticker` file association;
- can launch the app after installation.

> The installer is not code-signed, so Windows SmartScreen may show an
> “Unknown publisher” warning. This is normal for a local build.

## Quick start

1. Open StickerPrint from the desktop shortcut.
2. Choose a template or create a new one.
3. Edit the label in the designer.
4. Go to **Data & print**, fill the rows and copy counts.
5. Select the printer, the print mode and click **Print**.
6. Use **Print check** under the printer list to verify the page size and print one test label.

Click the version badge in the title bar to open updates.

## Excel and CSV import

On **Data & print** click **Import**:

- choose or drag an `.xlsx`, `.xls` or `.csv` file, or paste CSV text;
- pick the sheet and whether the first row contains headers;
- match every file column to a label field, **Copies**, or skip it;
- the preview shows the first rows and a live label preview;
- choose whether to replace the current rows or append to them.

Columns are matched automatically by field name and common aliases (Название / Name,
Артикул / SKU, Цена / Price, Копии / Copies), and you can change any match manually.
One row = one label.

## Page setup

The **Page** button opens a live page-setup dialog:

- print mode: thermal roll or sheet;
- paper size and orientation;
- label size (width × height);
- thermal roll: roll width, labels across, column gap, feed gap;
- sheet: margins left/right/top/bottom, gaps, columns, rows, cell skip;
- print offset X/Y for printer calibration.

### Several labels across a thermal roll

Example: label **50 × 30 mm**, column gap **3 mm**, roll width **104 mm**.

- step = 50 + 3 = **53 mm**;
- two labels = 50 + 3 + 50 = **103 mm** — fits into 104 mm;
- three labels = **156 mm** — does not fit; the app limits the layout to two and shows a warning.

Page height = label height + feed gap. For 30 mm + 2 mm the page is 32 mm high.
Selecting the **50 × 30** preset automatically fills a 2 mm gap.

The final limit is always the printer driver: its media size must match the page size.

## Serial barcodes and copies

Open a barcode in the inspector → **Serial numbers**:

- **From** / **To** / **Step** — e.g. 20 → 11, step −1;
- **Copies per value** — how many identical labels per number;
- **Zero padding** — leading zeros;
- put `{{serial}}` in the barcode value, e.g. `460{{serial}}`.

Example: 20 → 11, step −1, 10 copies per value → 100 labels.
“Job copies” repeats the whole series.

## Tables

Add a table from the designer toolbar. In the inspector click **Edit table…**:

- edit cell contents, add/remove rows and columns;
- **drag the inner lines on the canvas** to change column widths and row heights;
- field placeholders work in cells (`{{name}}`, `{{price}}`, …);
- font, size, colour, alignment, padding, line height;
- first row as a header (bold, optional background — off by default);
- borders (on/off, colour, width), cell background;
- **Even out** resets all columns and rows to the same size.

Limits: 20 rows × 10 columns; per-cell formatting is not available yet.

## BarTender `.btw`

BarTender uses a closed, proprietary binary format. It cannot be converted into editable
objects by another application, including StickerPrint. What StickerPrint can do:

1. Extract the embedded label preview (PNG) from the `.btw` file.
2. Extract text strings and let you copy them or save them as TXT.
3. Create a new template at the required size with the preview as a 40 % underlay, then
   recreate the elements on top.
4. Save the result as a native `.sticker` file.

If no text is found, send one sample `.btw` file — the extractor can be extended for that
specific BarTender version.

## File formats

**`.sticker`** is the native template format: plain UTF-8 JSON with a format version.

```json
{
  "format": "stickerprint",
  "formatVersion": 1,
  "app": "StickerPrint",
  "template": { "schema": 1, "name": "Thermal 50 × 30", "widthMm": 50, "heightMm": 30 }
}
```

- Open: **Open…** in the left panel, `Ctrl+O`, drag & drop or double-click after installation.
- Save as: **Save as…**, `Ctrl+Shift+S`, or **Save…** in the inspector.
- Templates are auto-saved internally to `%APPDATA%\sticker-print\templates.json`.

## Updates

When a new version is published, the **version badge** in the title bar is highlighted. Click it
and the **Updates** dialog opens with the update already found; the **Update** button downloads
the installer, verifies its SHA-256, installs it silently and restarts the app — nothing has to
be downloaded or installed manually.

The **Updates** dialog:

- the source is set automatically to the GitHub release feed; a network folder or a custom URL
  can be entered instead;
- the main **Update** button checks and installs in one go;
- auto-check on startup can be enabled.

An update folder contains `updates.json` and the installer. A local folder can be placed at
`C:\ProgramData\StickerPrint\updates\updates.json`; the app finds it automatically.

**GitHub updates are the default.** If no local update folder exists, the app uses
`https://github.com/Andante944/Label-Print-Programm/releases/latest/download/updates.json`,
so every release published on GitHub is offered automatically to all users. Each release
contains `updates.json` with the SHA-256 of its installer.

The portable build cannot update itself; replace the executable manually.

## Printer setup

Printing goes through the Windows driver.

**Thermal printer (Zebra, TSC, Xprinter, Godex, …):**

1. Install the manufacturer’s driver, not a generic one.
2. Create a media size matching the page: width × height in mm (including the feed gap if your
   driver expects that).
3. Margins 0, scale 100 %, no “fit to page”.
4. Select the printer and **Thermal** mode in the app.
5. Correct the position with **Print offset X/Y** if needed.

**A4 label sheets:** A4 media, 100 % scale, margins 0; configure sheet margins, gaps and rows
in Page setup.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl+Z` / `Ctrl+Y` | Undo / redo |
| `Ctrl+S` | Save now |
| `Ctrl+Shift+S` | Save template to `.sticker` |
| `Ctrl+O` | Open template |
| `Ctrl+P` | Go to print / print |
| `Ctrl+D` | Duplicate element |
| `Ctrl+X` | Rotate design view 90° (print unchanged) |
| `Ctrl+C` / `Ctrl+V` | Copy / paste element |
| `Ctrl+Shift+V` in a text block | Paste text without Word formatting |
| Double-click a text block | Edit text directly on the canvas |
| `Esc` / `Ctrl+Enter` while editing | Finish in-place editing |
| `Delete` | Delete element |
| Arrow keys | Move 0.5 mm (`Shift` — 5 mm) |
| `Shift` while dragging | Disable snapping |
| `Shift` while rotating | 15° steps |
| `Ctrl + wheel` | Canvas zoom |
| `Ctrl+A` | Select all elements |
| `Shift + click` / `Ctrl + click` | Add or remove an element from the selection |
| `Alt + click` | Select the next element in a stack of overlapping elements |
| `Esc` | Clear selection |

Shortcuts work with Russian and English keyboard layouts. Arrow keys, `Delete` and `Ctrl+Z`
act on the canvas when it has focus; inside a text field normal text editing applies.

## Data storage

- Templates: `%APPDATA%\sticker-print\templates.json`
- Settings and draft tables: `%APPDATA%\sticker-print\settings.json`
- Window state: `%APPDATA%\sticker-print\window.json`
- Update settings: `%APPDATA%\sticker-print\update-settings.json`

Writes are atomic; the previous version is kept as `.bak`. The **Data folder** button opens
this folder.

## Build from source

Requirements: Node.js 20+.

```bat
git clone https://github.com/Andante944/label-print-programm.git
cd label-print-programm
npm install
npm start
```

Build the Windows installers:

```bat
npm run dist
```

Output:

- `dist\StickerPrint-Setup-0.3.7.exe`
- `dist\StickerPrint-Portable-0.3.7.exe`

Prepare an update folder:

```bat
npm run make-update
```

Checks and smoke test:

```bat
npm run check
npm run smoke
```

The smoke test checks the designer, all element types, printing to PDF, page setup, serial
numbers, thermal roll layout, localization and update downloading, and writes screenshots/PDF
to `smoke\`.

## Project structure

```
electron/      main process, silent printing, PDF, storage, updates
app/           renderer: UI, designer, inspector, data, print, i18n
  vendor/      JsBarcode, qrcode-generator (MIT), SheetJS xlsx (Apache-2.0), PDF.js (Apache-2.0)
build/         application icons
scripts/       check, update manifest generator
```

## Limitations

- No direct ZPL/TSPL generation; printing uses the Windows driver.
- One counter and one serial barcode definition per template.
- System fonts only.
- Up to 2000 labels per print job.
- Tables: equal column widths, no per-cell formatting yet, static rows.
- No database or network mode; data is stored in local JSON files.
- Portable build cannot self-update.

## Third-party components

- [JsBarcode](https://github.com/lindell/JsBarcode) — MIT
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) — MIT
- [SheetJS (xlsx)](https://sheetjs.com/) — Apache-2.0
- [PDF.js](https://mozilla.github.io/pdf.js/) — Apache-2.0
- Electron — MIT

See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## License

[MIT](LICENSE) © Etichete
