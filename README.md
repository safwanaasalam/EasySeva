# EasySeva

EasySeva is a bilingual (English/Malayalam), responsive Kerala public-services information guide. It is a static HTML/CSS/JavaScript site styled with Bootstrap; no account, server database, or personal-data submission is needed. Checklist selections stay in the visitor's browser using local storage and can be downloaded as text or printed.

## Run locally

From the project folder, run `python3 -m http.server 3000 --directory public` and open `http://localhost:3000`.

Bootstrap styles and icons, and the optional typefaces, are loaded from CDNs. An internet connection is needed for those assets; the core page and interactions are plain HTML, CSS, and JavaScript.

## Information accuracy notice

This project is an independent public-services information guide, not a Government of Kerala website and not an application portal. Service checklists, eligibility notes, indicative Akshaya/portal charges, and e-District Citizen Charter processing times are compiled from official Kerala portals for guidance only and can vary by sub-service or local office. Follow the linked official source or ask the responsible department/Akshaya centre before applying.

Official portal links included in the application: Kerala e-District, K-SMART (Kerala LSGD), Kerala Civil Supplies e-Citizen, Sevana Social Security Pension (LSGD), Kerala e-Grantz, Kerala Farmers' Welfare Fund Board, UIDAI, and Kerala Akshaya.

## EasySeva Assistant

The floating assistant is a bilingual (English/Malayalam), rule-based guide powered by the service data in `public/app.js`. It answers questions about required documents, eligibility, steps, fees/timelines, helplines, and official portals directly in the browser without requiring any server or API key.

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml`, which automatically deploys the `public/` directory to GitHub Pages whenever you push to the `main` branch.

1. Create a new repository on GitHub (for example, `easyseva`).
2. Push this folder to GitHub:
   ```sh
   git add .
   git commit -m "Deploy EasySeva to GitHub Pages"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **GitHub Actions**.
5. Once the **Deploy EasySeva to GitHub Pages** workflow finishes under the **Actions** tab, your site will be live at `https://<your-username>.github.io/<your-repo>/`.

> Note: GitHub Pages serves static files only and cannot run server-side functions or store secret API keys. If you ever want to connect an external AI endpoint later, set `CHATBOT_ENDPOINT` in `public/app.js` to your HTTPS API URL.
