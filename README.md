<p align="center">
  <img src="docs/hero.svg" alt="Markdown to PDF Converter, an in-browser editor: a formatting toolbar and a split view with the Markdown source on the left and a live rendered preview on the right. A heading, a task list, a fenced code block and a table render live, then Export PDF builds a styled A4 PDF with the document title, a DRAFT watermark and a page footer, saved to Downloads" width="100%">
</p>

<div align="center">

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Marked](https://img.shields.io/badge/marked-000000?style=for-the-badge)](https://marked.js.org/)
[![jsPDF](https://img.shields.io/badge/jsPDF-111111?style=for-the-badge)](https://github.com/parallax/jsPDF)
[![KaTeX](https://img.shields.io/badge/KaTeX-329698?style=for-the-badge)](https://katex.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Markdown → PDF: a full in-browser Markdown editor with a live preview that exports a styled, paginated PDF — document metadata, watermark, header & footer, themes. 100% client-side, nothing uploaded.**

<a href="https://atanu.tech/Markdown_to_PDF_Converter/"><img src="docs/website.svg" alt="Open the Markdown to PDF editor" width="266"></a>

[🌐 Open Editor](https://atanu.tech/Markdown_to_PDF_Converter/) • [✨ Features](#-features) • [🐛 Report Bug](https://github.com/atanucsejgec/Markdown_to_PDF_Converter/issues/new) • [💡 Request Feature](https://github.com/atanucsejgec/Markdown_to_PDF_Converter/issues/new)

</div>

---

## 🎯 What it is

A complete Markdown editor that lives in your browser. Write (or paste, or drag in a `.md` file) on the left, watch it render on the right, then **export a polished, paginated PDF** — with your document's title and author, a watermark, a header and footer, and themed styling. No sign-up, no server; your text never leaves the page.

---

## ✨ Features

### ✍️ A real Markdown editor

<p align="center"><img src="docs/editor.svg" alt="A formatting toolbar with bold, italic, headings, lists, task lists, blockquotes, code, KaTeX math, links, images, tables and a table of contents; split / editor / preview views, find and replace, undo and redo, dark and light themes, history and autosave, drag-and-drop of a Markdown file, and keyboard shortcuts" width="100%"></p>

### 🖨️ A styled PDF, your way

<p align="center"><img src="docs/export.svg" alt="PDF export options: A4 or Letter, document metadata (title, author, subject), a DRAFT watermark behind the text, a custom header and footer with page numbers, and themed styling — all client-side, nothing uploaded" width="100%"></p>

### 🧰 In detail

| Feature | What it does |
|---|---|
| 👀 **Live split preview** | Markdown on the left, rendered HTML on the right — split, editor-only or preview-only |
| 🧱 **Full Markdown** | Headings, **bold** / *italic*, lists, task lists, blockquotes, tables, images, links, HR, TOC |
| ∑ **Math & code** | KaTeX math and syntax-highlighted fenced code blocks |
| 🔍 **Find & replace** | Search the source with replace (`Ctrl+H`) |
| 🕘 **History & autosave** | Undo / redo and your work saved locally between visits |
| 🌓 **Themes** | Dark and light, carried through to the exported PDF |
| 📄 **PDF export** | A4 / Letter, title · author · subject metadata, watermark, header & footer, page numbers |
| 🔒 **Private** | Everything runs in the browser — nothing is uploaded |

---

## 📲 Setup

Just open the [editor online](https://atanu.tech/Markdown_to_PDF_Converter/) — there's nothing to install.

To run your own copy:

```bash
git clone https://github.com/atanucsejgec/Markdown_to_PDF_Converter.git
cd Markdown_to_PDF_Converter
```

Then open `index.html` in any modern browser (double-click it, or `xdg-open index.html`).

---

## 🚀 How to Use

1. Open the [editor](https://atanu.tech/Markdown_to_PDF_Converter/)
2. **Type or paste** Markdown on the left — or **drag in a `.md` file**
3. Use the toolbar (or shortcuts: `Ctrl+B`, `Ctrl+I`, `Ctrl+K`, `Ctrl+H`) to format
4. Watch the **live preview** on the right; switch views with the split / editor / preview buttons
5. Open the PDF settings: set **title, author, watermark, header/footer and page size**
6. Click **Export PDF** — your styled PDF downloads

---

## 🛠️ Tech Stack

<div align="center">

[![My Skills](https://skillicons.dev/icons?i=html,css,js&theme=dark)](https://skillicons.dev)

</div>

| Part | What |
|---|---|
| HTML + CSS | The editor shell, split layout and themes |
| Vanilla JavaScript (modules) | `editor-manager`, `preview-manager`, `pdf-generator`, `history-manager`, `settings-manager`, … |
| [marked](https://marked.js.org/) | Markdown → HTML |
| [KaTeX](https://katex.org/) | Math rendering |
| [highlight.js](https://highlightjs.org/) | Code syntax highlighting |
| [jsPDF](https://github.com/parallax/jsPDF) + [html2canvas](https://html2canvas.hertzen.com/) | Rendering the styled PDF |

---

## 📁 Project Structure

```text
Markdown_to_PDF_Converter/
├── index.html
├── scripts/
│   ├── app.js               # wires everything together
│   ├── editor-manager.js    # the editor + toolbar
│   ├── preview-manager.js   # live preview
│   ├── markdown-parser.js   # marked + KaTeX + highlight
│   ├── pdf-generator.js     # jsPDF + html2canvas export
│   ├── settings-manager.js  # metadata, watermark, header/footer
│   ├── history-manager.js   # undo / redo
│   ├── storage-manager.js   # autosave
│   ├── theme-manager.js     # dark / light
│   └── file-handler.js      # drag & drop, open / save
├── styles/                  # editor, sidebar, theme, animations
└── docs/                    # README pictures (animated SVG)
```

---

## ❓ FAQ

**Is my text uploaded anywhere?**
No. Parsing, preview and PDF generation all run in your browser. Your work is saved only in local storage.

**Does it support math and code highlighting?**
Yes — KaTeX for math and highlight.js for fenced code blocks.

**Can I add a watermark or a custom footer?**
Yes, in the PDF settings — plus title/author metadata, header/footer text and page numbers.

**A4 or Letter?**
Either — pick it in the export settings.

---

## 👨‍💻 Developer

<div align="center">

**Atanu Biswas**

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/atanucsejgec)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/atanu-biswas-58aa0b28b/)
[![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/atanubiswas7450/)

</div>

---

## 👥 Contributors

<div align="center">

[![Contributors](https://contrib.rocks/image?repo=atanucsejgec/Markdown_to_PDF_Converter)](https://github.com/atanucsejgec/Markdown_to_PDF_Converter/graphs/contributors)

</div>

---

## 📄 License

Released under the [MIT License](LICENSE).

---

## 🙏 Acknowledgements

* [marked](https://marked.js.org/), [KaTeX](https://katex.org/) and [highlight.js](https://highlightjs.org/) for parsing and rendering
* [jsPDF](https://github.com/parallax/jsPDF) and [html2canvas](https://html2canvas.hertzen.com/) for the PDF export

---

<div align="center">

⭐ If this helps you ship better docs, please star the repository! ⭐

[🌐 Open Editor](https://atanu.tech/Markdown_to_PDF_Converter/) • [🐛 Report Bug](https://github.com/atanucsejgec/Markdown_to_PDF_Converter/issues/new)

</div>

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:2563EB,100:E5534B&height=120&section=footer&animation=fadeIn" width="100%"/>
</p>
