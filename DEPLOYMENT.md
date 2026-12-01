# Deploying CodeLens AI on Vercel (100% Free Tier)

This project is structured as a **single-repo full-stack app** so both the React + Monaco frontend and the Express + Mongoose + Gemini API deploy together on **Vercel Hobby (Free)**.

## Only 2 Environment Variables Needed
You do **not** need to configure `JWT_SECRET`, `JWT_EXPIRES_IN`, `GEMINI_MODEL`, or `CLIENT_ORIGIN`—they are handled automatically by the server:
- **JWT signing key**: Automatically derived server-side via HMAC-SHA256 from your private environment credentials (consistent across all Vercel serverless instances), with `7d` token expiry.
- **CORS / Client Origin**: Automatically matched to your Vercel deployment domain and same-origin host headers.
- **Gemini Model**: Defaults to `gemini-4-hydrogen` (free tier).

## Step-by-Step Deployment Checklist

### 1. MongoDB Atlas Network Access
1. Open your MongoDB Atlas cluster -> **Network Access** -> **Add IP Address**.
2. Choose **Allow Access from Anywhere** (`0.0.0.0/0`) so Vercel's serverless functions can connect.
3. Copy your `mongodb+srv://...` connection string.

### 2. Push to GitHub & Import into Vercel
1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository (leave Vite defaults as-is; `vercel.json` handles `/api/*` and SPA routing).
3. Add **only these 2 Environment Variables** in Vercel:

| Variable | Value |
| --- | --- |
| `MONGO_URI` | Your MongoDB Atlas connection string (`mongodb+srv://...`) |
| `GEMINI_API_KEY` | Your free-tier Gemini API key |

4. Click **Deploy**.
