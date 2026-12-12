# Deployment guide

## Backend
Deploy the `server` folder to a Node.js hosting provider that supports Express.
- Build/install command: `npm install`
- Start command: `npm start`
- Add environment variables from `server/.env.example` in the hosting dashboard.
- Set `CLIENT_ORIGIN` to your deployed frontend URL.
- Use a MongoDB Atlas connection string for `MONGO_URI`.

Confirm the deployed backend works by opening `/health`.

## Frontend on GitHub Pages
1. In `client`, create `.env.production`:
   `VITE_API_URL=https://YOUR-BACKEND-HOST`
2. In `client/vite.config.js`, set `base` to `'/YOUR-REPOSITORY-NAME/'` (or `'/'` for a custom domain).
3. Run `npm install` and `npm run build`.
4. Publish the generated `client/dist` folder using GitHub Pages (GitHub Actions workflow or Pages deployment).

The frontend needs the backend to be deployed separately. A GitHub Pages URL alone cannot provide the Express API, authentication, or database.
