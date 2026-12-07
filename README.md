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

Seeding resets the three collections. It creates five authors, eight books and the accounts `reader1@example.test`, `reader2@example.test` and `admin@example.test`, all using the password you set. You can skip seeding and register an account from the browser. To create or update an administrator by email, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server environment, then run `npm run seed-admin` from the server folder. For server development, use `npm run dev`. Run `npm test` from the server folder to check preflight routing and request logging.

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
| `server/middleware/`, `server/errors.js` | CORS, logs, ID validation, authentication, role checks and JSON errors |
| `server/books.js`, `server/authors.js`, `server/stats.js` | Resource access and reader statistics |
| `server/seed.js`, `server/seed-admin.js` | Demo data and administrator setup |
| `client/src/AuthContext.jsx`, `client/src/session.js` | Session restoration and logout |
| `client/src/ProtectedRoute.jsx`, `client/src/pages/` | Login, routing and the reading list |
| `client/src/api/` | Fetch calls with the shared Bearer header and error handling |

## Middleware order

1. The logger attaches a listener before anything can respond. It records the method, URL with filters, status and duration when the response finishes. Query values with credential names are redacted.
2. CORS handles preflights for known endpoints before authentication. An OPTIONS request to an unknown API path gets a JSON 404.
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

## Reasoning questions

1. **Order.** With CORS moved below authentication in a scratch server, Chrome’s first failed request was `OPTIONS /api/me`. The matching curl preflight returned 401 without `Access-Control-Allow-Origin`, and Chrome reported that the preflight was blocked. With CORS first, the OPTIONS request returned 204 and the browser could send the actual GET.
2. **Hashing.** SHA-256 is designed to run quickly, which makes many password guesses cheap if hashes are stolen. Bcrypt salts each hash and makes a guess deliberately expensive. On this computer one run took 70.7 ms at cost 10 and 935.8 ms at cost 14, which was about 13 times longer. Increasing the cost slows repeated guesses and also increases the time and CPU used by each real login.
3. **Tampering.** Changing only a valid token’s role from `user` to `admin` made `/api/me` return 401. The signature covers the payload, so verification rejected the edited bytes. In the same test, `jwt.decode` read `admin` from the payload because it just decodes the token, so its result cannot authorize a request.
4. **Status codes.** `GET /api/me` without a token returns 401 because the caller needs to sign in. A 403 would imply the caller was already identified, and a 404 would hide a route that the caller can use after signing in. A regular reader deleting an existing author gets 403 because their session is valid and the action needs an admin role, so neither a login challenge nor a missing-author reply fits. A request for another reader’s book returns 404 to keep its existence private, since the caller already has a valid token and 403 would reveal the book.
5. **Login messages.** A wrong password and an unknown email returned the same 401 status, body, challenge and content headers. Five requests for each gave median times of 222.7 ms and 223.6 ms. The dummy hash makes the expensive work similar, while differences such as database lookup time, caching or stored bcrypt costs can still affect timing over many measurements.
6. **Logout.** The old token still returned 200 when sent with curl after logging out in Chrome. Logout clears the copy in the browser, and a valid signed token remains usable until its expiry. Immediate invalidation would need server-side state such as a revocation list or an account token version checked on requests.
7. **Token storage.** The client keeps the token and user in localStorage so a refresh can restore the session. JavaScript that runs through a cross-site scripting flaw could read that token. An HttpOnly cookie would stop page scripts from reading it, but the browser would attach the cookie automatically, so the server would need to address cross-site request forgery. [HttpOnly and SameSite cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)

## Testing evidence

The tests used Node.js 26, MongoDB in Docker and Chrome. The seed and administrator commands were each exercised twice. The API checks covered 51 requests. The curl excerpts retain the actual status, headers and bodies with credentials and tokens redacted.

### curl responses

#### Register a user without returning a password hash

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": " NewReader@Example.test ", "password": "<redacted>"}' http://localhost:3000/api/auth/register
HTTP/1.1 201 Created
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 158
ETag: W/"9e-aWTfcvgq3gVcAvMkrhvaiPvkO9Q"
Date: Mon, 07 Dec 2026 19:00:38 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"newreader@example.test","role":"user","createdAt":"2026-12-07T19:00:38.590Z","updatedAt":"2026-12-07T19:00:38.590Z","id":"6b170256cb3b1ed384bac7b9"}
```

#### Ignore the role field supplied during registration

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "role-claim@example.test", "password": "<redacted>", "role": "admin"}' http://localhost:3000/api/auth/register
HTTP/1.1 201 Created
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 159
ETag: W/"9f-eshnb4V5Wtm5jxcIErtEyKMKwrg"
Date: Mon, 07 Dec 2026 19:00:38 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"role-claim@example.test","role":"user","createdAt":"2026-12-07T19:00:38.818Z","updatedAt":"2026-12-07T19:00:38.818Z","id":"6b170256cb3b1ed384bac7ba"}
```

