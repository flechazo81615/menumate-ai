# MenuMate

MenuMate is a student project: a multimodal AI assistant that reads Czech, German, French, and English restaurant menus and explains them in Traditional Chinese or English.

## Architecture

- Frontend: HTML, CSS, vanilla JavaScript (GitHub Pages)
- Backend: Cloudflare Workers
- Model: Gemini API (multimodal image understanding)
- API key: stored as a Cloudflare Worker secret, never in frontend code

## Project structure

```text
menumate-ai/
├── index.html
├── style.css
├── app.js
└── worker/
    ├── index.js
    └── wrangler.toml
```

## 1. Create a GitHub repository

Create a new **public** repository named `menumate-ai`. Upload `index.html`, `style.css`, `app.js`, and the `worker/` folder to the repository root.

GitHub Pages is public. Do not upload API keys, `.dev.vars`, passwords, or private information.

## 2. Get a Gemini API key

1. Open https://aistudio.google.com/apikey
2. Create an API key.
3. Keep it private. Do not paste it into `app.js` or commit it to GitHub.

The Worker currently calls `gemini-3.6-flash` through the Gemini `generateContent` REST endpoint. If that model is not enabled for your key, check the models available to your project and update the model ID in `worker/index.js`.

## 3. Deploy the backend to Cloudflare Workers

1. Create/sign in to https://dash.cloudflare.com/
2. Open **Workers & Pages** and create a Worker.
3. Name it `menumate-api`.
4. Deploy a starter Worker once, then open its code editor.
5. Replace the Worker code with the contents of `worker/index.js` and deploy.
6. Open the Worker **Settings → Variables and Secrets**.
7. Add a secret named `GEMINI_API_KEY` with the key from Google AI Studio.
8. Add a text variable named `ALLOWED_ORIGIN` with your GitHub Pages origin, for example `https://YOUR-GITHUB-USERNAME.github.io` (no repository path, no trailing slash).
9. Save/deploy the Worker again.

Copy the Worker URL. It looks like `https://menumate-api.YOUR-SUBDOMAIN.workers.dev`.

## 4. Connect the frontend to the Worker

Open `app.js` and replace:

```js
const API_URL = "https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev";
```

with your real Worker URL. Commit the change to GitHub.

## 5. Enable GitHub Pages

1. Open your repository → **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/(root)`.
4. Save and wait for the deployment to finish.
5. Open the published Pages URL shown in the Pages settings.

## 6. Test the app

- Upload a clear menu photo in JPG, PNG, or WEBP format.
- Try a Czech menu first, then German, French, and English.
- Check original dish names and prices against the image.
- Test a blurry or small-text menu to observe limitations.
- Try the English output option as a second test.

## Local preview

You can preview the frontend with VS Code Live Server at `http://127.0.0.1:5500`. The Worker allows that local origin for development. The production Worker must have `ALLOWED_ORIGIN` set to your GitHub Pages origin.

## Important limitations

- AI may misread small, blurry, rotated, handwritten, or decorative text.
- Ingredient explanations may rely on general culinary knowledge, not the restaurant's exact recipe.
- Always confirm allergens, dietary requirements, and uncertain ingredients with restaurant staff.
- The demo does not save uploaded menu images or user accounts.
- Public demo endpoints can be abused. Before sharing widely, add rate limiting and usage monitoring in Cloudflare, and review Gemini API quotas and billing.

## Suggested evidence for the course report

1. Screenshot of the GitHub repository and file structure.
2. Screenshot of the deployed website.
3. Screenshot of the uploaded menu preview.
4. Screenshot of Gemini-generated results.
5. Test screenshots for Czech, German, French, and English menus.
6. Prompt comparison: basic translation vs. detailed dish explanation vs. menu assistant.
7. Record a short screen demo (under 3 minutes).

## License and image credits

The hero image is loaded from Unsplash as a remote image. Replace it with a properly licensed image if your course requires explicit image attribution.
