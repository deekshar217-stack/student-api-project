# Student API

Full-stack Student Management REST API based on the BASDLI507 lab PDF.

## Requirements
- Node.js 18+
- MongoDB local installation or MongoDB Atlas database
- VS Code

## 1. Configure the backend
Open a terminal in the `server` folder:

```bash
npm install
```

Copy `.env.example` to `.env` and fill in your MongoDB connection string and secrets.

```bash
npm run dev
```

The API runs at `http://localhost:3001`. Check `http://localhost:3001/health`.

## 2. Run the React frontend
Open a second terminal in the `client` folder:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/students?page=1&limit=10&search=ra&sort=marks` | List, search, paginate and sort |
| GET | `/api/students/:id` | Fetch one student |
| POST | `/api/students` | Create a student |
| PUT | `/api/students/:id` | Replace a student |
| PATCH | `/api/students/:id` | Partially update a student |
| DELETE | `/api/students/:id` | Delete a student |
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/health` | Health check |

Registration/login are public. Creating a student is available to the React contact form; read, update and delete student routes require `Authorization: Bearer <accessToken>`. This lets the contact form submit a record without requiring a visitor account.

## First use
1. Register an account in the frontend.
2. Log in.
3. Use the student table to view, edit, update or delete records.
4. Submit the contact form to create a student record.

## Deployment note
GitHub Pages hosts static frontend files only. It cannot run Express or connect directly to MongoDB. Deploy the `server` folder to a Node hosting service (for example Render or Railway), configure its environment variables, then set the frontend's `VITE_API_URL` to the deployed backend URL. The React frontend can then be deployed to GitHub Pages. See `DEPLOYMENT.md`.

Never commit `.env` or real database credentials to GitHub.
