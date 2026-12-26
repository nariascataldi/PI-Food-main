# PI-Food — REST API Reference

Complete contract reference for the **PI-Food** Express backend (`api/`).

- **Default Base URL**: `http://localhost:3001`
- **Content-Type**: `application/json`
- **CORS**: Enabled (`Access-Control-Allow-Origin: *`, methods `GET, POST, OPTIONS, PUT, DELETE`)

---

## Endpoints Summary

| Method | Endpoint | Description | Success Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Health check | `200 OK` |
| `GET` | `/recipes` | List all recipes (Spoonacular + PostgreSQL) | `200 OK` |
| `GET` | `/recipes?name=<query>` | Search recipes by name (also supports `?title=`) | `200 OK` / `404 Not Found` |
| `GET` | `/recipes/:id` | Get single recipe detail by Integer or UUID | `200 OK` / `404 Not Found` |
| `POST` | `/recipes` | Create a new recipe in PostgreSQL | `201 Created` / `400 Bad Request` |
| `GET` | `/diets` | List all diet types (canonical `README.md` route) | `200 OK` |
| `GET` | `/types` | List all diet types (legacy alias) | `200 OK` |

---

## 1. Health Check

### `GET /`

Verifies that the Express server is running.

**Response (`200 OK`)**
```text
Prueba de que todo irá bien
```

---

## 2. List & Search Recipes

### `GET /recipes`

Returns the combined list of cached Spoonacular recipes (up to 100) and user-created recipes stored in PostgreSQL.

**Response (`200 OK`)**
```json
[
  {
    "id": 716429,
    "title": "Pasta with Garlic, Scallions, Cauliflower & Breadcrumbs",
    "summary": "Pasta with Garlic, Scallions, Cauliflower & Breadcrumbs might be a good recipe...",
    "creditsText": "Full Belly Sisters",
    "diets": [
      { "title": "dairy free" },
      { "title": "lacto ovo vegetarian" },
      { "title": "vegan" }
    ],
    "dishTypes": ["side dish", "lunch", "main course", "dinner"],
    "image": "https://spoonacular.com/recipeImages/716429-312x231.jpg",
    "healthScore": 19,
    "analyzedInstructions": [
      "Bring a large pot of salted water to a boil...",
      "Meanwhile, heat the olive oil in a large skillet..."
    ]
  },
  {
    "id": "a3f1c2d4-8b9e-4f1a-9c2d-1234567890ab",
    "title": "Anchi de Sémola",
    "summary": "Traditional dessert from Salta, Argentina.",
    "creditsText": "Abuela Emilia",
    "healthScore": 85,
    "analyzedInstructions": [
      "Boil water with cinnamon and lemon peel.",
      "Slowly whisk in yellow cornmeal."
    ],
    "image": "https://www.euskadi.eus/contenidos/informacion/alim_sal_plato/es_def/images/plato-saludable01.PNG",
    "createInDb": true,
    "diets": [
      { "title": "vegetarian" },
      { "title": "gluten free" }
    ]
  }
]
```

---

### `GET /recipes?name=<query>`

Filters recipes case-insensitively by substring match on `title`.
> **Backward Compatibility**: The query parameter `?title=<query>` is also supported as an alias for `?name=<query>`.

**Query Parameters**

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | No | Case-insensitive substring to match against recipe `title`. |
| `title` | `string` | No | Legacy alias for `name`. |

**Response (`200 OK`)**
Returns a JSON array of matching recipe objects (same schema as `GET /recipes`).

**Response (`404 Not Found`)**
Returned when no recipe matches the query string.
```json
{
  "error": "No se encontraron recetas con el nombre \"xyz\""
}
```

---

## 3. Get Recipe Detail

### `GET /recipes/:id`

Retrieves detailed information for a single recipe, supporting both **integer IDs** (Spoonacular) and **UUIDv4 IDs** (PostgreSQL).

**Path Parameters**

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `integer \| UUIDv4` | Yes | Recipe identifier (`716429` for Spoonacular, UUID for DB). |

