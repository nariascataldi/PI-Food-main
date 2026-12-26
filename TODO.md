# TODO.md

Roadmap por fases para **PI-Food** basado en [README.md](./README.md) (sin modificar `README.md`).
> Nota: A medida que se aprueban y completan las fases, los ítems detallados se compactan en el historial de fases completadas.

---

## Próximas Mejoras Opcionales (Backlog Futuro)
_Sin ítems pendientes._

---

## Fases Completadas (Compactado)
- **Fase 0 — Baseline inicial**: Creados `AGENT.md`, `DESIGN.md`, `TODO.md`; reparados tests iniciales de modelos/rutas (`api/` 11 passing) y añadidos tests de `rootReducer` (`client/` 6 passing) — commit `c5ba84d`.
- **Fase 1 — Documentación, Arquitectura HTML y HyperFrames Portfolio**: Creados [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md), [docs/API.md](./docs/API.md), [docs/architecture.html](./docs/architecture.html), `api/.env.example`, `client/.env.example`, y composición animada + video MP4 en [portfolio-architecture/](./portfolio-architecture/) (`hyperframes lint`, `inspect`, `render`).
- **Fase 2 — Backend en Capas y Alineación al `README.md` (`api/`)**: Separado `api/src/` en `routes/` → `controllers/` → `services/` (`spoonacular.service.js` con caché TTL, flags booleanas `vegetarian`/`vegan`/`glutenFree` y `dishTypes`; `recipes.service.js`; `diets.service.js` con `FALLBACK_DIETS`); soporte de `GET /recipes?name=` y `GET /diets` (manteniendo `?title=` y `/types`); validación `400`/`201` en `POST /recipes` y `404` en `GET /recipes/:id`; `25 passing` en `npm run test:ci`.
- **Fase 3 — Frontend Limpio, Redux Inmutable y `README.md` (`client/`)**: Corregida inmutabilidad en `rootReducer` (`[...arr].sort(...)`), `ORDER_BY_HSCORE` sobre `state.recipes`, estado `loading`/`error` en Redux, dietas dinámicas en `Home.jsx`, `Datail.jsx` renombrado a `Detail.jsx` con `dishTypes`, limpieza de `RecipeCreate.jsx`, y `9 passing` + `npm run build` exitoso.
- **Fase 4 — Verificación Final, Compactación y Git Push**: Verificado `git diff README.md` vacío, tests y build aprobados, `TODO.md` compactado y cambios subidos a `origin/main` — commit `04ca810`.
- **Fase 5 — Tests de Componentes UI, CI con GitHub Actions y Caché Distribuida (Redis + Fallback)**: Añadidos tests para `SearchBar`, `Paginate` y `RecipeCreate` (`5 suites, 18 tests passing` + build exitoso); creado [.github/workflows/ci.yml](./.github/workflows/ci.yml) para `api` y `client`; implementado [cache.service.js](./api/src/services/cache.service.js) con Redis (`ioredis`) y fallback transparente a memoria TTL integrado en `spoonacular.service.js` (`api/` `32 passing`); documentado `REDIS_URL` en `api/.env.example` y `docs/ARCHITECTURE.md`.
