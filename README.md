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
