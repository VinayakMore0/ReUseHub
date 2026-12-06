# ReUseHub: College Item Exchange and Donation Platform

ReUseHub is a MERN-stack web app where students list books and campus essentials to **donate**, **exchange**, **sell**, or **sell or exchange** (happy with either) to other students. Buyers send a request, the owner accepts it and sets a **meeting point and time**, and payment (if any) happens in person.

**Stack:** MongoDB, Express.js, React (Vite), Node.js. JWT auth, Cloudinary photo storage, Gemini AI helpers.

## Features

| # | Functionality | What it covers |
|---|---------------|----------------|
| 1 | Accounts and roles | Register, log in (JWT), edit profile and password. Roles: `student`, `admin` |
| 2 | Listings (full CRUD) | Create, view, edit, delete with a photo. Types: donate, exchange, sell, sell or exchange |
| 3 | Browse and search | Multi-word search, type tiles, category chips, budget filter, sorting, pagination |
| 4 | Request and handover flow | Request, owner accepts with meeting point and time, reschedule, mark handover done, add to Google Calendar |
| 5 | Reviews and ratings | After a handover both people rate each other (1 to 5). Ratings show on listings and public profiles |
| 6 | Notifications | In-app bell for requests, answers, meetup changes, handovers and reviews |
| 7 | Saved items | Heart any listing, see them on the Saved page |
| 8 | Public profiles | Any student's listings, rating and reviews (no email or phone) |
| 9 | Report a listing | Students report listings, admins resolve, dismiss or remove them |
| 10 | Admin moderation | Stats, remove listings, remove users with all their data, handle reports |
| 11 | AI helpers (Gemini, optional) | Fill a listing from a photo with a price suggestion, natural-language search, draft a request message |
| 12 | Dark mode, view counts, impact counter | Saved per browser |

## The free stack

Everything below has a free tier and no credit card is needed to start. Limits change, so check each site's pricing page.

| Need | Service | Notes |
|------|---------|-------|
| Database | **MongoDB Atlas** (M0 free cluster) or local MongoDB | Required |
| Photos | **Cloudinary** free plan | 25 credits a month (1 credit = 1 GB storage, 1 GB bandwidth or 1,000 transformations). Optional: without it photos are saved in `server/uploads` |
| AI | **Google Gemini API** free tier | Optional: without a key the AI buttons are hidden. Default model `gemini-3.1-flash-lite` |
| Hosting | **Render** free web service | Optional. Sleeps after 15 minutes idle (first visit then takes about a minute). Its disk is wiped on every restart, which is why Cloudinary matters there |

