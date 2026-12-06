# ReUseHub: College Item Exchange and Donation Platform

ReUseHub is a MERN-stack web app where students list books and campus essentials to **donate**, **exchange** or **sell** to other students. Buyers send a request, the owner accepts or declines, and payment (if any) happens in person.

**Stack:** MongoDB, Express.js, React (Vite), Node.js. Auth uses JWT, photo uploads use multer.

## Features

| # | Functionality | What it covers |
|---|---------------|----------------|
| 1 | Accounts and roles | Register, log in (JWT), edit profile and password. Roles: `student`, `admin` |
| 2 | Listings (full CRUD) | Create, view, edit and delete listings with a photo. Types: donate, exchange, sell |
| 3 | Browse and search | Search by title, author or description. Filter by type and category. Sort and paginate |
| 4 | Request workflow | Request an item, owner accepts or declines, other requests auto-decline, contact details revealed only on accept |
| 5 | Admin moderation | Dashboard stats, remove any listing, remove a user (with their listings and requests) |

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally (default `mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

## Installation and run

From the project root:

```bash
# 1. Install dependencies for root, server and client
npm run install-all

# 2. Create the server environment file
cp server/.env.example server/.env          # Windows: copy server\.env.example server\.env
#    then open server/.env and set JWT_SECRET to any long random text

# 3. (Optional) load demo data: admin, 3 students, 10 listings
npm run seed

# 4. Start the API (port 5000) and the React app (port 5173) together
npm run dev
```

Open **http://localhost:5173**.

> `npm run seed` **deletes all existing users, items and requests** before inserting demo data.

### Demo accounts (created by the seed script)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@reusehub.com | Admin@123 |
| Student | aarav@reusehub.com | Student@123 |
| Student | diya@reusehub.com | Student@123 |
| Student | rohan@reusehub.com | Student@123 |

Admins can only be created by the seed script. The register form always creates students.

### Run each part separately

```bash
cd server && npm run dev      # API on http://localhost:5000
cd client && npm run dev      # React on http://localhost:5173
```

### Production build (single server)

```bash
npm run build                 # builds client/dist
# set NODE_ENV=production in server/.env, then:
npm start                     # Express serves the API and the built React app on :5000
```

## Environment variables (`server/.env`)

| Name | Example | Purpose |
|------|---------|---------|
| PORT | 5000 | API port |
| MONGO_URI | mongodb://127.0.0.1:27017/reusehub | Database connection |
| JWT_SECRET | a long random string | Signs login tokens |
| JWT_EXPIRES_IN | 7d | Token lifetime |
| CLIENT_URL | http://localhost:5173 | Allowed CORS origin |

## Project structure

```
ReUseHub/
├── package.json            root scripts (install-all, dev, seed, build)
├── server/
│   ├── server.js           app setup, routes, error handling
│   ├── seed.js             demo data
│   ├── config/db.js        MongoDB connection
│   ├── models/             User, Item, Request (Mongoose schemas)
│   ├── controllers/        auth, item, request, admin logic
│   ├── routes/             URL to controller mapping
│   ├── middleware/         auth (JWT, roles), upload (multer), error handler
│   ├── utils/              AppError, asyncHandler, deleteImage
│   └── uploads/            uploaded photos (created at runtime)
└── client/
    ├── vite.config.js      dev proxy for /api and /uploads
    └── src/
        ├── main.jsx, App.jsx, index.css, constants.js
        ├── api/client.js   axios instance with JWT interceptor
        ├── context/        AuthContext, ToastContext
        ├── components/     Navbar, ItemCard, Filters, RequestForm, RequestCard, ...
        └── pages/          Home, ItemDetails, ItemForm, MyListings, Requests,
                            Profile, AdminDashboard, Login, Register, NotFound
```

## Database design

**users**: name, email (unique), password (bcrypt hash), phone, department, role (`student` | `admin`), timestamps

**items**: title, description, category, author (books), condition, listingType (`donate` | `exchange` | `sell`), price, exchangeFor, pickupLocation, image (path), status (`available` | `completed`), owner → users, timestamps

**requests**: item → items, requester → users, owner → users, message, offer (exchange only), status (`pending` | `accepted` | `rejected`), timestamps

## REST API

Send the token as `Authorization: Bearer <token>` on protected routes.

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| POST | /api/auth/register | public | Create a student account |
| POST | /api/auth/login | public | Log in, returns token |
| GET | /api/auth/me | user | Current user |
| PUT | /api/auth/me | user | Update profile or password |
| GET | /api/items | public | List items. Query: `search, category, type, condition, sort, page, limit` |
| GET | /api/items/mine | user | My listings with pending request counts |
| GET | /api/items/:id | public | One item (plus my request status when logged in) |
| POST | /api/items | user | Create listing (multipart, optional `image`) |
| PUT | /api/items/:id | owner | Update listing (multipart) |
| DELETE | /api/items/:id | owner or admin | Delete listing, photo and its requests |
| POST | /api/requests | user | Request an item |
| GET | /api/requests/received | user | Requests for my items |
| GET | /api/requests/sent | user | Requests I made |
| GET | /api/requests/summary | user | Pending count for the navbar badge |
| PUT | /api/requests/:id/respond | item owner | Accept or decline (`{ status }`) |
| DELETE | /api/requests/:id | requester | Cancel a pending request |
| GET | /api/admin/stats | admin | Dashboard numbers |
| GET | /api/admin/users | admin | All users with listing counts |
| DELETE | /api/admin/users/:id | admin | Remove a user and their data |
| GET | /api/admin/items | admin | All listings |

## How the lab requirements are met

- **React:** functional components, `useState`, `useEffect`, `useCallback`, context; props between components (`ItemCard`, `Field`, `RequestCard`, `ConfirmDialog`, ...); controlled forms with client-side validation (login, register, listing, request, profile).
- **Node and Express:** REST API with GET, POST, PUT and DELETE; JWT middleware; central error handler.
- **MongoDB:** three collections with Mongoose schemas, validation, indexes and relations; full CRUD on items.
- **Integration:** React calls the API through one axios instance, shows live database records, and gives feedback through toasts, inline field errors, loading spinners and empty states.

## Business rules worth knowing for the viva

- Accepting a request marks the item `completed` and automatically declines the other pending requests for it.
- Owner and requester phone and email are hidden until the request is accepted.
- You cannot request your own item or send a second active request for the same item.
- Completed listings cannot be edited. Deleting a listing also deletes its photo file and requests.
- Passwords are hashed with bcrypt and never returned by the API. Users cannot set their own role.
- Photos: JPG, PNG, WEBP or GIF, up to 3 MB, stored in `server/uploads`.

## Troubleshooting

- **"MongoDB connection failed"**: start MongoDB (`mongod`) or use an Atlas URI in `MONGO_URI`.
- **"Cannot reach the server"** in the browser: the API isn't running. Use `npm run dev` from the root.
- **Port already in use**: change `PORT` in `server/.env` and the proxy targets in `client/vite.config.js`.
- **Images missing after moving the project**: uploaded files live in `server/uploads` and are not part of the database.
