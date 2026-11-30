# Reading List

Web Programming, Fall 2026, Assignment 10

Reading List is a React app with an Express 5 API. MongoDB stores the books and authors. You can add authors, add and edit books, mark them as read, rate them, and filter or page through the list.

## Run locally

Use Node.js 26 LTS, npm, and Docker Compose. From the repository root, start MongoDB.

```sh
docker compose up -d
```

Run the server and client in separate terminals.

```sh
# API terminal, from the repository root
cd server
npm ci
cp .env.example .env
npm run seed
npm start
```

```sh
# React terminal, from the repository root
cd client
npm ci
cp .env.example .env
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API runs on port 3000 and MongoDB listens on `127.0.0.1:27017`. In `server/`, `npm run dev` restarts the API when source files change. In `client/`, run `npm run lint` and `npm run build` to check the React project.

The seed command clears the two collections and adds five authors and eight books. Run it when you want to reset your local list. `docker compose down` stops the database container and keeps the data. Adding `-v` removes the named volume and its data.

| Variable | File | Default or example |
| --- | --- | --- |
| `PORT` | `server/.env` | `3000` |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173` |
| `MONGODB_URI` | `server/.env` | `mongodb://127.0.0.1:27017/readinglist` |
| `VITE_API_URL` | `client/.env` | `http://localhost:3000` without `/api` |

The URL used to open Vite must match `CLIENT_ORIGIN`, including the host and port. Restart the corresponding process after changing an environment variable.

## File organization

| Path | Role |
| --- | --- |
| `compose.yaml` | MongoDB 8 service, loopback port and named data volume |
| `server/server.js`, `server/database.js` | Express middleware and MongoDB startup |
| `server/models/` | Mongoose schemas, indexes and the shared JSON transform |
| `server/books.js`, `server/authors.js` | Book and author routes |
| `server/authorWrites.js` | Coordinates reference checks and writes within the local server process |
| `server/bookQuery.js`, `server/stats.js`, `server/errors.js` | List queries, statistics and JSON errors |
| `server/seed.js` | Sample authors and books |
| `client/src/api/` | Book and author requests through one Fetch helper |
| `client/src/App.jsx`, `client/src/components/` | React state, forms, book list, filters and statistics |

## API

| Method | Path | Success |
| --- | --- | --- |
| GET | `/api/books` | 200, matching books and the `X-Total-Count` header |
| GET | `/api/books/:id` | 200, book with its author |
| POST | `/api/books` | 201, book and a `Location` header |
| PUT / PATCH | `/api/books/:id` | 200, saved book |
| DELETE | `/api/books/:id` | 204 |
| GET | `/api/authors`, `/api/authors/:id` | 200, sorted authors or one author |
| POST | `/api/authors` | 201, author and a `Location` header |
| PATCH | `/api/authors/:id` | 200, saved author |
| DELETE | `/api/authors/:id` | 204 if the author has no books |
| GET | `/api/stats` | 200, counts and average rating |

Use `title`, `author` (an author ID) and `year` to create or replace a book. Optional fields default to `genre: "other"`, `read: false`, `rating: null` and `tags: []`. PATCH keeps fields omitted from the body. To mark a rated book unread, send `{"read":false,"rating":null}` in one PATCH.

The list accepts `genre`, `read`, `author`, `tag`, `q`, `sort`, `order`, `limit` and `page` together. Search matches literal text in the title. By default, the API returns ten books per page in ascending `createdAt` order. `title`, `year` and `rating` are the other sort fields. When sorting by rating, unrated books come first in ascending order and last in descending order because MongoDB sorts BSON null below numbers. [MongoDB comparison order](https://www.mongodb.com/docs/manual/reference/bson-type-comparison-order/)

## Self-study notes

- The compound index on `title` and `author` uses English collation at strength 2. This ignores letter case and still distinguishes accents. The duplicate curl test uses the same author and an uppercase version of an existing title. [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/)
- `isObjectIdOrHexString` accepts ObjectId values and 24-character hex strings. `isValidObjectId` also accepts several values Mongoose can cast, so the stricter helper is used for path IDs and the author filter. [Mongoose ObjectId helpers](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString())
- For statistics, the server reads the three fields it uses and totals them in JavaScript. This keeps the calculation easy to follow for a small reading list. An aggregation with `$group` could do the count and average inside MongoDB for a larger collection. [MongoDB aggregation group](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)
- A temporary Mongoose debug callback logged one `books.find` and one `authors.find` for a ten-book populated query. A separate `countDocuments` in the actual list route supplies the paging header. [Mongoose debug option](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set()) [Mongoose populate](https://mongoosejs.com/docs/populate.html)
- `lean()` returns plain JavaScript objects. In the scratch check, the lean result still had `_id`, while the document's `toJSON()` exposed `id`. The REST routes use Mongoose documents so the schema transform runs. [Mongoose lean queries](https://mongoosejs.com/docs/tutorials/lean.html)
- `docker compose logs mongo` showed why the image initially exited on this machine. The Docker Desktop VM was using kernel `7.0.12-linuxkit`. The Compose service keeps the `mongo:8` image and disables TCMalloc's per-CPU caches for local development. A check against MongoDB 8.3.17 reported `usingPerCPUCaches: false`. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/) [MongoDB kernel compatibility](https://www.mongodb.com/docs/manual/release-notes/8.0/)

## Challenges

- Changing `read` can invalidate the existing rating. The server validates the full document, and the React toggle clears the rating and marks the book unread in one request.
- A full page of ten books can still be the last page. The UI uses the header count instead of the displayed row count to disable Next, and moves back when the current page disappears after a delete.
- MongoDB stores an author ID on the book. The API populates that ID for reading and checks for existing books before allowing an author to be deleted.
