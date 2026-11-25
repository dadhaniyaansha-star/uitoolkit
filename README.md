<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/98b08750-8413-4f4e-89b8-ae7a5d620e12

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy to Render

1. Push this repository to GitHub and create a Render **Web Service** from it.
2. Select Node as the runtime and use:
   - Build command: `npm ci --include=dev && npm run build`
   - Start command: `npm start`
3. Add `NODE_ENV=production` in the Render service's environment variables. Add
   `GEMINI_API_KEY` if you want Gemini-powered color generation.
4. For collaboration, create a Render PostgreSQL database and set `SQL_HOST`,
   `SQL_DB_NAME`, `SQL_USER`, and `SQL_PASSWORD` using its internal connection
   details. Apply the schema with
   `npx drizzle-kit push --config=src/db/drizzle.config.ts`; this also needs
   `SQL_ADMIN_USER` and `SQL_ADMIN_PASSWORD`.
5. Add the deployed `onrender.com` domain under Firebase Authentication's
   authorized domains so Google sign-in can work.

Never commit real API keys or database credentials. Use `.env.example` for
local variable names and enter production secrets in Render's Environment
settings.
