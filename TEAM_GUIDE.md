# EasySeva Team Guide (No Git Commands Needed)

Each module has **one dedicated file** inside `public/modules/` matching the **Easy Seva Project Progress** sheet so nobody edits the same file or breaks someone else's work.

| Team Member(s) | Module | Your File (edit ONLY this file) | Mount Container(s) / Hooks |
| --- | --- | --- | --- |
| **Alisha & Diya** | Expanded Services + Related Services Links | `public/modules/alisha-diya-services.js` | `EasySeva.registerService(...)`, `EasySeva.onDetailRender(...)` |
| **Aliya** | Smart Search, Filters & Voice Search | `public/modules/aliya-search.js` | `#module-search-filters`, `EasySeva.setSearchMatcher(...)` |
| **Devika** | Interactive Eligibility Checker & Multi-Service Estimator | `public/modules/devika-eligibility.js` | `#module-eligibility-hub` |
| **Hanna** | Accessibility Suite, Read-Aloud & 14-District Help Hub | `public/modules/hanna-accessibility.js` | `#module-accessibility-bar`, `#module-help-hub`, `EasySeva.onDetailRender(...)` |

*(Note: Niya and Safwana completed the core web platform, UI, bilingual framework, Kerala portal accuracy updates, Gemini-powered chatbot Worker, and GitHub Pages deployment.)*

## How to work on your part
1. Open `https://github.com/safwanaasalam/EasySeva`.
2. Click the green **Code** button → **Download ZIP**, and extract the folder on your laptop.
3. Open the folder in **VS Code**.
4. Open **only your own file** inside `public/modules/` and write your code (you can also add CSS inside your file using `EasySeva.addStyles('my-id', '...')`).
5. To preview your changes, open `public/index.html` using VS Code **Live Server** (or run `python3 -m http.server 3000 --directory public`).
6. When you're done, send **only your single `.js` file** to Safwana (or upload it to `public/modules/` on GitHub).
