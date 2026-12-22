# PesaPlan

**A budget tracker for mobile-money users in East Africa.** Record money in and money out (MTN MoMo, Airtel Money, M-Pesa, cash or bank), set monthly budgets per category, and see where your money goes on a clear dashboard.

**Live app:** https://pesaplan-8icu.onrender.com · click **Try the demo** to explore a sample account without signing up.

> The app runs on Render's free plan, so the first visit after a quiet spell can take about a minute while the server wakes up.

![PesaPlan dashboard](docs/screenshots/dashboard.png)

## Contents

- [Why I built it](#why-i-built-it)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Database](#database)
- [API](#api)
- [Security](#security)
- [Run it locally](#run-it-locally)
- [Environment variables](#environment-variables)
- [Tests](#tests)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Known limits](#known-limits)

## Why I built it

Most people in Rwanda, Kenya and Uganda pay for daily things (moto rides, airtime, groceries, rent) with mobile money. Payments are split across several wallets and cash, so it is hard to see the full picture at the end of the month. PesaPlan puts it all in one place and makes it obvious when a budget is about to run out.

## Features

- **Accounts:** sign up, log in and log out. Passwords are hashed with bcrypt and sessions use an httpOnly JWT cookie.
- **One-click demo:** creates a private sample account with three months of realistic data. Demo accounts delete themselves after 24 hours.
- **Transactions:** add, edit and delete income and spending, with category, payment method, date and note.
- **Search and filters:** by month, type, category, payment method and note text.
- **Budgets:** monthly limits per category with progress bars that turn amber at 80% and red when over.
- **Dashboard:** totals, savings rate, spending by category (doughnut), six-month income vs spending (bar), daily spending (line) and spending by payment method.
- **Currencies:** RWF, KES, UGX, TZS, SSP or USD.
- **CSV export** of the month and filters you have on screen, safe to open in Excel or Google Sheets.
- **Settings:** change your name or currency, or delete your account with all its data. Changing the currency only changes the label. Amounts are not converted.
- **Responsive:** works on phones down to 320px wide, tablets and desktops.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, React Router, Chart.js, Vite, plain CSS |
| Backend | Node.js 22, Express 5, Zod validation, Helmet, rate limiting |
| Database | PostgreSQL (with `pg`, parameterised SQL) |
| Auth | bcrypt password hashing, JWT in an httpOnly cookie |
| Testing | Node's built-in test runner + Supertest, run on GitHub Actions with a Postgres service |
| Hosting | Render (web service + Postgres) |

## Screenshots

| Landing page | Budgets |
| --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![Budgets page](docs/screenshots/budgets.png) |

| Phone: dashboard | Phone: add a transaction |
| --- | --- |
| <img src="docs/screenshots/phone-dashboard.png" width="300" alt="Dashboard on a phone"> | <img src="docs/screenshots/phone-add.png" width="300" alt="Add transaction form on a phone"> |

## How it works

One Node.js server does everything. It answers the API under `/api` and serves the built React app for every other address, so the frontend and backend share one domain and one deployment.

```
Browser (React)  --->  Express  --->  PostgreSQL
                        /api/*        users, transactions, budgets
                        other paths   client/dist (React build)
```

1. When the server starts, it runs `server/schema.sql`, which creates any missing tables, and removes expired demo accounts. It repeats that cleanup every hour.
2. Logging in sets a cookie holding a signed token that lasts 7 days. Protected routes read the user's id from it.
3. All totals are worked out in SQL from the transactions table. The dashboard gets its totals and chart data from one `/api/summary` request, which covers the chosen month and the five months before it.
4. A budget stores only a category and a monthly limit. The same limit applies to every month, and the amount spent is calculated for the month you are viewing.

The React app has these pages:

| Address | Page |
| --- | --- |
| `/` | Landing page |
| `/login`, `/register` | Log in and sign up |
| `/app` | Dashboard |
| `/app/transactions` | Transactions, filters and CSV download |
| `/app/budgets` | Budgets |
| `/app/settings` | Profile and account deletion |

## Database

| Table | Main columns |
| --- | --- |
| `users` | `name`, `email` (unique), `password_hash`, `currency`, `is_guest`, `created_at` |
| `transactions` | `user_id`, `type` (income or expense), `amount`, `category`, `method`, `note`, `occurred_on` |
| `budgets` | `user_id`, `category`, `monthly_limit`, with one row per user and category |

Amounts are `NUMERIC(14, 2)` and must be above zero. Deleting a user also deletes their transactions and budgets. Categories, payment methods and currencies are fixed lists in `server/lib/constants.js`.

## API

All endpoints are under `/api` and return JSON. `/health`, `/meta`, `/auth/register`, `/auth/login`, `/auth/logout` and `/auth/demo` are open. Everything else needs a logged-in session, and users can only ever read or change their own data.

| Method | Endpoint | What it does |
| --- | --- | --- |
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` · `/auth/logout` | Start or end a session |
| POST | `/auth/demo` | Create a demo account with sample data |
| GET · PATCH · DELETE | `/auth/me` | Read, update or delete your account |
| GET | `/health` | Check that the server and database respond |
| GET | `/meta` | Categories, payment methods and currencies |
| GET · POST | `/transactions` | List (filter with `month`, `type`, `category`, `method`, `q`) or create |
| PUT · DELETE | `/transactions/:id` | Update or delete one transaction |
| GET | `/transactions/export.csv` | Download transactions as CSV (same filters) |
| GET | `/budgets?month=YYYY-MM` | Budgets with amount spent that month |
| PUT · DELETE | `/budgets/:category` | Set or remove a monthly limit |
| GET | `/summary?month=YYYY-MM` | Totals and chart data for the dashboard |

Create a transaction by sending:

```json
{
  "type": "expense",
  "amount": 2500,
  "category": "Transport",
  "method": "MTN MoMo",
  "note": "Moto to town",
  "occurredOn": "2026-12-21"
}
```

To set a budget, send `{ "limit": 35000 }` to `/budgets/Transport`. Category names with spaces or `&` must be URL-encoded.

Without a valid `month`, `/budgets` and `/summary` use the current month. `/transactions` returns the newest 500 matches at most, while the CSV export has no limit.

Errors come back as `{ "error": "message" }`:

| Status | Meaning |
| --- | --- |
| 400 | The data sent is not valid |
| 401 | Not logged in, session expired or wrong login details |
| 404 | Not found, or it belongs to another user |
| 409 | The email is already registered |
| 429 | Too many requests to `/auth` |
| 500 | Server error |

## Security

- Passwords are hashed with bcrypt and never returned by the API.
- The session cookie is `httpOnly` and `SameSite=Lax`, and `Secure` in production.
- Each query on transactions and budgets is limited to the logged-in user's id.
- SQL uses parameters, and request data is checked with Zod.
- `/api/auth` allows 50 requests per 15 minutes from one IP address.
- Helmet sets the security headers, including a content security policy.
- The CSV export neutralises cells that start like a spreadsheet formula.

## Run it locally

You need Node.js 22.12 or newer and PostgreSQL. The live app and the tests use PostgreSQL 16.

```bash
git clone https://github.com/Jongkuch1/PesaPlan.git
cd PesaPlan
npm install
createdb pesaplan
cp .env.example .env          # then edit DATABASE_URL and JWT_SECRET

npm run build                 # builds the React app into client/dist
node --env-file=.env server/index.js
```

Open http://localhost:3000. The tables are created on the first start.

The app doesn't load `.env` by itself, which is why the command uses `--env-file`. `npm start` works too, but only with variables already set in your shell or by your host.

For development with hot reload, use two terminals:

```bash
node --env-file=.env --watch server/index.js    # API on port 3000
npm run dev:client                              # React app on port 5173
```

Open http://localhost:5173. Vite forwards `/api` to port 3000, so keep `PORT=3000` while developing.

| Command | What it does |
| --- | --- |
| `npm run build` | Installs the client packages and builds the React app |
| `npm start` | Starts the server |
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm run dev:client` | Starts Vite for the React app |
| `npm test` | Runs the API tests |

## Environment variables

| Variable | Needed | What it does |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. The fallback is a local database on port 5433. |
| `JWT_SECRET` | In production | Long random string that signs login tokens. Changing it logs everyone out. |
| `NODE_ENV` | In production | Set to `production` for secure cookies. Leave it unset locally. |
| `DATABASE_SSL` | No | `true` if the database needs SSL. The server's certificate is not verified. |
| `DB_SCHEMA` | No | Keeps the tables in their own schema, so several apps can share one database. Lowercase letters, numbers and underscores. |
| `PORT` | No | Port for the server. The default is 3000. |

Never commit `.env`. It is already in `.gitignore`.

## Tests

The tests send real requests to the API and use a real PostgreSQL database.

```bash
createdb pesaplan_test
TEST_DATABASE_URL=postgres://localhost/pesaplan_test npm test
```

> The tests empty the `users` table and everything linked to it before they start. Always use a separate test database.

There are 7 tests. They cover sign-up and login, duplicate emails and weak passwords, protected routes, transactions with filters and CSV export, budgets, the demo account, and a check that one user cannot read or change another user's data.

GitHub Actions runs the tests and the build on every pull request and every push to `main` (`.github/workflows/test.yml`).

## Deployment

The live app runs on [Render](https://render.com), and every push to `main` deploys it. `render.yaml` describes the setup: a free Node.js web service and a free PostgreSQL 16 database, both in Frankfurt.

To deploy your own copy:

1. Fork this repository.
2. In Render, choose **New > Blueprint** and pick your fork.
3. Apply it. Render creates both services, generates `JWT_SECRET` and connects the database.

Render checks `/api/health` to know the app is up. Free PostgreSQL databases on Render expire 30 days after they are created, so upgrade or move the data before then if you want to keep it.

For another host, build with `npm ci && npm run build`, start with `npm start`, and set the variables above.

## Project structure

```
server/
  index.js          starts the server, runs migrations, cleans up old demo accounts
  app.js            Express app: security headers, routes, serves the React build
  schema.sql        database tables
  routes/           auth, transactions, budgets, summary
  lib/              database, auth, validation, demo data
client/
  src/pages/        Landing, Login/Register, Dashboard, Transactions, Budgets, Settings
  src/components/   layout, charts, forms, modal
tests/              API tests
docs/screenshots/   images used in this README
render.yaml         Render setup
.env.example        sample environment variables
```

## Known limits

- Transactions are typed in by hand. The app isn't connected to MTN MoMo, Airtel Money, M-Pesa or any bank.
- There is no password reset or email verification yet.
- Each account has one currency.
- Months follow UTC, so around midnight the current month can differ from your local date.

## Author

Built by **Jongkuch**.
GitHub: [@Jongkuch1](https://github.com/Jongkuch1)

## License

MIT
