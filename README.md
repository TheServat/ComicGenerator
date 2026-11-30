# Comic Studio CLI — Multi-Book & Multi-Volume DDD Pipeline

A Domain-Driven Design (DDD) platform for creating authentic, multi-panel comic books and graphic novels. Powered by Gemini for storyboarding, Persian/English comic lettering & layout planning, direct image generation with automated Visual QA, **Google Flow** integration, an interactive HTML comic book & editor, and vector-scaled headless PDF export.

> **Google Flow Tool:** [Universal Comic Studio on Google Flow](https://flow.google.com/shared/tool/1f18eb7a-8f8d-4481-8ea2-fd298b912085)

---

## Key Features

- **Multi-Book & Multi-Volume Workspace (`books/<bookSlug>/volumes/<volumeSlug>/`)**:
  - Manage multiple comic series and multiple volumes per series.
  - **Cross-Volume Character Consistency**: Shared `character-bible.json` and `characters/` reference sheets at the book level ensure recurring characters look identical across volumes.
- **Clean DDD Architecture**:
  - `src/domain/`: Core entities, 7 authentic comic layouts, domain validation rules, PDF trim formats, and ports.
  - `src/application/`: Infrastructure-agnostic use cases.
  - `src/infrastructure/`: Gemini API planner & image/QA adapters, filesystem repository, HTML/editor renderer, and headless `puppeteer-core` PDF exporter.
  - `src/presentation/cli/`: Windowed interactive terminal UI (`blessed`) + scriptable CLI flags.
- **7 Authentic Comic Layouts**:
  - `splash_cover`, `bleed_merge`, `cinematic_inset`, `diagonal_action`, `asymmetric_story`, `grid_quad`, `manga_five`
- **Full Interactive HTML Comic Book & Editor**:
  - **Editor & Reader Modes**: Vertical scroll, single-page flip (arrow keys), two-page open-book spread, and zoom.
  - **Full Lettering Studio**: Drag & drop bubbles, inline text editing, bubble type switching (`speech`, `shout`, `thought`, `whisper`), tail flipping, font/width/rotation controls, add new bubbles/narration/SFX, panel image zoom, `Undo/Redo`, and standalone HTML export.
- **Headless Vector-Scaled PDF Export**:
  - Standard trim sizes (`a4`, `a5`, `b5`, `us_comic`, `roghi`, `vaziri`, `rahli`) and custom dimensions (`WxH` in mm) with zero quality loss.

---

## Setup

```bash
npm install
```

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_api_key_here
```

---

## CLI Commands

| Command | Description |
| --- | --- |
| `npm start` | Launch the windowed interactive `blessed` TUI |
| `npm run status` | Print active book/volume status |
| `npm run plan` | Generate or load `master-plan.json` from `prompts/*.md` |
| `npm run build` | Export `flow-bundle.json` and build interactive HTML |
| `npm run generate` | Generate missing character sheets & panels via Gemini + Visual QA |
| `npm run pdf -- us_comic` | Export headless PDF (`a4`, `a5`, `b5`, `us_comic`, `roghi`, `vaziri`, `rahli`, `170x240`) |

---

## Testing, Linting & Formatting

```bash
npm test          # Run unit tests (node:test + tsx)
npm run typecheck # Run TypeScript compiler check
npm run lint      # Run ESLint
npm run lint:fix  # Auto-fix ESLint issues
npm run format    # Format codebase with Prettier
```

VS Code auto-formatting and ESLint fix-on-save are configured in `.vscode/settings.json`.

---
---

# نسخه فارسی — Comic Studio CLI

پلتفرم تولید کتاب کمیک (Graphic Novel / Comic Book) مبتنی بر معماری **Domain-Driven Design (DDD)** با پشتیبانی از چند کتاب و چند جلد، سناریونویسی و صفحه‌آرایی هوشمند با Gemini، تولید مستقیم تصویر + Visual QA، خروجی سازگار با **Google Flow**، ویرایشگر تعاملی HTML و تولید PDF بدون مرورگر (Headless) در قطع‌های استاندارد و دلخواه.

> **لینک ابزار در Google Flow:** [Universal Comic Studio](https://flow.google.com/shared/tool/1f18eb7a-8f8d-4481-8ea2-fd298b912085)

## ویژگی‌های کلیدی

- **چندکتابی و چندجلدی (`books/<bookSlug>/volumes/<volumeSlug>/`)**: مدیریت همزمان چندین کتاب و جلد، همراه با اشتراک‌گذاری `character-bible.json` و تصاویر مرجع کاراکترها (`characters/`) برای حفظ یکدستی شخصیت‌ها در تمام جلدها.
- **رابط کاربری پنجره‌ای در ترمینال (`blessed`)**: اجرای `npm start` محیط تعاملی پنجره‌ای با پنل‌های وضعیت، منوی عملیات و لاگ زنده را باز می‌کند.
- **ویرایشگر کامل کتاب کمیک در HTML**: حالت مطالعه (تک‌صفحه‌ای، دوصفحه‌ای، اسکرول)، افزودن و ویرایش حباب دیالوگ/فریاد/فکر/نجوا، کادر راوی، افکت صوتی، زوم پنل، `Undo/Redo` و خروجی HTML مستقل.
- **خروجی PDF بدون مرورگر (Headless)**: پشتیبانی از قطع‌های `a4`، `a5`، `b5`، `us_comic`، `roghi`، `vaziri`، `rahli` و ابعاد دلخواه (`170x240`) با مقیاس‌دهی برداری بدون افت کیفیت.

## دستورات پرکاربرد

- `npm start` — اجرای محیط تعاملی پنجره‌ای (TUI)
- `npm run build` — ساخت خروجی HTML و `flow-bundle.json`
- `npm run pdf -- us_comic` — خروجی PDF بدون مرورگر
- `npm test` / `npm run lint` / `npm run typecheck` — تست، لینت و بررسی تایپ‌ها
