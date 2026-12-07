# Reading List

Web Programming, Fall 2026, Assignment 11

Readers can create an account, log in and manage their own books. Authors are shared. Any signed-in reader can add one, and administrators can edit or delete them.

## Run locally

Use Node.js 26 LTS, npm and Docker Compose. Run MongoDB from the repository root.

```sh
docker compose up -d
```

In a server terminal, install the dependencies and copy the environment file.

```sh
cd server
npm ci
cp .env.example .env
node --input-type=module -e 'import { randomBytes } from "node:crypto"; console.log(randomBytes(32).toString("hex"))'
```

Put the generated value in `JWT_SECRET` in `server/.env`. Set `SEED_PASSWORD` if you want the demo data, then start the API on port 3000.

```sh
npm run seed
npm start
```

Seeding resets the three collections. It creates five authors, eight books and the accounts `reader1@example.test`, `reader2@example.test` and `admin@example.test`, all using the password you set. You can skip seeding and register an account from the browser. To create or update an administrator by email, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server environment, then run `npm run seed-admin` from the server folder. For server development, use `npm run dev`.

In another terminal, from the repository root, start the client.

```sh
cd client
npm ci
cp .env.example .env
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The client also has `npm run lint` and `npm run build`.

| Variable | File | Example or default |
| --- | --- | --- |
| `PORT` | `server/.env` | `3000` |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173` |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/readinglist` |
| `JWT_SECRET` | `server/.env` | A generated secret with at least 32 characters |
| `JWT_EXPIRES_IN` | `server/.env` | `3600` seconds. Durations such as `1h` also work. |
| `SEED_PASSWORD` | `server/.env` | A password for the demo accounts |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `server/.env` | Credentials for `seed-admin` |
| `VITE_API_URL` | `client/.env` | `http://localhost:3000` |

Use the same hostname and port in the browser and in `CLIENT_ORIGIN`. Restart the relevant process after editing its environment file. MongoDB is available on `127.0.0.1:27017`. Starting the API creates the owner-aware book index and removes the old title/author index if present. Older books without an owner stay in MongoDB and are outside readers' lists.

## File organization

| Path | Purpose |
| --- | --- |
| `compose.yaml` | MongoDB 8 and a named data volume |
| `server/server.js` | Middleware order, public and protected routes, and startup |
| `server/authentication.js`, `server/credentials.js`, `server/tokens.js` | Registration, login, bcrypt and JWT helpers |
| `server/models/`, `server/bookQuery.js` | MongoDB schemas, indexes and book query options |
| `server/middleware/`, `server/errors.js` | Logs, ID validation, authentication, role checks and JSON errors |
| `server/books.js`, `server/authors.js`, `server/stats.js` | Resource access and reader statistics |
| `server/seed.js`, `server/seed-admin.js` | Demo data and administrator setup |
| `client/src/AuthContext.jsx`, `client/src/session.js` | Session restoration and logout |
| `client/src/ProtectedRoute.jsx`, `client/src/pages/` | Login, routing and the reading list |
| `client/src/api/` | Fetch calls with the shared Bearer header and error handling |

## Middleware order

1. The logger attaches a listener before anything can respond. It records the method, URL path, status and duration when the response finishes.
2. CORS handles the browser's preflight before it reaches authentication.
3. `express.json()` parses JSON before the handlers and sends malformed requests to the error middleware.
4. The public register and login routes run before the protected prefixes so readers can obtain a token.
5. `requireAuth` covers `/api/me`, `/api/books`, `/api/authors` and `/api/stats` and loads the current user.
6. On admin-only author routes, `requireRole` checks the current database role. Routes with `:id` use `validateId` before querying MongoDB.
7. The resource handlers send their response. The API 404 fallback and four-parameter JSON error handler come last.

## API notes

Register with `POST /api/auth/register` and log in with `POST /api/auth/login`. Send `Authorization: Bearer <token>` for `GET /api/me`, the book and author routes and `GET /api/stats`. An expired or invalid token returns 401 with `WWW-Authenticate: Bearer`.

Books and stats are scoped to the signed-in user. A book owned by someone else returns the same 404 as a missing book. The client can still use search, filtering, paging, tags and ratings from Assignment 10. Administrators can PATCH and DELETE authors, and deleting an author with a book reference returns 409.

## Self-study notes

- bcrypt uses at most the first 72 UTF-8 bytes of a password. The registration and seed code checks `Buffer.byteLength` before hashing so two longer inputs with the same first 72 bytes cannot be accepted as equivalent. The bcrypt cost is 12. [bcrypt documentation](https://github.com/kelektiv/node.bcrypt.js#security-issues-and-concerns)
- The API prepares a dummy bcrypt hash at startup and compares against it for an unknown email. That gives both failed-login paths an expensive comparison at the same cost. [bcrypt comparison API](https://github.com/kelektiv/node.bcrypt.js#usage)
- `randomBytes(32)` supplies 32 random bytes. Encoding them as hex gives a 64-character secret for the local environment. [Node.js crypto documentation](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)
- `jwt.verify` checks the signature using the allowed algorithm and validates the expiry. The auth middleware handles `TokenExpiredError`, `JsonWebTokenError` and `NotBeforeError` as invalid credentials. Database errors go to the normal error middleware. [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback)
- The Bearer challenge identifies which credentials the API accepts. HTTP requires a `WWW-Authenticate` challenge on a 401. The expired-token test used a separate local server configured for one second. [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#name-www-authenticate)
- A refresh token can be exchanged for a fresh access token when the old access token expires. Its longer lifetime means it needs careful storage and a way to revoke it. This app uses one expiring access token. [OAuth refresh tokens](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

## Challenges

- Changing the book schema alone left the old global unique index in a database from Assignment 10. The startup code creates the scoped index and removes the specific old index.
- Restoring the React user after a reload required the API helper to see the cached token before calling `/api/me`.
- With the Authorization header, even a protected GET can need a preflight. The browser test checked the CORS headers and repeated the request with the middleware order reversed.
