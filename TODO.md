# TODO.md

Actionable backlog for **PI-Food**.

## Testing & Quality

- [x] Document architecture, conventions, and backlog (`AGENT.md`, `DESIGN.md`, `TODO.md`).
- [x] Update `api/tests/models/recipe.spec.js` to validate `Recipe` schema (`title`, `summary`, `healthScore` bounds).
- [x] Update `api/tests/routes/` tests to mock external Spoonacular calls and test `GET /`, `GET /recipes`, `GET /types`, and `POST /recipes`.
- [x] Add Redux reducer unit tests in `client/src/redux/reducer/index.test.js` (`GET_RECIPES`, `FILTER_BY_TYPES`, `GET_DIETS`, `CLEAN_DETAIL`).
- [ ] Add unit tests for `SearchBar`, `Paginate`, and `RecipeCreate` validation.

## Bug Fixes & Technical Debt

- [ ] **Reducer immutability**: Replace direct `.sort()` calls on `state.allRecipes` and `state.recipes` in `client/src/redux/reducer/index.js` with shallow copies (`[...arr].sort(...)`).
- [ ] **Backend route hardening** (`api/src/routes/index.js`):
  - Wrap `POST /recipes` in `try/catch`, validate required fields (`title`, `summary`), `await recipeCreated.addDiet(dietDb)`, and return `201` / `400` / `500`.
  - Return `404` status code (not just a `200` text string) when `GET /recipes/:id` finds no recipe.
  - Add `try/catch` error forwarding (`next(error)`) in `GET /recipes` and `GET /recipes/:id`.
- [ ] **Spoonacular caching**: Cache `getApiInfo()` results in memory or Redis (`ioredis` is already in `api/package.json`) to avoid hitting daily Spoonacular limits on every request.
- [ ] **Component rename**: Rename `client/src/components/Datail.jsx` -> `Detail.jsx` and update `client/src/App.js`.
- [ ] **Startup `dietLoader`**: `await` diet seeding in `api/index.js` and handle Spoonacular failures gracefully when `API_KEY` is missing or rate-limited.

## DevOps & Tooling

- [ ] Add `api/.env.example` and `client/.env.example` templates.
- [x] Add a non-watch `test:ci` script in `api/package.json` (`mocha ./tests/**/*.spec.js --exit`).
- [ ] Add GitHub Actions workflow to run `api` and `client` tests on push and pull requests.
