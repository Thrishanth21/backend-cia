# Bloodline Inventory API

Backend-only Node.js API using the built-in HTTP server and JSON file storage. No frontend or external packages are required.

## Start

```bash
npm start
```

The API listens on `http://localhost:3001`. Set `PORT` to change the port and `DATA_DIR` to change the JSON storage directory. Data is stored in `server/data/inventory.json`.

## Demo accounts

- Admin: `admin` / `admin123`
- User: `user` / `user123`

Login using **POST** `http://localhost:3001/api/auth/login` with Body → raw → JSON:

```json
{"username":"admin","password":"admin123"}
```

For this local demo, send `x-user: admin` or `x-user: user` on protected requests. This header-based demo identity is not suitable for public deployment; replace it with signed sessions or tokens before deployment.

## Top 5 Postman demo

Import [postman_collection.json](postman_collection.json) into Postman, start the API, and send the five requests in order. The collection captures the ID returned by the POST request and reuses it for PUT and DELETE. The AB- sample is omitted from the initial inventory so the POST can create it. Restart the server after pulling changes so the updated seed data loads.

## Postman endpoint list

| Method | URL | Access | Purpose |
|---|---|---|---|
| GET | `http://localhost:3001/api/health` | Public | API health check |
| POST | `http://localhost:3001/api/auth/login` | Public | Validate demo credentials |
| GET | `http://localhost:3001/api/inventory` | Signed in | View blood stock and availability |
| GET | `http://localhost:3001/api/blood-groups` | Admin | View blood groups and compatibility details |
| POST | `http://localhost:3001/api/inventory` | Admin | Add stock record |
| PUT | `http://localhost:3001/api/inventory/:id` | Admin | Update stock record |
| DELETE | `http://localhost:3001/api/inventory/:id` | Admin | Delete stock record |
| GET | `http://localhost:3001/api/requests` | Signed in | Admin sees all; user sees their own |
| POST | `http://localhost:3001/api/requests` | Signed in | Submit blood request |
| PUT | `http://localhost:3001/api/requests/:id` | Admin | Update request status |
| DELETE | `http://localhost:3001/api/requests/:id` | Admin | Delete request |

Set **Body → raw → JSON** for requests with a body. Copy the `id` from a create response and replace `:id` in update/delete URLs.

### View blood group compatibility

```http
GET http://localhost:3001/api/blood-groups
x-user: admin
```

### Create inventory

```http
POST http://localhost:3001/api/inventory
x-user: admin
Content-Type: application/json

{"group":"AB-","units":8,"threshold":3}
```

### Update inventory

```http
PUT http://localhost:3001/api/inventory/REPLACE_WITH_ID
x-user: admin
Content-Type: application/json

{"group":"AB-","units":12,"threshold":4}
```

### Delete inventory

```http
DELETE http://localhost:3001/api/inventory/REPLACE_WITH_ID
x-user: admin
```

### Submit a blood request

```http
POST http://localhost:3001/api/requests
x-user: user
Content-Type: application/json

{"patient":"Riley Park","hospital":"City Hospital","group":"O-","units":2}
```

### Approve or decline a request

```http
PUT http://localhost:3001/api/requests/REPLACE_WITH_REQUEST_ID
x-user: admin
Content-Type: application/json

{"status":"Approved"}
```

Allowed statuses are `Pending`, `Approved`, and `Declined`.

### Check error handling in Postman

- Send an inventory write as `x-user: user` → **403**, admin role required.
- Omit `x-user` from a protected route → **401**, authentication required.
- Use an invalid group or negative stock count → **400**, validation error.
- Create a blood group that already exists → **409**, duplicate group.
- Use a missing inventory or request ID → **404**, record not found.

Errors return JSON such as `{"error":"..."}`.

## Middleware and project layout

- `server/middleware/http.js` — request logging, JSON body parsing, and body errors.
- `server/middleware/auth.js` — authentication and role authorization.
- `server/middleware/validation.js` — request body validation.
- `server/routes/index.js` — methods/paths mapped to middleware and controllers.
- `server/controllers/` — authentication, inventory, blood group, and request handlers.
- `server/data/` — demo accounts, blood group definitions, and JSON persistence.

There is no separate test folder. Use the Postman requests above to exercise successful CRUD operations and expected errors.