#### Duplicate email, including a different letter case

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "NEWREADER@example.test", "password": "<redacted>"}' http://localhost:3000/api/auth/register
HTTP/1.1 409 Conflict
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 53
ETag: W/"35-NOQPYJ3cv7c3StACFp1g1xDrMhw"
Date: Mon, 07 Dec 2026 19:00:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"An account with this email already exists"}
```

#### Reject an invalid email

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "invalid-email", "password": "<redacted>"}' http://localhost:3000/api/auth/register
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 71
ETag: W/"47-Q5bD2ksyX8KHwc/CNHz5Bq+7H9g"
Date: Mon, 07 Dec 2026 19:00:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Enter a valid email address"]}
```

#### Reject a short password

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "short@example.test", "password": "<redacted>"}' http://localhost:3000/api/auth/register
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 73
ETag: W/"49-Z+o0tvjn6dUQI792BEBonpad6GE"
Date: Mon, 07 Dec 2026 19:00:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must have at least 8 characters and at most 72 bytes"}
```

#### Log in and return an expiring token

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "READER1@EXAMPLE.TEST", "password": "<redacted>"}' http://localhost:3000/api/auth/login
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 367
ETag: W/"16f-9BRhAxoMaXnf6w1WgX8fdDazWMw"
Date: Mon, 07 Dec 2026 19:00:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"<redacted>","user":{"email":"reader1@example.test","role":"user","createdAt":"2026-12-07T18:57:42.392Z","updatedAt":"2026-12-07T18:57:42.392Z","id":"6b1701a62b43ec1784579bb9"}}
```

#### Login with a wrong password

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "reader1@example.test", "password": "<redacted>"}' http://localhost:3000/api/auth/login
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 19:00:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

#### Login with an unknown email

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data-binary '{"email": "no-such-account@example.test", "password": "<redacted>"}' http://localhost:3000/api/auth/login
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 19:00:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

#### Get the signed-in user with a Bearer token

```text
$ curl --include --silent --show-error --max-time 8 --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/me
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 156
ETag: W/"9c-6roNsS0xMGN/yI2TMN7dK7/nkY4"
Date: Mon, 07 Dec 2026 19:00:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"reader1@example.test","role":"user","createdAt":"2026-12-07T18:57:42.392Z","updatedAt":"2026-12-07T18:57:42.392Z","id":"6b1701a62b43ec1784579bb9"}
```

#### Get the current user without a token

```text
$ curl --include --silent --show-error --max-time 8 http://localhost:3000/api/me
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 19:00:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

#### Reject a token with its role changed without signing it again

```text
$ curl --include --silent --show-error --max-time 8 --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/me
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 19:00:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

#### Reject a token issued with a one-second expiry

```text
$ curl --include --silent --show-error --max-time 8 --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/me
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

#### Reader one statistics

```text
$ curl --include --silent --show-error --max-time 8 --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-93h48S4KRiUK4tIrnAybLqF9SJQ"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":3,"unread":2,"averageRating":4.7,"byGenre":{"science":1,"non-fiction":1,"history":1,"fantasy":1,"fiction":1}}
```

#### Reader two statistics

```text
$ curl --include --silent --show-error --max-time 8 --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 88
ETag: W/"58-l92DIlOWeipoau53ySbNP5/EZIY"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":3,"read":1,"unread":2,"averageRating":null,"byGenre":{"fantasy":2,"fiction":1}}
```

#### Hide another reader’s book

```text
$ curl --include --silent --show-error --max-time 8 --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/books/6b1701a62b43ec1784579bc1
HTTP/1.1 404 Not Found
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