**Response (`200 OK`)**
```json
[
  {
    "id": 716429,
    "title": "Pasta with Garlic, Scallions, Cauliflower & Breadcrumbs",
    "summary": "Pasta with Garlic, Scallions, Cauliflower & Breadcrumbs might be a good recipe...",
    "creditsText": "Full Belly Sisters",
    "diets": [
      { "title": "dairy free" },
      { "title": "vegan" }
    ],
    "dishTypes": ["lunch", "main course", "dinner"],
    "image": "https://spoonacular.com/recipeImages/716429-312x231.jpg",
    "healthScore": 19,
    "analyzedInstructions": [
      "Bring a large pot of salted water to a boil...",
      "Meanwhile, heat the olive oil in a large skillet..."
    ]
  }
]
```

**Response (`404 Not Found`)**
Returned when no recipe exists with the given `id`.
```json
{
  "error": "No se encontró la receta con id 99999999"
}
```

---

## 4. Create Recipe

### `POST /recipes`

Creates a new recipe in PostgreSQL and associates it with one or more existing `Diet` records in `recipes_diets`.

**Request Body**

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `title` | `string` | **Yes** | Non-empty recipe name. |
| `summary` | `string` | **Yes** | Non-empty dish summary. |
| `healthScore` | `integer` | No | `0` to `100` inclusive. |
| `analyzedInstructions` | `string[] \| JSON[]` | No | Ordered list of preparation steps. |
| `image` | `string` | No | Image URL (defaults to healthy plate placeholder if omitted). |
| `creditsText` | `string` | No | Author / attribution text. |
| `createInDb` | `boolean` | No | Defaults to `true`. |
| `diet` | `string \| string[]` | No | Diet title(s) matching records in `Diet` (e.g. `["vegetarian", "vegan"]`). |

**Example Request**
```json
{
  "title": "Anchi, a base de sémola de maíz amarilla",
  "summary": "Es una receta tradicional en Salta, riquísima y muy sana.",
  "healthScore": 95,
  "analyzedInstructions": [
    "Hervir agua con canela y cáscara de limón.",
    "Agregar la sémola en forma de lluvia revolviendo constantemente."
  ],
  "image": "https://img-global.cpcdn.com/recipes/798fa31743163a73/1280x1280sq70/photo.webp",
  "diet": ["vegetarian", "vegan", "gluten free"],
  "creditsText": "Abuela Emilia"
}
```

**Response (`201 Created`)**
```json
{
  "message": "Receta creada con éxito",
  "recipe": {
    "id": "a3f1c2d4-8b9e-4f1a-9c2d-1234567890ab",
    "title": "Anchi, a base de sémola de maíz amarilla",
    "summary": "Es una receta tradicional en Salta, riquísima y muy sana.",
    "healthScore": 95,
    "analyzedInstructions": [
      "Hervir agua con canela y cáscara de limón.",
      "Agregar la sémola en forma de lluvia revolviendo constantemente."
    ],
    "image": "https://img-global.cpcdn.com/recipes/798fa31743163a73/1280x1280sq70/photo.webp",
    "creditsText": "Abuela Emilia",
    "createInDb": true
  }
}
```

**Response (`400 Bad Request`)**
Returned when required fields (`title`, `summary`) are missing or `healthScore` is outside `0..100`.
```json
{
  "error": "Los campos title y summary son obligatorios"
}
```

**Response (`500 Internal Server Error`)**
Returned on unexpected database errors.

---

## 5. List Diet Types

### `GET /diets` (and alias `GET /types`)

Returns all diet types stored in PostgreSQL. On server startup, `dietLoader()` seeds the `Diet` table using `findOrCreate` from Spoonacular's diet taxonomy.

**Response (`200 OK`)**
```json
[
  { "id": 1, "title": "gluten free" },
  { "id": 2, "title": "dairy free" },
  { "id": 3, "title": "lacto ovo vegetarian" },
  { "id": 4, "title": "vegan" },
  { "id": 5, "title": "paleolithic" },
  { "id": 6, "title": "primal" },
  { "id": 7, "title": "whole 30" },
  { "id": 8, "title": "pescatarian" },
  { "id": 9, "title": "ketogenic" },
  { "id": 10, "title": "fodmap friendly" }
]
```

**Response (`500 Internal Server Error`)**
Returned if querying the `Diet` table fails.
