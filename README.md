# MyPDFBuilder

**Free, browser-based PDF and document tools.**

Create, convert, organize, and edit PDFs directly in your browser. No installation or account required.

🌐 [Visit MyPDFBuilder.com](https://mypdfbuilder.com/)

## ✨ Features

- **18 PDF tools** for everyday document tasks
- **15 languages** with persistent language preferences
- **Light and dark modes**
- **Responsive design** for desktop, tablet, and mobile
- **Drag-and-drop** file selection
- **Local document processing** in the browser
- **No account required**
- **Organized tool navigation** by category

## 🛠️ Available Tools

### Organize PDF

| Tool | Description |
|---|---|
| Merge PDF | Combine multiple PDFs in your preferred order. |
| Split PDF | Extract selected pages using page ranges. |

### Optimize PDF

| Tool | Description |
|---|---|
| Compress PDF | Optimize PDF structure and optionally remove metadata. |

### Convert to PDF

| Tool | Description |
|---|---|
| Text to PDF | Create formatted PDFs from text or TXT files. |
| JPG to PDF | Convert images into PDF pages with configurable dimensions. |
| Word to PDF | Create PDFs from Word document text. |
| PowerPoint to PDF | Convert supported presentation content into PDF. |
| Excel to PDF | Convert spreadsheet content into PDF. |
| HTML to PDF | Create PDFs from HTML content. |

### Convert from PDF

| Tool | Description |
|---|---|
| PDF to JPG | Export PDF pages as JPEG images. |
| PDF to Text | Extract selectable text from PDFs. |
| PDF to Word | Export PDF text to a Word document. |
| PDF to PowerPoint | Export PDF content to a presentation. |
| PDF to Excel | Export extracted content to a spreadsheet. |

### Edit and Manage PDF

| Tool | Description |
|---|---|
| Edit PDF | Add annotations and rotate pages. |
| Crop PDF | Adjust visible page boundaries. |
| Watermark PDF | Add text or image watermarks. |
| PDF Archive Metadata | Update PDF archive metadata. |

Conversion fidelity depends on the source document. Text-based Office conversions may omit images, charts, or complex formatting. Archive metadata editing does not certify PDF/A compliance.

## Audio & Video tools

The `/audio-video-tools/` section (also available at `/media/`) has 20 routes backed by shared browser processing: audio-to-WAV presets, WAV compression, audio and video trimming, ordered WAV merging, basic audio/video file details, SRT/WebVTT conversion, video-to-WebM conversion/compression, and audio extraction. Video conversion and compression use the browser's media decoder, canvas capture, and `MediaRecorder` to create WebM files.

Input codecs depend on browser support; the tool pages show supported inputs and limits. Processing and previews stay in the browser, and the application does not upload media. MP3 encoding, speech transcription, subtitle extraction, and subtitle generation are not available because this release has no MP3 encoder, media-container parser, or speech recognition engine configured. SRT and WebVTT text files can be converted between those two formats.

## 🌍 Supported Languages

English, Spanish, French, German, Hindi, Portuguese, Chinese, Arabic, Japanese, Korean, Russian, Italian, Turkish, Indonesian, and Bengali.

Language preferences persist across pages. Arabic supports right-to-left layout.

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Application development |
| Vite | Development server and production builds |
| Tailwind CSS | Responsive styling |
| PDF.js | PDF rendering and text extraction |
| pdf-lib | PDF manipulation |
| jsPDF | PDF generation |
| Lucide React | Interface icons |
| Playwright | Browser testing |
| Cloudflare Workers | Production hosting |

## 🚀 Getting Started

### Prerequisites

- Node.js 22 or newer
- npm

### Installation

```bash
git clone https://github.com/Abhishekpawar16/mypdfbuilder.git
cd mypdfbuilder
npm ci
```

### Development

```bash
npm run dev
```

Open the local URL displayed by Vite.

### Production Build

```bash
npm run build
```

The production output is generated in `dist/`.

### Preview the Build

```bash
npm run preview
```

## 🧪 Testing

Install Playwright's Chromium browser once.

```bash
npx playwright install chromium
```

Run the end-to-end tests.

```bash
npm run test:e2e
```

The test suite covers

- Tool navigation and browser history
- File selection and PDF downloads
- PDF page dimensions and conversion settings
- Audio & Video routes, categories, filtering, WAV processing, trimming, merging, subtitle conversion, and WebM processing
- Language selection and persistence
- Desktop and mobile layouts
- Cookie preferences and policy links

## ☁️ Deployment

The production site runs on Cloudflare Workers with static assets.

| Setting | Value |
|---|---|
| Repository | `Abhishekpawar16/mypdfbuilder` |
| Production branch | `main` |
| Development branch | `dev` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Deploy command | `npx wrangler deploy` |

### Deployment Workflow

1. Develop and test changes on `dev`.
2. Open a pull request from `dev` to `main`.
3. Review the changes and build results.
4. Merge the pull request to deploy production.

See [Deployment and SEO Guide](DEPLOYMENT_AND_SEO_GUIDE.md) for additional configuration details.

## 📁 Project Structure

```text
mypdfbuilder/
├── public/             # Static assets and translation catalogs
├── scripts/            # Page generation and localization scripts
├── src/
│   ├── components/     # React components and PDF tools
│   ├── data/           # Tool content and translations
│   ├── types/          # TypeScript definitions
│   ├── utils/          # PDF utilities
│   ├── App.tsx         # Main application
│   └── index.css       # Global styles
├── tests/
│   └── e2e/           # Playwright tests
├── package.json
├── vite.config.ts
└── wrangler.jsonc
```

## 📄 Privacy

Document processing takes place in the user's browser. The application has no document-processing backend or database.

Optional text drafts can be saved locally in browser storage.

Read the [Privacy Policy](https://mypdfbuilder.com/privacy-policy/) for more information.

## 🔎 SEO and Content

The production build generates dedicated tool pages, PDF guides, and a sitemap.

- Canonical URLs
- Page titles and descriptions
- Readable content for search engines
- Dedicated tool landing pages
- PDF guides and help pages

## 💰 AdSense

AdSense serving remains disabled until the required account approval, ad configuration, and applicable consent arrangements are in place.

## 🔗 Links

- [Live Website](https://mypdfbuilder.com/)
- [All PDF Tools](https://mypdfbuilder.com/tools/)
- [PDF Guides](https://mypdfbuilder.com/guides/)
- [Report an Issue](https://github.com/Abhishekpawar16/mypdfbuilder/issues)
- [Contact](https://mypdfbuilder.com/contact/)

## 👤 Maintainer

**Abhishek Pawar**

[GitHub](https://github.com/Abhishekpawar16)

---

Made for simpler PDF workflows.
