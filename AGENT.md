# AGENT.md

Guide for AI coding agents and contributors working in **PI-Food**.

## Project Overview

**PI-Food** (Henry Individual Project — Food) is a full-stack recipe discovery and creation web application. It combines recipe data from the external [Spoonacular API](https://spoonacular.com/food-api) with user-created recipes stored in PostgreSQL.

## Tech Stack

- **Frontend (`client/`)**: React 17 (`react-scripts` 4.0.3), Redux + `redux-thunk`, React Router DOM v6 (`^6.3.0`), Axios, CSS Modules (`*.module.css`).
- **Backend (`api/`)**: Node.js, Express 4, Sequelize 6, PostgreSQL (`pg`), Axios, `dotenv`, `cors`, `morgan`.
- **Testing**:
  - Backend: Mocha (`^8.2.1`), Chai (`^4.2.0`), Supertest (`^6.0.1`), `supertest-session`.
  - Frontend: Jest + React Testing Library (`@testing-library/react` `^11.2.6`, `@testing-library/jest-dom`).

## Repository Structure

```text
PI-Food-main/
├── api/
│   ├── index.js                      # Entry point: syncs Sequelize, seeds diets, starts server
│   ├── package.json
│   ├── src/
│   │   ├── app.js                    # Express app, middleware, CORS, error handler
│   │   ├── db.js                     # Sequelize connection, model loader, Recipe<->Diet M:N
│   │   ├── apiInfo/allData.js        # Spoonacular + DB fetchers (getApiInfo, getDbInfo, getAllRecipes, allDiets)
│   │   ├── models/
│   │   │   ├── Recipe.js             # Recipe model (UUID PK, title, summary, healthScore, etc.)
│   │   │   └── Diet.js               # Diet model (unique title)
│   │   ├── routes/index.js           # Express router (/, /recipes, /recipes/:id, /types)
│   │   └── utils/config/index.js     # API_KEY, Spoonacular URLs, BACKEND_PORT (3001)
│   └── tests/
│       ├── models/recipe.spec.js     # Sequelize model tests
│       └── routes/country.spec.js    # Express route tests
└── client/
    ├── package.json
    └── src/
        ├── App.js                    # BrowserRouter + Routes + Footer
        ├── App.test.js               # App smoke tests
        ├── components/               # JSX components + *.module.css (note: Datail.jsx typo)
        └── redux/
            ├── actions/index.js      # Action types & async thunks
            ├── reducer/index.js      # rootReducer (recipes, allRecipes, diets, detail)
            └── store/index.js        # Redux store configuration
```

## Environment Setup

### Backend (`api/.env`)
Create `api/.env` (never commit `.env` files):

```env
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_NAME=food
API_KEY=your_spoonacular_api_key
PORT=3001
```

In development (`NODE_ENV !== "production"`), `api/src/db.js` connects to `postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}/food`.

## Common Commands

### Backend (`api/`)
```bash
cd api
npm install
npm start                              # Runs nodemon -L on port 3001
npx mocha ./tests/**/*.spec.js --exit  # Run tests once without watch mode
```

### Frontend (`client/`)
> **Node >= 17 Note**: `react-scripts@4.0.3` uses older OpenSSL/webpack APIs. On modern Node.js (e.g., Node 18–24), prefix commands with `NODE_OPTIONS=--openssl-legacy-provider`.

```bash
cd client
npm install
NODE_OPTIONS=--openssl-legacy-provider npm start
NODE_OPTIONS=--openssl-legacy-provider npm run build
CI=true NODE_OPTIONS=--openssl-legacy-provider npm test
```

## Coding Conventions & Rules

1. **Styling**: Use **CSS Modules** (`ComponentName.module.css`) or plain CSS only. Do **not** add external UI/CSS libraries (e.g., Bootstrap, Tailwind, Material UI).
2. **Client-Side Filtering & Sorting**: Diet filtering and sorting by name (`ORDER_BY_NAME`) and health score (`ORDER_BY_HSCORE`) are handled in the Redux reducer (`client/src/redux/reducer/index.js`). Always return new array references instead of mutating state with `.sort()`.
3. **Spoonacular API Limits**: Do not make unnecessary calls to Spoonacular (`API_RECIPES_INFO` fetches `number=100`). Mock `allData` in automated tests.
4. **Known Quirks**:
   - `client/src/components/Datail.jsx` is spelled `Datail.jsx` (paired with `Detail.module.css`). Keep imports consistent unless refactoring both the filename and `App.js`.
   - `api/index.js` uses `conn.sync({ force: false })`. Set `force: true` only intentionally in local dev to reset tables.
5. **Code Discovery**: When `codebase-memory-mcp` is available, prefer `search_graph`, `trace_path`, `get_code_snippet`, and `get_architecture` before falling back to grep/glob.

## Git & Verification Workflow

- Never commit `.env` or `node_modules/`.
- Run both `api/` and `client/` test suites before pushing.
- Use clear, descriptive commit messages (e.g., `docs: add AGENT.md, DESIGN.md, and TODO.md`, `test: fix recipe model and route tests`).