Two things to know about Gemini: the older `gemini-2.5-flash` model was shut down in October 2026, so keep `GEMINI_MODEL` on a current model from [ai.google.dev/gemini-api/docs/models](https://ai.google.dev/gemini-api/docs/models). On the free tier Google may use prompts to improve its products, so the AI features only ever send the item photo and a few typed words, never personal details.

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally (`mongodb://127.0.0.1:27017`) **or** a free Atlas connection string

## Installation and run

From the project root:

```bash
# 1. Install dependencies for root, server and client
npm run install-all

# 2. Create the server environment file
cp server/.env.example server/.env          # Windows: copy server\.env.example server\.env
#    open server/.env and set JWT_SECRET to any long random text

# 3. Load demo data: admin, 3 students, 12 listings with photos, requests, reviews
npm run seed

# 4. Start the API (port 5000) and the React app (port 5173) together
npm run dev
```

Open **http://localhost:5173**. The app works with only MongoDB configured. Cloudinary and Gemini are optional extras (next section).

> `npm run seed` **deletes all existing users, items, requests, reviews, reports and notifications** before inserting demo data.

### Demo accounts (created by the seed script)

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@reusehub.com | **Admin@123** |
| Student | aarav@reusehub.com | Student@123 |
| Student | diya@reusehub.com | Student@123 |
| Student | rohan@reusehub.com | Student@123 |

Admins can only be created by the seed script. The register form always creates students. Log in as Aarav to see two pending requests, as Diya or Rohan to see a finished handover with reviews.

## Optional setup

### MongoDB Atlas (free cloud database)
1. Create a free account at mongodb.com/atlas and a free **M0** cluster.
2. Database Access: add a user with a password. Network Access: allow your IP (use `0.0.0.0/0` if hosting on Render).
3. Click Connect, then Drivers, copy the connection string and put it in `MONGO_URI`, adding `/reusehub` before the `?`.

### Cloudinary (free photo storage)
1. Sign up at cloudinary.com. On the dashboard copy **Cloud name**, **API key** and **API secret**.
2. Put them in `server/.env` as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. Restart the server and run `npm run seed` again so the demo photos also go to Cloudinary.

Uploads are resized to 1200 px at most and stored in the `reusehub` folder. Deleting a listing deletes its photo too.

### Gemini (free AI helpers)
1. Create a key at aistudio.google.com/apikey and put it in `GEMINI_API_KEY`.
2. Restart the server. The sparkle buttons appear: **Ask AI** on the home search, **Suggest details** on the listing form and **Write it for me** on the request form.

The server limits AI use per person (15 listing helps, 20 message helps and 40 searches an hour) to protect the free quota.

## Handover flow

1. A student sends a request. For a "sell or exchange" listing they choose **Buy for ₹X** or **Offer a swap**.
2. The owner clicks **Accept**, enters a **meeting point** (campus spots offered as quick picks), a **date and time** and an optional note. Or they decline with an optional reply.
3. The requester gets a notification, sees the plan and the owner's contact details, and can add the meetup to Google Calendar. The owner can change the meetup later.
4. After meeting, either person clicks **Mark handover done**. Then both can rate each other.

Accepting marks the item completed and automatically declines everyone else waiting for it.

## Production build and free hosting on Render

Single service: Express serves the API and the built React app.

```bash
npm run build                  # builds client/dist
# set NODE_ENV=production, then:
npm start                      # everything on http://localhost:5000
```

On Render (free web service):
- **Build command:** `npm install --prefix server && npm install --include=dev --prefix client && npm run build --prefix client`
- **Start command:** `npm start --prefix server`
- **Environment:** `NODE_ENV=production`, `MONGO_URI` (Atlas), `JWT_SECRET`, plus the Cloudinary and Gemini keys if you use them.
- Run `npm run seed` once on your own computer with `MONGO_URI` pointing to Atlas to load the demo data.

Hosting the React app and API on different domains? Set `VITE_API_URL` (see `client/.env.example`) and `CLIENT_URL` on the server.

## Environment variables (`server/.env`)

| Name | Required | Purpose |
|------|----------|---------|
| PORT | no | API port (default 5000) |
| MONGO_URI | yes | Database connection |
| JWT_SECRET | yes | Signs login tokens |
| JWT_EXPIRES_IN | no | Token lifetime (default 7d) |
| CLIENT_URL | no | Allowed CORS origin |
| APP_TIMEZONE | no | Time zone for dates inside notifications (default Asia/Kolkata) |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | no | Cloud photo storage (otherwise local disk) |
| GEMINI_API_KEY, GEMINI_MODEL | no | Enables the AI helpers |

## Project structure

```
ReUseHub/
├── package.json            root scripts (install-all, dev, seed, build)
├── server/
│   ├── server.js           app setup, routes, error handling
│   ├── seed.js             demo data
│   ├── seed-images/        12 illustrated photos used by the seed script
│   ├── models/             User, Item, Request, Review, Notification, Report
│   ├── controllers/        auth, item, request, review, notification, user, report, ai, admin
│   ├── routes/             URL to controller mapping
│   ├── middleware/         auth (JWT, roles), upload (multer), rate limit, error handler
│   └── utils/              imageStorage (Cloudinary or disk), gemini, notify, rating, AppError
└── client/
    └── src/
        ├── api/client.js   axios instance with JWT interceptor
        ├── context/        Auth (with saved items), Toast, Theme
        ├── hooks/          useAiEnabled
        ├── components/     Navbar, ItemCard, Filters, RequestForm, RequestCard, dialogs, ...
        └── pages/          Home, ItemDetails, ItemForm, MyListings, Saved, Requests,
                            Profile, PublicProfile, AdminDashboard, Login, Register
```

## Database design

**users**: name, email (unique), password (bcrypt hash), phone, department, role, savedItems → items, ratingAvg, ratingCount

**items**: title, description, category, author, condition, listingType (`donate` | `exchange` | `sell` | `both`), price, exchangeFor, pickupLocation, image, imagePublicId, views, status (`available` | `completed`), owner → users

**requests**: item, requester, owner, mode (`receive` | `buy` | `exchange`), message, offer, status (`pending` | `accepted` | `rejected`), ownerReply, meetup { place, dateTime, note }, handoverDone, handoverAt

**reviews**: request, reviewer, reviewee, rating (1 to 5), comment. One review per person per request (unique index)

**notifications**: user, type, message, link, read

**reports**: item, reporter, reason, details, status (`open` | `resolved` | `dismissed`)

## REST API

Send the token as `Authorization: Bearer <token>` on protected routes.

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| POST | /api/auth/register, /api/auth/login | public | Create account, log in |
| GET, PUT | /api/auth/me | user | Current user, update profile or password |
| GET | /api/items | public | List. Query: `search, category, type, condition, maxPrice, sort, page, limit` |
| GET | /api/items/stats | public | Numbers for the home page |
| GET | /api/items/mine | user | My listings with pending request counts |
| GET | /api/items/:id | public | One item (plus my request status when logged in) |
| POST | /api/items | user | Create listing (multipart, optional `image`) |
| PUT | /api/items/:id | owner | Update listing |
| DELETE | /api/items/:id | owner or admin | Delete listing, photo, requests, reports |
| POST | /api/requests | user | Request an item (`mode` for sell-or-exchange) |
| GET | /api/requests/received, /sent, /summary | user | My inbox, my outbox, navbar badge |
| PUT | /api/requests/:id/respond | item owner | Accept (with `meetup`) or decline (with `reply`) |
| PUT | /api/requests/:id/meetup | item owner | Change the meetup |
| PUT | /api/requests/:id/handover | owner or requester | Mark the handover done |
| DELETE | /api/requests/:id | requester | Cancel a pending request |
| POST | /api/reviews | participant | Rate the other person after a handover |
| GET, PUT | /api/notifications, /read-all, /:id/read | user | Notification centre |
| GET | /api/users/saved, /saved/ids | user | Saved items |
| POST, DELETE | /api/users/saved/:itemId | user | Save or unsave |
| GET | /api/users/:id/public | public | Public profile |
| POST | /api/reports | user | Report a listing |
| GET | /api/ai/status | public | Is Gemini configured? |
| POST | /api/ai/search, /listing-assist, /request-message | public or user | AI helpers (rate limited) |
| GET | /api/admin/stats, /users, /items, /reports | admin | Dashboard data |
| DELETE | /api/admin/users/:id | admin | Remove a user and their data |
| PUT | /api/admin/reports/:id | admin | Resolve or dismiss a report |

## How the lab requirements are met

- **React:** functional components, `useState`, `useEffect`, `useCallback`, context (auth, theme, toasts); props between components (`ItemCard`, `Field`, `RequestCard`, `RespondDialog`, `AiAssist`, ...); controlled forms with client-side validation (login, register, listing, request, meetup, review, profile).
- **Node and Express:** REST API with GET, POST, PUT and DELETE; JWT and role middleware; file upload middleware; rate limiter; central error handler.
- **MongoDB:** six collections with Mongoose schemas, validation, indexes and relations; full CRUD on items.
- **Integration:** React calls the API through one axios instance, shows live database records, and gives feedback through toasts, inline field errors, skeleton loaders and empty states.

## Business rules worth knowing for the viva

- Accepting a request needs a meeting point and a future time. It marks the item `completed` and declines the other pending requests.
- Email and phone are hidden until a request is accepted. Public profiles never show them.
- You cannot request your own item, or send a second active request for the same item.
- Reviews are allowed only after the handover is marked done, once per person per request.
- Completed listings cannot be edited. Deleting a listing also deletes its photo, requests and reports.
- Passwords are hashed with bcrypt and never returned. Users cannot set their own role.
- A listing that fails validation never uploads its photo (files are held in memory until the data is valid).
- Photos: JPG, PNG, WEBP or GIF, up to 3 MB.

## Troubleshooting

- **"MongoDB connection failed"**: start MongoDB (`mongod`) or use an Atlas URI. With Atlas, check Network Access.
- **"Cannot reach the server"** in the browser: the API isn't running. Use `npm run dev` from the root.
- **Port already in use**: change `PORT` in `server/.env` and the proxy targets in `client/vite.config.js`.
- **AI buttons missing**: `GEMINI_API_KEY` is empty or the server was not restarted after adding it.
- **"AI model ... is not available"**: set `GEMINI_MODEL` to a current model name.
- **Photos vanish on Render**: Render's free disk is temporary. Configure Cloudinary.
- **Seeded again but old Cloudinary photos remain**: the seed script reuses the same names, so they are overwritten, not duplicated.