#### Ignore a different owner supplied in the book body

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Authorization: Bearer <redacted>' --header 'Content-Type: application/json' --data-binary '{"author": "6b1701a62b43ec1784579bbc", "title": "Ownership Check", "year": 2020, "owner": "6b1701a62b43ec1784579bba"}' http://localhost:3000/api/books
HTTP/1.1 201 Created
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b17025ccb3b1ed384bac7bf
Content-Type: application/json; charset=utf-8
Content-Length: 307
ETag: W/"133-QgL/ctl1sbwvsGlD3pao3rSwMxQ"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"owner":"6b1701a62b43ec1784579bb9","genre":"other","read":false,"rating":null,"tags":[],"title":"Ownership Check","author":{"name":"Ursula K. Le Guin","id":"6b1701a62b43ec1784579bbc"},"year":2020,"createdAt":"2026-12-07T19:00:44.441Z","updatedAt":"2026-12-07T19:00:44.441Z","id":"6b17025ccb3b1ed384bac7bf"}
```

#### A regular reader cannot delete an author

```text
$ curl --include --silent --show-error --max-time 8 --request DELETE --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/authors/6b17025ccb3b1ed384bac7c3
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 54
ETag: W/"36-+9EGsCzc/vO18kiLwdWQi+PU+xY"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"You do not have permission for this action"}
```

#### An administrator cannot delete a referenced author

```text
$ curl --include --silent --show-error --max-time 8 --request DELETE --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/authors/6b1701a62b43ec1784579bbc
HTTP/1.1 409 Conflict
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 59
ETag: W/"3b-z2ar3GwTDG9+WCcQdSqyCwI8q8k"
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books in the reading list"}
```

#### An administrator can delete an unreferenced author

```text
$ curl --include --silent --show-error --max-time 8 --request DELETE --header 'Authorization: Bearer <redacted>' http://localhost:3000/api/authors/6b17025ccb3b1ed384bac7c3
HTTP/1.1 204 No Content
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 07 Dec 2026 19:00:44 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### mongosh inside the container

The database stores a bcrypt `passwordHash` with its algorithm and cost prefix. The rest of that hash is redacted below. The user document contains email, role and timestamps. The book document holds the author and owner as separate ObjectIds.

```text
$ docker compose -p reading-list-a11-test exec -T mongo mongosh --quiet readinglist_a11_test --eval 'db.users.findOne()'
{
  _id: ObjectId('6b1701a62b43ec1784579bb9'),
  email: 'reader1@example.test',
  passwordHash: '$2b$12$<redacted>',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-07T18:57:42.392Z'),
  updatedAt: ISODate('2026-12-07T18:57:42.392Z')
}

$ docker compose -p reading-list-a11-test exec -T mongo mongosh --quiet readinglist_a11_test --eval 'db.books.findOne()'
{
  _id: ObjectId('6b1701a62b43ec1784579bc1'),
  title: 'The Left Hand of Darkness',
  author: ObjectId('6b1701a62b43ec1784579bbc'),
  owner: ObjectId('6b1701a62b43ec1784579bb9'),
  year: 1969,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'space' ],
  __v: 0,
  createdAt: ISODate('2026-12-07T18:57:42.397Z'),
  updatedAt: ISODate('2026-12-07T18:57:42.397Z')
}

```

### Chrome Network and logout experiment

The successful preflight below occurred when a reload restored a session and sent an authenticated request to `GET /api/me`. The second run used a scratch copy of the server with CORS moved below authentication.

```text
Chrome Network, normal middleware order
OPTIONS http://localhost:3000/api/me -> 204
Access-Control-Request-Headers: authorization
access-control-allow-origin: http://localhost:5173
access-control-allow-methods: GET,HEAD,PUT,PATCH,POST,DELETE
access-control-allow-headers: authorization

Chrome Network, scratch server with CORS after requireAuth
First browser request was OPTIONS http://localhost:3001/api/me
The same preflight with curl -> HTTP/1.1 401 Unauthorized
Access to fetch at 'http://localhost:3001/api/me' from origin 'http://localhost:5174' has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource.

Old Bearer token sent with curl after browser logout -> HTTP/1.1 200 OK
```

### Timing measurements

```text
bcrypt cost 10: 70.7 ms
bcrypt cost 14: 935.8 ms
wrong: [226.3, 222.5, 223.9, 222.7, 222.6] ms; median 222.7 ms
unknown: [225.4, 223.6, 224.0, 223.1, 223.0] ms; median 223.6 ms
```

### Database outage during authentication

```text
With MongoDB stopped, valid Bearer token -> HTTP/1.1 500 Internal Server Error
{"error": "Something went wrong"}
```
