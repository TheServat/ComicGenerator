# Comic Studio — Multi-Book & Multi-Volume DDD Graphic Novel Platform

A Domain-Driven Design (DDD) platform for creating authentic, multi-panel comic books and graphic novels. Features a **Vue 3 + TypeScript Web Control Center & Interactive Comic Editor**, a **windowed `blessed` TUI**, Gemini storyboarding, direct image generation with automated Visual QA, **Google Flow** integration, and vector-scaled headless PDF export.

---

## Google Flow Tool

> **[Universal Comic Studio on Google Flow](https://flow.google.com/shared/tool/1f18eb7a-8f8d-4481-8ea2-fd298b912085)**

![Flow Tool Preview](flow/tool-preview.png)

The Flow tool is a **React + TypeScript** app that connects directly to the Google Flow AI image-generation pipeline. Use it to:

- Import `flow-bundle.json` exported from this project (run `npm run build` first).
- Lock reference images for each character (Face 1:1 & Full-Body 3:4) so they appear consistently in every panel.
- Configure Dynamic Art Direction, negative prompts, and global style anchors.
- Batch-generate all comic panels with Automated Visual QA retries.
- Export final panel images back into the project or download them as a ZIP.

### Git Setup — Add the Tool to Your Flow Project

The tool source lives in `flow/tool/` (React + TypeScript + Vite). After cloning this repo, the tool is ready to build and deploy:

```bash
# 1 — Clone the repo (first time only)
git clone https://github.com/TheServat/ComicGenerator.git
cd YOUR_REPO

# 2 — Install root dependencies
npm install

# 3 — Build & install the Flow tool
cd flow/tool
npm install
npm run build
cd ../..

# 4 — Generate a volume bundle for Flow
npm run build          # builds flow-bundle.json + standalone HTML for active volume
```

> **Tip:** `flow/tool-icon.jpg` and `flow/tool-preview.png` are committed to the repo and used as the tool icon and preview image respectively in Google Flow's tool catalog.

After making changes to the Flow tool source, commit and push:

```bash
git add flow/
git commit -m "feat(flow): <describe your change>"
git push
```

---

## Key Features

- **Vue 3 + TypeScript Control Center & Comic Editor (`web/`)**:
  - Manage books & volumes, edit `prompts/*.md`, inspect pages/panels/characters, configure book settings, and export PDFs.
  - **Integrated Comic Studio Editor**: Drag & drop elements, double-click inline text editing, **3-pass seamless SVG bubbles & 2-handle draggable tails**, live page layout switching, panel image pan/zoom/filters, `Undo/Redo`, RTL Persian pagination (excluding cover & back cover, with auto-renumbering), and **direct save to volume files** (`Ctrl+S`).
- **Multi-Book & Multi-Volume Workspace (`books/<bookSlug>/volumes/<volumeSlug>/`)**:
  - Shared `character-bible.json` and `characters/` reference sheets at the book level for 100% cross-volume character consistency.
  - Includes **Shahnameh (Volumes 1–5 ready)** in a **28-volume roadmap** (`books/shahnameh/roadmap.md`), each volume structured as **52 pages** (1 Front Cover + 50 Story Pages with unique Ganjoor couplets + 1 Back Cover).
- **Clean DDD Architecture**:
  - `src/domain/`: Entities, 7 comic layouts (`splash_cover`, `bleed_merge`, `cinematic_inset`, `diagonal_action`, `asymmetric_story`, `grid_quad`, `manga_five`), domain validation, PDF trim formats, and ports.
  - `src/application/`: Infrastructure-agnostic use cases.
  - `src/infrastructure/`: Gemini API planner & image/QA adapters, filesystem repository, standalone HTML renderer, and headless `puppeteer-core` PDF exporter.
  - `src/presentation/`: Windowed `blessed` TUI (`cli/`), scriptable CLI flags, and Node HTTP API + Vue SPA server (`web/`).
- **Headless Vector-Scaled PDF Export**:
  - Standard trim sizes (`a4`, `a5`, `b5`, `us_comic`, `roghi`, `vaziri`, `rahli`) and custom dimensions (`WxH` in mm) with zero quality loss, automatically applying saved editor overrides (`comic-layout.json`).

---

## Setup

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO

# Install dependencies
npm install
cd web && npm install && npm run build && cd ..
```

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_api_key_here
```

---

## Commands

| Command                   | Description                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run web`             | Launch the Vue 3 + TypeScript Web Control Center & Editor (`http://localhost:4170`)       |
| `npm run web:dev`         | Run Vite dev server with hot reload (`http://localhost:5173`)                             |
| `npm run web:build`       | Typecheck (`vue-tsc`) and build `web/dist/`                                               |
| `npm start`               | Launch the windowed interactive `blessed` TUI                                             |
| `npm run status`          | Print active book/volume status                                                           |
| `npm run plan`            | Generate or load `master-plan.json` from `prompts/*.md`                                   |
| `npm run build`           | Export `flow-bundle.json` and build standalone interactive HTML                           |
| `npm run generate`        | Generate missing character sheets & panels via Gemini + Visual QA                         |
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

# نسخه فارسی — Comic Studio

پلتفرم تولید کتاب کمیک (Graphic Novel / Comic Book) مبتنی بر معماری **Domain-Driven Design (DDD)** شامل **پنل کنترل و ویرایشگر پیشرفته با Vue 3 + TypeScript**، رابط ترمینال پنجره‌ای (`blessed`)، سناریونویسی با Gemini، تولید مستقیم تصویر + Visual QA، خروجی سازگار با **Google Flow** و خروجی PDF بدون مرورگر (Headless).

---

## ابزار Google Flow

> **[Universal Comic Studio در Google Flow](https://flow.google.com/shared/tool/1f18eb7a-8f8d-4481-8ea2-fd298b912085)**

![پیش‌نمایش ابزار Flow](flow/tool-preview.png)

ابزار Flow یک اپلیکیشن **React + TypeScript** است که مستقیماً به پایپ‌لاین تولید تصویر Google Flow متصل می‌شود:

- فایل `flow-bundle.json` را که از این پروژه خروجی گرفته‌اید (با `npm run build`) ایمپورت کنید.
- تصاویر مرجع هر کاراکتر (چهره ۱:۱ و تمام‌قد ۳:۴) را قفل کنید تا در تمام پنل‌ها یکدست بمانند.
- آرت دایرکشن پویا، پرامپت‌های منفی و رفرنس استایل سراسری تنظیم کنید.
- همه پنل‌های کمیک را به صورت دسته‌ای با بازبینی خودکار Visual QA تولید کنید.
- تصاویر نهایی را در پروژه ذخیره کنید یا به صورت ZIP دانلود کنید.

### راهنمای Git — افزودن ابزار به پروژه Flow

کد ابزار در پوشه `flow/tool/` قرار دارد (React + TypeScript + Vite). بعد از کلون کردن مخزن، ابزار آماده ساخت و استقرار است:

```bash
# ۱ — کلون مخزن (فقط دفعه اول)
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO

# ۲ — نصب وابستگی‌های اصلی
npm install

# ۳ — ساخت و نصب ابزار Flow
cd flow/tool
npm install
npm run build
cd ../..

# ۴ — تولید بسته جلد برای Flow
npm run build   # می‌سازد flow-bundle.json و HTML مستقل برای جلد فعال
```

> **نکته:** فایل‌های `flow/tool-icon.jpg` و `flow/tool-preview.png` در مخزن git کامیت شده‌اند و به عنوان آیکن و تصویر پیش‌نمایش ابزار در کاتالوگ Flow استفاده می‌شوند.

پس از ایجاد تغییر در کد ابزار Flow:

```bash
git add flow/
git commit -m "feat(flow): <توضیح تغییر>"
git push
```

---

## ویژگی‌های کلیدی

- **پنل وب و ویرایشگر کمیک با Vue 3 + TypeScript (`npm run web`)**: مدیریت کتاب‌ها و جلدها، ویرایش فایل‌های پرامپت، مشاهده پنل‌ها و کاراکترها، تنظیمات کتاب، ویرایشگر کامل حباب‌ها با فلش دو‌نقطه‌ای SVG بدون درز، تغییر چیدمان صفحات، زوم/کادر/فیلتر پنل‌ها، `Undo/Redo`، شماره‌گذاری فارسی راست‌به‌چپ و **ذخیره مستقیم تغییرات در فایل جلد (`Ctrl+S`)**.
- **چندکتابی و چندجلدی (`books/<bookSlug>/volumes/<volumeSlug>/`)**: اشتراک‌گذاری `character-bible.json` و تصاویر مرجع کاراکترها (`characters/`) در سطح کتاب برای حفظ یکدستی شخصیت‌ها در تمام جلدها.
- **نقشه ۲۸ جلدی شاهنامه (`books/shahnameh/roadmap.md`)**: ۵ جلد اول (`vol-1` تا `vol-5`) هر کدام با **۵۲ صفحه** (۱ کاور + ۵۰ صفحه داستانی با ۵۰ بیت یکتا از گنجور + ۱ صفحه انتها) آماده تولید تصویر و ویرایش هستند.
- **خروجی PDF بدون مرورگر (Headless)**: پشتیبانی از قطع‌های `a4`، `a5`، `b5`، `us_comic`، `roghi`، `vaziri`، `rahli` و ابعاد دلخواه (`170x240`) با مقیاس‌دهی برداری بدون افت کیفیت و اعمال خودکار تغییرات ویرایشگر (`comic-layout.json`).

## دستورات پرکاربرد

- `npm run web` — اجرای پنل کنترل و ویرایشگر Vue روی `http://localhost:4170`
- `npm start` — اجرای محیط تعاملی پنجره‌ای در ترمینال (`blessed`)
- `npm run build` — ساخت خروجی HTML و `flow-bundle.json`
- `npm run pdf -- us_comic` — خروجی PDF بدون مرورگر
- `npm test` / `npm run lint` / `npm run typecheck` — تست، لینت و بررسی تایپ‌ها
