# Bloodline

Blood inventory and request management app with a Node.js API and React frontend.

## Run locally

Start the API from this folder:

```bash
npm start
```

The API listens on `http://localhost:3001`. Set `PORT` to change the port and `DATA_DIR` to change the JSON storage directory.

Start the frontend from `frontend/`:

```bash
npm ci
npm run dev
```

The frontend defaults to the API at `http://localhost:3001`. Set `VITE_API_URL` to use another API origin.

## Demo accounts

Local development defaults:

- Admin: `admin` / `admin123`
- User: `user` / `user123`

Login using **POST** `http://localhost:3001/api/auth/login` with JSON:

```json
{"username":"admin","password":"admin123"}
```

The response contains the user and an expiring signed Bearer token. The frontend stores this token and sends it on protected requests. For local API demos only, `x-user: admin` and `x-user: user` remain supported when `NODE_ENV` is not `production`.

Production startup requires `AUTH_SECRET` (at least 32 bytes), `ADMIN_PASSWORD`, and `USER_PASSWORD` (each at least 12 characters and different). Never use the local demo passwords in production.

## API endpoints

| Method | URL | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/login` | Public | Validate credentials and issue a Bearer token |
| GET | `/api/inventory` | Signed in | View blood stock and availability |
| GET | `/api/blood-groups` | Admin | View blood-group compatibility |
| POST | `/api/inventory` | Admin | Add a stock record |
| PUT | `/api/inventory/:id` | Admin | Update a stock record |
| DELETE | `/api/inventory/:id` | Admin | Delete a stock record |
| GET | `/api/requests` | Signed in | Admin sees all; user sees their own |
| POST | `/api/requests` | Signed in | Submit a blood request |
| PUT | `/api/requests/:id` | Admin | Update request status |
| DELETE | `/api/requests/:id` | Admin | Delete a request |

For protected API requests, send `Authorization: Bearer <token>`. Request bodies use JSON.

### Example: create inventory

```http
POST http://localhost:3001/api/inventory
Authorization: Bearer REPLACE_WITH_TOKEN
Content-Type: application/json

{"group":"AB-","units":8,"threshold":3}
```

### Example: submit a blood request

```http
POST http://localhost:3001/api/requests
Authorization: Bearer REPLACE_WITH_TOKEN
Content-Type: application/json

{"patient":"Riley Park","hospital":"City Hospital","group":"O-","units":2}
```

Allowed request statuses are `Pending`, `Approved`, and `Declined`. Errors are JSON, for example `{"error":"..."}`.

Import `postman_collection.json` and run its five requests in order to exercise the signed-token login and inventory CRUD flow.

## Render deployment

The root `render.yaml` defines the API web service and React static site. Configure unique `ADMIN_PASSWORD` and `USER_PASSWORD` values (at least 12 characters each) when creating the Blueprint; Render generates `AUTH_SECRET`. The current JSON store uses Render's ephemeral filesystem, so inventory and requests can reset on service restarts or redeploys.

## Tests

Run the isolated API integration suite:

```bash
npm test
```

It starts a temporary server with temporary storage and tests authentication, role checks, validation, inventory CRUD, request CRUD/status changes, CORS preflight, and missing routes without changing the development inventory.
