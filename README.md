# GenAI Recipe App

A polished full-stack recipe app built with React + Vite on the frontend and an Express REST API on the backend.

The app now uses a **committed JSON file store** (no PostgreSQL required).

## Features

- Recipe list page with responsive card-based UI
- Recipe detail page with ingredients and step-by-step instructions
- Search recipes by title, description, tags, and ingredients
- Add new recipes with a form that persists to a committed file
- Sample data (14 recipes) stored in `server/data/recipes.json`
- RESTful API endpoints (`GET`, `POST`, `PUT`, `DELETE`)

## Tech Stack

- Frontend: React, React Router, Vite
- Backend: Node.js, Express
- Storage: Local JSON file (`server/data/recipes.json`)

## Project Structure

```text
GenAI-recipe-app/
  server/
    data/
      recipes.json
    index.js
    seed.js
    seedData.js
    storage.js
  src/
    components/
    lib/
    pages/
    App.jsx
    App.css
    main.jsx
  .env.example
  package.json
  vite.config.js
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables (optional)

Copy `.env.example` to `.env` if you want custom settings:

```bash
cp .env.example .env
```

Optional variables:

- `PORT`
- `RECIPES_FILE` (custom path to recipes JSON)

### 3. Run the app

```bash
npm run dev
```

This starts:

- API server: `http://localhost:3001`
- Frontend app: `http://localhost:5173`

## Committed Data Workflow

- Initial sample recipes live in `server/seedData.js`
- Persisted/committable recipes file is `server/data/recipes.json`
- New recipes submitted from the UI are written to `server/data/recipes.json`

If you want to refresh sample recipes:

```bash
npm run seed
```

If you want to reset the file to only the sample recipes:

```bash
npm run seed:reset
```

## API Endpoints

- `GET /api/health`
- `GET /api/recipes`
- `GET /api/recipes?search=chicken`
- `GET /api/recipes/:id`
- `POST /api/recipes`
- `PUT /api/recipes/:id`
- `DELETE /api/recipes/:id`
