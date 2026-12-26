# DESIGN.md

Technical architecture and design overview of **PI-Food**.

## 1. System Architecture

PI-Food follows a classic client-server architecture with a React/Redux SPA communicating with an Express REST API backed by PostgreSQL and the external Spoonacular Food API.

```mermaid
flowchart LR
    User["User Browser"] --> Client["React 17 + Redux SPA (client/)"]
    Client -->|HTTP / Axios| API["Express 4 REST API (api/)"]
    API -->|Sequelize ORM| PG[("PostgreSQL (food)")]
    API -->|Axios HTTPS| Spoon["Spoonacular API"]
```

---

## 2. Backend Design (`api/`)

### 2.1 Database Schema

Defined in `api/src/models/Recipe.js`, `api/src/models/Diet.js`, and `api/src/db.js`:

```mermaid
erDiagram
    RECIPE {
        UUID id PK "Default UUIDV4"
        STRING title "NOT NULL"
        TEXT summary "NOT NULL"
        STRING creditsText "Nullable"
        INTEGER healthScore "0..100, Nullable"
        JSON_ARRAY analyzedInstructions "Nullable"
        STRING image "Default healthy plate URL"
        BOOLEAN createInDb "Default true, NOT NULL"
    }
    DIET {
        INTEGER id PK "Sequelize auto-increment"
        STRING title "NOT NULL, UNIQUE"
    }
    RECIPES_DIETS {
        INTEGER dietId FK
        UUID recipeId FK
    }
    RECIPE ||--o{ RECIPES_DIETS : has
    DIET ||--o{ RECIPES_DIETS : belongs_to
```

### 2.2 Startup & Seeding (`api/index.js`)

1. `conn.sync({ force: boolean })` synchronizes Sequelize models (`force = false` by default).
2. `server.listen(process.env.PORT || BACKEND_PORT)` starts Express on port `3001` (or `PORT`).
3. `dietLoader()` calls `allDiets()` from `api/src/apiInfo/allData.js` and populates the `Diet` table via `Diet.findOrCreate`.

### 2.3 API Endpoints (`api/src/routes/index.js`)

| Method | Path | Query / Body | Behavior |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | — | Health check returning `'Prueba de que todo irá bien'`. |
| `GET` | `/recipes` | `?title=<string>` | Calls `model.getAllRecipes()` (merges 100 Spoonacular recipes + DB recipes). Filters case-insensitively by `title` if provided; returns `404` if no match. |
| `GET` | `/recipes/:id` | `id` param | Filters `model.getAllRecipes()` by `r.id == id`. |
| `POST` | `/recipes` | `{ title, summary, healthScore, analyzedInstructions, image, createInDb, diet, creditsText }` | Creates `Recipe` in PostgreSQL and associates matching `Diet` records (`Diet.findAll({ where: { title: diet } })`). |
| `GET` | `/types` | — | Returns all `Diet` records from PostgreSQL. |

---

## 3. Frontend Design (`client/`)

### 3.1 Routing (`client/src/App.js`)

| Route | Component | Purpose |
| :--- | :--- | :--- |
| `/` | `LandingPage` | Welcome screen with entry button (`Recetas`) to `/home`. |
| `/home` | `Home` | Main recipe list with `SearchBar`, diet filter, name/healthScore sort, and `Paginate`. |
| `/recipe` | `RecipeCreate` | Controlled form to create a new recipe (`POST /recipes`). |
| `/recipe/:id` | `Detail` (`Datail.jsx`) | Detailed view of a single recipe (image, summary, health score, diets, steps). |
| `/about` | `About` | Developer profile / CV viewer (`react-pdf`). |

`Footer` is rendered persistently across all routes.

### 3.2 Redux State & Data Flow (`client/src/redux/`)

```javascript
initialState = {
  recipes: [],     // Active/filtered/sorted list rendered in Home
  allRecipes: [],  // Master copy fetched from GET /recipes
  diets: [],       // Diet types from GET /types
  detail: []       // Selected recipe detail from GET /recipes/:id
}
```

Key actions (`client/src/redux/actions/index.js`):
- Async thunks: `getRecipes`, `getRecipesTitle`, `getDiets`, `postRecipe`, `recipeDetail`.
- Sync actions: `filterRecipesByType`, `orderByName`, `orderByHScore`, `cleanDetail`.

### 3.3 Styling

All UI components use **CSS Modules** (`*.module.css`) alongside `App.css` and `index.css`, with no external CSS frameworks.

---

## 4. Known Technical Debt & Architectural Notes

1. **In-place Array Mutation in Reducer**: `ORDER_BY_HSCORE` and `ORDER_BY_NAME` in `client/src/redux/reducer/index.js` call `.sort()` directly on `state.allRecipes` / `state.recipes`. Cloning (`[...state.recipes].sort(...)`) prevents state mutation bugs.
2. **Uncached External API Calls**: `getAllRecipes()` calls Spoonacular (`number=100`) on every `GET /recipes` and `GET /recipes/:id` request, which risks exhausting daily API quotas and adds latency.
3. **Missing Error Handling in `POST /recipes`**: `api/src/routes/index.js` does not wrap `Recipe.create` in `try/catch`, does not `await recipeCreated.addDiet(dietDb)`, and always returns `200` even on invalid payloads.
4. **Filename Typo**: `client/src/components/Datail.jsx` is misspelled (`Detail` component).
5. **Boilerplate Test Mismatch**: `api/tests/models/recipe.spec.js` and `api/tests/routes/country.spec.js` still reference `name` from the Henry Countries/Food boilerplate instead of `title` and `summary`.
