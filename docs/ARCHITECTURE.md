# PI-Food — System Architecture

Technical architecture documentation for **PI-Food**, a full-stack recipe discovery and creation platform built with **React 17**, **Redux**, **Node.js / Express 4**, **Sequelize 6**, **PostgreSQL**, and the **Spoonacular Food API**.

---

## 1. System Overview

PI-Food follows a decoupled client-server architecture:

- **Frontend (`client/`)**: Single-Page Application (SPA) built with React 17, React Router, Redux + `redux-thunk`, Axios, and CSS Modules. Responsible for routing, controlled form validation, client-side filtering, sorting, and 9-items-per-page pagination.
- **Backend (`api/`)**: Express 4 REST API serving as an aggregation and persistence layer between the SPA, PostgreSQL, and the external Spoonacular API.
- **Database (`PostgreSQL`)**: Stores user-created recipes and canonical diet types in a many-to-many relationship managed by Sequelize.
- **External Provider (`Spoonacular API`)**: Supplies up to 100 curated recipes (`complexSearch` with `addRecipeInformation=true`) and diet metadata.

```mermaid
flowchart LR
    Browser["User Browser"] --> SPA["React 17 + Redux SPA (client/)"]
    SPA -->|Axios HTTP/JSON| Express["Express 4 REST API (api/)"]
    Express -->|Sequelize ORM| PG[("PostgreSQL (food)")]
    Express -->|Axios HTTPS + TTL Cache| Spoon["Spoonacular Food API"]
```

---

## 2. Backend Layered Architecture

To keep HTTP transport decoupled from business rules and external integrations, the backend follows a four-layer architecture:

```text
HTTP Request
   │
   ▼
┌─────────────────────────────────────────────────────────┐
│ 1. Routes (api/src/routes/)                             │
│    Express Router definitions & endpoint mapping        │
└──────────────────────────┬──────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────┐
│ 2. Controllers (api/src/controllers/)                   │
│    Request parsing, input validation, HTTP status codes │
└──────────────────────────┬──────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────┐
│ 3. Services (api/src/services/)                         │
│    • cache.service.js       (Redis + memory TTL cache)  │
│    • spoonacular.service.js (API fetch + cache adapter) │
│    • recipes.service.js     (DB + API merge & lookup)   │
│    • diets.service.js       (Diet seeding & queries)    │
└──────────────────────────┬──────────────────────────────┘
                           ▼
┌─────────────────────────────────────────────────────────┐
│ 4. Models (api/src/models/ & api/src/db.js)             │
│    Sequelize schemas: Recipe, Diet, recipes_diets (M:N) │
└─────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

1. **Routes (`routes/`)**: Maps URL paths and HTTP verbs (`GET /recipes`, `GET /recipes/:id`, `POST /recipes`, `GET /diets`, `GET /types`) to controller handlers. Contains no business or SQL logic.
2. **Controllers (`controllers/`)**: Extracts `req.query`, `req.params`, and `req.body`; enforces payload validation (`400 Bad Request` on missing/invalid fields); delegates work to services; and formats HTTP responses (`200`, `201`, `404`, `500`).
3. **Services (`services/`)**:
   - `spoonacular.service.js`: Fetches recipes from Spoonacular (`number=100`, `addRecipeInformation=true`), normalizes fields (`id`, `title`, `summary`, `healthScore`, `analyzedInstructions`, `image`, `dishTypes`), extracts diets from both boolean flags (`vegetarian`, `vegan`, `glutenFree`) and the `diets` array, and caches results in memory with a TTL.
   - `recipes.service.js`: Merges cached Spoonacular recipes with PostgreSQL recipes, performs case-insensitive title/name filtering, routes `:id` lookups by ID format (integer vs. UUID), and persists new recipes with their `Diet` associations.
   - `diets.service.js`: Seeds the `Diet` table on startup via `Diet.findOrCreate` and serves all available diet types.
4. **Models (`models/`)**: Defines Sequelize schemas (`Recipe`, `Diet`) and the `recipes_diets` join table.

---

## 3. Spoonacular Integration & In-Memory TTL Cache

Spoonacular enforces strict daily request quotas on free-tier API keys. Querying `complexSearch?number=100&addRecipeInformation=true` on every incoming `GET /recipes` or `GET /recipes/:id` request introduces high latency and quickly exhausts the daily quota.

### Caching Strategy

```mermaid
sequenceDiagram
    participant Client as Express Service
    participant Cache as In-Memory TTL Cache
    participant API as Spoonacular API

    Client->>Cache: getCachedRecipes()
    alt Cache Hit (age < TTL)
        Cache-->>Client: Return normalized 100 recipes
    else Cache Miss or Expired
        Cache->>API: GET /recipes/complexSearch?number=100&addRecipeInformation=true
        API-->>Cache: Raw JSON results
        Cache->>Cache: Normalize recipes & diets, store timestamp
        Cache-->>Client: Return normalized 100 recipes
    end
