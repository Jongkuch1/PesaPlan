# PesaPlan

**A budget tracker for mobile-money users in East Africa.** Record money in and money out (MTN MoMo, Airtel Money, M-Pesa, cash or bank), set monthly budgets per category, and see where your money goes on a clear dashboard.

**Live app:** https://pesaplan-8icu.onrender.com · click **Try the demo** to explore a sample account without signing up.

> The app runs on Render's free plan, so the first visit after a quiet spell can take about a minute while the server wakes up.

![PesaPlan dashboard](docs/screenshots/dashboard.png)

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
- **CSV export** of any month, safe to open in Excel or Google Sheets.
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

## API

All endpoints are under `/api` and return JSON. Everything except auth and `/meta` needs a logged-in session, and users can only ever read or change their own data.

| Method | Endpoint | What it does |
| --- | --- | --- |
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` · `/auth/logout` | Start or end a session |
| POST | `/auth/demo` | Create a demo account with sample data |
| GET · PATCH · DELETE | `/auth/me` | Read, update or delete your account |
| GET | `/meta` | Categories, payment methods and currencies |
| GET · POST | `/transactions` | List (filter with `month`, `type`, `category`, `method`, `q`) or create |
| PUT · DELETE | `/transactions/:id` | Update or delete one transaction |
| GET | `/transactions/export.csv` | Download transactions as CSV |
| GET | `/budgets?month=YYYY-MM` | Budgets with amount spent that month |
| PUT · DELETE | `/budgets/:category` | Set or remove a monthly limit |
| GET | `/summary?month=YYYY-MM` | Totals and chart data for the dashboard |

## Run it locally

You need Node.js 20+ and PostgreSQL.

```bash
git clone https://github.com/Jongkuch1/PesaPlan.git
cd PesaPlan
npm install
cp .env.example .env          # then edit DATABASE_URL and JWT_SECRET
createdb pesaplan

npm run build                 # builds the React app into client/dist
npm start                     # http://localhost:3000
```

For development with hot reload, run `npm run dev` (API on port 3000) and `npm run dev:client` (Vite on port 5173, which forwards `/api` to the API).

The database tables are created automatically when the server starts (`server/schema.sql`).

### Tests

```bash
createdb pesaplan_test
TEST_DATABASE_URL=postgres://localhost/pesaplan_test npm test
```

The tests cover sign-up and login, validation, transactions, filters, CSV export, budgets, the demo account, and a check that one user cannot read or change another user's data.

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
```

## Author

Built by **Jongkuch**.
GitHub: [@Jongkuch1](https://github.com/Jongkuch1)

## License

MIT
