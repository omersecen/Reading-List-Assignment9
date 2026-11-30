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
- A full page of ten books can still be the last page. The UI uses the header count to disable Next even on a full final page. It moves back when the current page disappears after a delete.
- MongoDB stores an author ID on the book. The API populates that ID for reading and checks for existing books before allowing an author to be deleted.

## Reasoning questions

1. **Persistence.** The API still showed eight books after its process restarted. Stopping and recreating the container with `docker compose down` and `docker compose up -d` also left eight books. After `docker compose down -v` and another startup, the count was zero before seeding because `-v` removed the `readinglist-data` volume mounted at `/data/db`. [Docker volumes](https://docs.docker.com/engine/storage/volumes/)
2. **Unique indexes.** Creating the same book twice in a scratch database raised `MongoServerError` with code `11000` on the second insert. The `unique` option creates a database index, so the database can reject duplicates even if requests arrive together. The shared error handler turns that error code into HTTP 409. [Mongoose validation and unique indexes](https://mongoosejs.com/docs/validation.html#the-unique-option-is-not-a-validator)
3. **Update validators.** Calling `findByIdAndUpdate` without options saved the year 3000. After restoring 1969, adding `runValidators: true` made the same update fail with a `ValidationError` for the maximum year and the stored value stayed 1969. The book routes load the document and save it so the rating validator can read the book's final `read` and `rating` values together. [Mongoose update validation](https://mongoosejs.com/docs/validation.html#update-validators)
4. **Invalid and missing IDs.** With `bad-id`, a direct Mongoose lookup gave a `CastError` because it could not convert the string to an ObjectId. A 24-digit hexadecimal ID with no matching document gave `null`. The API checks the format first and answers 400 for the first case and 404 for the second.
5. **Embedding and referencing.** The tags are small strings usually read with their book, so they sit in the book document. Multiple books can use one author record, which lets a change to the name show up wherever that author is used. If tags gained descriptions and users could rename a tag across the library, a tag collection would make sense.
6. **Integrity and populate.** With the delete check temporarily removed in a scratch server, deleting an author returned 204 and a book referencing that author returned `"author": null`. The book still held its original reference in MongoDB. Debug showed one book query and one author query for a list of ten books, along with a separate count query in the normal paginated route. [Mongoose populate](https://mongoosejs.com/docs/populate.html)
7. **Secrets and configuration.** The committed example and the fallback in `server/database.js` contain only the localhost URI. The actual value goes in the ignored `server/.env` file or the process environment. A classmate can copy the example, and a hosted deployment can set `MONGODB_URI` through its environment settings.

## Testing evidence

The API and React client ran on Node.js 26 LTS with MongoDB 8.3.17 in Docker. Seed ran twice and produced five authors and eight books both times. Chrome checks covered adding and deleting an author, the 409 for an author with books, validation details, editing tags, rating, filtering and moving back from the last page after deletion.

### Persistence run

```text
After restarting the API: {"total":8,"read":4,"unread":4,"averageRating":4.7,"byGenre":{"fiction":2,"fantasy":3,"science":1,"history":1,"non-fiction":1}}
After Compose down and up: {"total":8,"read":4,"unread":4,"averageRating":4.7,"byGenre":{"fiction":2,"fantasy":3,"science":1,"history":1,"non-fiction":1}}
After Compose down -v and up, before seeding: {"total":0,"read":0,"unread":0,"averageRating":null,"byGenre":{}}
```

### curl responses

The following requests ran against a seeded database on port 3000.

#### Stats before creating a book

```text
$ curl --include --silent --show-error --max-time 8 http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-69rLFEOruWcdqPmvWMQ2Atv/6rE"
Date: Mon, 30 Nov 2026 12:16:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":4,"unread":4,"averageRating":4.7,"byGenre":{"fiction":2,"fantasy":3,"science":1,"history":1,"non-fiction":1}}
```

#### Filter by genre and read status before paging

```text
$ curl --include --silent --show-error --max-time 8 --header 'Origin: http://localhost:5173' 'http://localhost:3000/api/books?genre=fantasy&read=true&sort=title&limit=1'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 291
ETag: W/"123-A9g1HInosU+I+rBIWPbJ53FGMkU"
Date: Mon, 30 Nov 2026 12:16:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"A Wizard of Earthsea","author":{"name":"Ursula K. Le Guin","id":"6b0d68eb5398c87ed43d958d"},"year":1968,"genre":"fantasy","read":true,"rating":null,"tags":["adventure"],"createdAt":"2026-11-30T12:15:39.770Z","updatedAt":"2026-11-30T12:15:39.770Z","id":"6b0d68eb5398c87ed43d9597"}]
```

#### Get a book with its populated author

```text
$ curl --include --silent --show-error --max-time 8 http://localhost:3000/api/books/6b0d68eb5398c87ed43d9597
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 289
ETag: W/"121-TEXvs72myW9ZWfREBVd0Z2AO9TA"
Date: Mon, 30 Nov 2026 12:16:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"A Wizard of Earthsea","author":{"name":"Ursula K. Le Guin","id":"6b0d68eb5398c87ed43d958d"},"year":1968,"genre":"fantasy","read":true,"rating":null,"tags":["adventure"],"createdAt":"2026-11-30T12:15:39.770Z","updatedAt":"2026-11-30T12:15:39.770Z","id":"6b0d68eb5398c87ed43d9597"}
```

#### Create a book and return Location

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data '{"title": "API Check [vol. 1]", "author": "6b0d68eb5398c87ed43d958d", "year": 2001, "tags": ["  DEMO  "], "id": "000000000000000000000000", "_id": "000000000000000000000000", "unknown": 1}' http://localhost:3000/api/books
HTTP/1.1 201 Created
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0d69375f14eada4a1fb759
Content-Type: application/json; charset=utf-8
Content-Length: 281
ETag: W/"119-QLRnwvPGgiU8y3fdbU+Jf44nRPE"
Date: Mon, 30 Nov 2026 12:16:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"genre":"other","read":false,"rating":null,"tags":["demo"],"title":"API Check [vol. 1]","author":{"name":"Ursula K. Le Guin","id":"6b0d68eb5398c87ed43d958d"},"year":2001,"createdAt":"2026-11-30T12:16:55.974Z","updatedAt":"2026-11-30T12:16:55.974Z","id":"6b0d69375f14eada4a1fb759"}
```

#### Stats after creating the book

```text
$ curl --include --silent --show-error --max-time 8 http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 137
ETag: W/"89-QrWvGxQR0kU5r8U8k+UOCMl6R94"
Date: Mon, 30 Nov 2026 12:16:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":4,"unread":5,"averageRating":4.7,"byGenre":{"fiction":2,"fantasy":3,"science":1,"history":1,"non-fiction":1,"other":1}}
```

#### Invalid body with validation details

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data '{"title": " ", "year": 999, "genre": "wrong"}' http://localhost:3000/api/books
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 232
ETag: W/"e8-eC8uY2THiHbZ2E4aO+asuctgTwU"
Date: Mon, 30 Nov 2026 12:16:55 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Author must be the id of an existing author","Path `title` is required.","Path `year` (999) is less than minimum allowed value (1000).","`wrong` is not a valid enum value for path `genre`."]}
```

#### Reject a rating for an unread book

```text
$ curl --include --silent --show-error --max-time 8 --request PATCH --header 'Content-Type: application/json' --data '{"rating": 4}' http://localhost:3000/api/books/6b0d69375f14eada4a1fb759
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 121
ETag: W/"79-GQhoJfEe22pR+7q6hNqRJbVbibY"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating must be a whole number from 1 to 5 and the book must be marked as read"]}
```

#### Reject a malformed ObjectId

```text
$ curl --include --silent --show-error --max-time 8 http://localhost:3000/api/books/bad-id
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 58
ETag: W/"3a-8vF80B5IKfHRhNlaQUD68b8ybRs"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Id must be a 24-character hexadecimal ObjectId"}
```

#### Return 404 for a valid ObjectId with no book

```text
$ curl --include --silent --show-error --max-time 8 http://localhost:3000/api/books/000000000000000000000000
HTTP/1.1 404 Not Found
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

#### Reject a reference to a missing author

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data '{"title": "API Check [vol. 1]", "author": "000000000000000000000000", "year": 2001}' http://localhost:3000/api/books
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-m6FukvCa1pxp91Y0d3Tui7vJ5ic"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author must be the id of an existing author"}
```

#### Reject the same title and author with different letter case

```text
$ curl --include --silent --show-error --max-time 8 --request POST --header 'Content-Type: application/json' --data '{"title": "API CHECK [VOL. 1]", "author": "6b0d68eb5398c87ed43d958d", "year": 2001}' http://localhost:3000/api/books
HTTP/1.1 409 Conflict
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-YJy0XpDp5agPe/8cl8QkvyagI8A"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists"}
```

#### Refuse to delete an author with books

```text
$ curl --include --silent --show-error --max-time 8 --request DELETE http://localhost:3000/api/authors/6b0d68eb5398c87ed43d958d
HTTP/1.1 409 Conflict
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 59
ETag: W/"3b-z2ar3GwTDG9+WCcQdSqyCwI8q8k"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books in the reading list"}
```

#### Delete a book

```text
$ curl --include --silent --show-error --max-time 8 --request DELETE http://localhost:3000/api/books/6b0d69375f14eada4a1fb759
HTTP/1.1 204 No Content
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

#### Repeat the delete

```text
$ curl --include --silent --show-error --max-time 8 --request DELETE http://localhost:3000/api/books/6b0d69375f14eada4a1fb759
HTTP/1.1 404 Not Found
X-Powered-By: Express
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 12:16:56 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### mongosh inside the container

The book's `author` is the same ObjectId shown as `_id` in the author document. Tags are an array in the book document. The `title_1_author_1` index shows the two fields, `unique: true`, and the collation strength.

```text
$ docker compose -p reading-list-a10-test exec -T mongo mongosh --quiet readinglist --eval 'db.books.findOne()'
{
  _id: ObjectId('6b0d68eb5398c87ed43d9592'),
  title: 'The Left Hand of Darkness',
  author: ObjectId('6b0d68eb5398c87ed43d958d'),
  year: 1969,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'space' ],
  __v: 0,
  createdAt: ISODate('2026-11-30T12:15:39.770Z'),
  updatedAt: ISODate('2026-11-30T12:15:39.770Z')
}

$ docker compose -p reading-list-a10-test exec -T mongo mongosh --quiet readinglist --eval 'db.authors.findOne()'
{
  _id: ObjectId('6b0d68eb5398c87ed43d958d'),
  name: 'Ursula K. Le Guin',
  born: 1929,
  __v: 0,
  createdAt: ISODate('2026-11-30T12:15:39.766Z'),
  updatedAt: ISODate('2026-11-30T12:15:39.766Z')
}

$ docker compose -p reading-list-a10-test exec -T mongo mongosh --quiet readinglist --eval 'db.books.getIndexes()'
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]

```