```

- **Adapter (`cache.service.js`)**: Uses Redis via `ioredis` when `REDIS_URL` is configured (`lazyConnect: true`, `maxRetriesPerRequest: 1`) and transparently falls back to an in-memory TTL `Map` when Redis is absent or unreachable.
- **TTL Window**: Configurable expiration (default 10 minutes) avoids stale data while protecting the daily Spoonacular quota.
- **Diet Normalization**: Per `README.md`, diet extraction inspects both the `diets` string array and the top-level boolean properties (`vegetarian`, `vegan`, `glutenFree`) returned when `addRecipeInformation=true` is enabled, deduplicating them into `{ title: string }[]`.
- **Single-Recipe Fallback**: When a numeric ID is requested via `GET /recipes/:id`, the service checks the cached 100-recipe list first and can fall back to `GET /recipes/{id}/information` if not present in the cached slice.

---

## 4. Hybrid ID Model (UUIDv4 vs. Integer)

As highlighted in `README.md`, recipes originate from two distinct sources:

| Source | ID Type | Example | Storage |
| :--- | :--- | :--- | :--- |
| **Spoonacular API** | Positive Integer | `716429` | External API / In-memory cache |
| **User-Created (PostgreSQL)** | UUID v4 | `a3f1c2d4-8b9e-4f1a-9c2d-1234567890ab` | `Recipe` table (`DataTypes.UUID`) |

### Why Hybrid IDs?

If the local `Recipe` table used auto-incrementing integers (`1, 2, 3...`), a user-created recipe with `id = 1` would collide with a Spoonacular recipe with `id = 1` when navigating to `/recipes/:id`.

Using `DataTypes.UUID` (`defaultValue: DataTypes.UUIDV4`) for PostgreSQL records guarantees global uniqueness across both sources:
- **UUID format** → Query PostgreSQL (`Recipe.findByPk(id, { include: Diet })`).
- **Numeric format** → Look up in the Spoonacular cache / `/recipes/{id}/information`.

---

## 5. Database Schema (PostgreSQL + Sequelize)

Defined in `api/src/models/Recipe.js`, `api/src/models/Diet.js`, and `api/src/db.js`:

```mermaid
erDiagram
    RECIPE {
        UUID id PK "DataTypes.UUID, default UUIDV4"
        STRING title "NOT NULL"
        TEXT summary "NOT NULL"
        STRING creditsText "Nullable"
        INTEGER healthScore "0..100, Nullable"
        JSON_ARRAY analyzedInstructions "ARRAY(JSON), Nullable"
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
    RECIPE ||--o{ RECIPES_DIETS : "belongsToMany"
    DIET ||--o{ RECIPES_DIETS : "belongsToMany"
```

---

## 6. Frontend Unidirectional Data Flow (Redux)

The React SPA uses a strict unidirectional data flow powered by Redux and `redux-thunk`:

```mermaid
flowchart TB
    UI["React Components<br/>(Home, SearchBar, Detail, RecipeCreate)"]
    Actions["Action Creators & Thunks<br/>(getRecipes, getRecipesTitle, filterRecipesByType, orderByName, orderByHScore)"]
    API["Express REST API<br/>(Axios)"]
    Reducer["rootReducer (Pure Functions)<br/>Immutable state updates"]
    Store["Redux Store<br/>{ recipes, allRecipes, diets, detail }"]

    UI -->|dispatch(action)| Actions
    Actions -->|Async HTTP (thunk)| API
    API -->|JSON payload| Actions
    Actions -->|{ type, payload }| Reducer
    Reducer -->|New state reference| Store
    Store -->|useSelector()| UI
```

### State Shape & Client-Side Operations

- **`allRecipes`**: Master array populated by `GET /recipes`. Preserved untouched during diet filtering so switching filters never loses records.
- **`recipes`**: Active working array rendered by `Home.jsx` and sliced by `Paginate.jsx` (**9 recipes per page**).
- **`diets`**: Canonical diet list fetched from `GET /diets` / `GET /types`.
- **`detail`**: Selected recipe object(s) fetched from `GET /recipes/:id`, cleared via `cleanDetail()` on unmount.
- **Immutability Rule**: Sorting actions (`ORDER_BY_NAME`, `ORDER_BY_HSCORE`) clone arrays (`[...state.recipes].sort(...)`) rather than mutating state in place, ensuring React detects reference changes reliably.

---

## 7. Architectural Decision Records (ADRs)

### ADR-001: Hybrid UUIDv4 + Integer Recipe Identifiers
- **Context**: Recipes come from both PostgreSQL and Spoonacular.
- **Decision**: Use `UUIDV4` as the primary key in `Recipe` while keeping Spoonacular's native integer IDs.
- **Consequence**: Zero ID collisions on `/recipes/:id` and `/recipe/:id` without needing a prefixing scheme.

### ADR-002: Layered Backend (`Routes → Controllers → Services → Models`)
- **Context**: Placing Spoonacular calls, DB queries, and HTTP responses directly inside route handlers couples transport to business logic and complicates unit testing.
- **Decision**: Separate routes, controllers, services, and Sequelize models.
- **Consequence**: Services can be unit-tested with mocked Spoonacular responses, and controllers remain thin.

### ADR-003: Distributed Redis Cache with In-Memory TTL Fallback
- **Context**: Spoonacular's free tier has a strict daily request limit, and `number=100` payloads are relatively static within a session. Multi-instance deployments also benefit from shared caching.
- **Decision**: Add `cache.service.js` backed by Redis (`ioredis`) when `REDIS_URL` is set, with transparent fallback to an in-memory TTL `Map` when Redis is unavailable.
- **Consequence**: Fast response times and quota protection in both single-process local development and multi-instance production environments.

### ADR-004: Client-Side Filtering, Sorting, and Pagination
- **Context**: `README.md` prohibits delegating filtering, sorting, or pagination to Spoonacular query flags.
- **Decision**: Perform diet filtering, alphabetical sorting, health score sorting, and 9-per-page pagination in the Redux store / React components.
- **Consequence**: Instant UI updates without extra network round-trips once `allRecipes` is loaded.
