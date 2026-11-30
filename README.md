# Comic Studio CLI (Multi-Book & Multi-Volume DDD Pipeline)

پلتفرم تولید کتاب کمیک (Graphic Novel / Comic Book) مبتنی بر معماری **Domain-Driven Design (DDD)** با پشتیبانی از چند کتاب و چند جلد، سناریونویسی و صفحه‌آرایی هوشمند با Gemini، تولید مستقیم تصویر + Visual QA، خروجی سازگار با **Google Flow**، ویرایشگر تعاملی HTML و تولید PDF بدون مرورگر (Headless) در قطع‌های استاندارد و دلخواه.

---

## ویژگی‌های کلیدی

- **چندکتابی و چندجلدی (`books/<bookSlug>/volumes/<volumeSlug>/`)**:
  - مدیریت همزمان چندین کتاب و چندین جلد برای هر کتاب
  - اشتراک‌گذاری مرجع کاراکترها (`characters/`) در تمام جلدهای یک کتاب
- **معماری تمیز DDD**:
  - `src/domain/`: موجودیت‌ها، ۷ چیدمان استاندارد کمیک، قوانین اعتبارسنجی و Portها
  - `src/application/`: Use Caseهای مستقل از زیرساخت
  - `src/infrastructure/`: آداپتورهای Gemini API، فایل‌سیستم، رندر HTML/ویرایشگر و خروجی PDF با `puppeteer-core`
  - `src/presentation/cli/`: رابط کاربری تعاملی ترمینال + دستورات مستقیم CLI
- **۷ چیدمان واقعی کمیک**:
  - `splash_cover`, `bleed_merge`, `cinematic_inset`, `diagonal_action`, `asymmetric_story`, `grid_quad`, `manga_five`
- **ویرایشگر کامل کتاب کمیک در خروجی HTML**:
  - حالت ویرایشگر و حالت مطالعه (اسکرول عمودی، تک‌صفحه‌ای ورق‌زدن، دوصفحه‌ای کتاب باز)
  - جابه‌جایی و ویرایش متن حباب‌ها، تغییر نوع حباب (`speech`, `shout`, `thought`, `whisper`)، چرخش دم، تغییر اندازه فونت و عرض، افزودن حباب/راوی/افکت صوتی جدید، زوم تصویر پنل، `Undo/Redo` و خروجی HTML مستقل
- **خروجی PDF بدون مرورگر (Headless Vector-Scaled PDF)**:
  - پشتیبانی از قطع‌های استاندارد (`a4`, `a5`, `b5`, `us_comic`, `roghi`, `vaziri`, `rahli`) و قطع دلخواه (`WxH` بر حسب میلی‌متر)
  - مقیاس‌دهی برداری دقیق بدون افت کیفیت در هر قطع کتاب

---

## راه‌اندازی و نصب

```bash
npm install
```

فایل `.env` را در ریشه پروژه بسازید و کلید Gemini را قرار دهید:

```env
GEMINI_API_KEY=your_api_key_here
```

---

## دستورات CLI

| دستور | توضیح |
| --- | --- |
| `npm start` | اجرای منوی تعاملی CLI برای مدیریت کتاب‌ها، جلدها و تولید خروجی |
| `npm run status` | نمایش وضعیت کتاب و جلد فعال |
| `npm run plan` | تولید یا بارگذاری سناریو و صفحه‌آرایی (`master-plan.json`) |
| `npm run build` | ساخت فایل HTML و `flow-bundle.json` |
| `npm run generate` | تولید مستقیم کاراکترها و پنل‌های باقی‌مانده با Gemini + Visual QA |
| `npm run pdf -- us_comic` | خروجی PDF بدون مرورگر (قطع‌های مجاز: `a4`, `a5`, `b5`, `us_comic`, `roghi`, `vaziri`, `rahli`, `170x240`) |

---

## تست، Lint و Format

```bash
npm test          # اجرای تست‌های واحد (node:test + tsx)
npm run typecheck # بررسی تایپ‌های TypeScript
npm run lint      # بررسی قوانین ESLint
npm run lint:fix  # اصلاح خودکار خطاهای ESLint
npm run format    # فرمت خودکار کدها با Prettier
```

تنظیمات خودکار **Format on Save** و **ESLint Fix on Save** برای VS Code در مسیر `.vscode/settings.json` قرار داده شده است.
