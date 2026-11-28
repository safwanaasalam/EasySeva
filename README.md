# EasySeva

EasySeva is a bilingual guide to public services in Kerala. It helps visitors find service information, prepare common documents, and reach the relevant official portals.

**Live site:** [safwanaasalam.github.io/EasySeva](https://safwanaasalam.github.io/EasySeva/)

## Run locally

From the project directory, start a local web server:

```sh
python3 -m http.server 3000 --directory public
```

Then open [http://localhost:3000](http://localhost:3000). Bootstrap styles, icons, and fonts load from CDNs, so an internet connection is needed for those assets.

## Features

- English and Malayalam content
- Service guides with typical documents, eligibility information, application steps, and fee or processing-time guidance
- Links to official Kerala service portals and help resources
- A built-in chatbot that answers questions using the service information in `public/app.js`
- A document checklist that stays in the browser and can be printed or downloaded

## Sources and limitations

EasySeva is an independent information guide, not a Government of Kerala website or an application portal. It does not submit applications or check application status. Requirements, eligibility, fees, and processing times can vary or change; confirm them with the relevant department or official portal before applying.

## Deployment

The GitHub Actions workflow in `.github/workflows/deploy.yml` publishes the `public/` directory to GitHub Pages when changes are pushed to `main`. Check the repository’s **Actions** tab for deployment status.

## Enable AI answers

The chatbot works without an AI service by using built-in answers. To enable Gemini, deploy the Cloudflare Worker in `chatbot-worker/` and connect the site to its URL. Gemini's free tier has usage limits and may use prompts to improve Google's products. The chatbot warns visitors not to enter personal details.

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Create a Cloudflare account, install Node.js, and open a terminal in `chatbot-worker/`.
3. Log in and deploy the Worker:
   ```sh
   npx wrangler login
   npx wrangler deploy
   ```
4. Save the Gemini key as an encrypted Worker secret:
   ```sh
   npx wrangler secret put GEMINI_API_KEY
   ```
   Paste the key when prompted. Do not put it in this repository or in `public/app.js`.
5. Copy the Worker URL printed by Wrangler. In `public/app.js`, set `CHATBOT_ENDPOINT` to that URL, for example:
   ```js
   const CHATBOT_ENDPOINT = 'https://easyseva-chatbot.easyseva-chatbot.workers.dev';
   ```
6. Commit and push the change. GitHub Pages will publish the site; the Worker responds to up to 20 questions per minute per visitor before throttling.
