<h1 align="center">PocketFlow</h1>

<p align="center"><em>Small spends. Big picture.</em></p>

<p align="center">
  <kbd>React 19</kbd> &nbsp; <kbd>Node.js</kbd> &nbsp; <kbd>Express 5</kbd> &nbsp; <kbd>MySQL</kbd> &nbsp; <kbd>Gemini</kbd> &nbsp; <kbd>Amazon S3</kbd>
</p>

<p align="center">
  <strong>PocketFlow tracks income and expenses in Indian rupees.</strong><br>
  Review Gemini’s category suggestions, check your balance and export a spending report.
</p>

<p align="center">
  <a href="#product-tour">Product tour</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="#local-setup">Local setup</a> &nbsp;·&nbsp;
  <a href="#api-guide">API guide</a> &nbsp;·&nbsp;
  <a href="#checks">Checks</a>
</p>

## Product tour

Enter **₹180** for *Masala dosa and filter coffee*. Gemini suggests **Food**. Review the category, add a note if you like, then select **Add expense**.

In this example, one freelance payment brings in **₹8,500**. The meal is the fifth expense of the week. It raises weekly spending from **₹3,690** to **₹3,870**, leaving **₹4,630**.

| Explore | What to try |
| --- | --- |
| [Dashboard](frontend/src/Expenses.jsx) | Track all-time income, expenses and net balance. Filter history by category, set a page size or remove an entry. |
| [Premium reports](frontend/src/Reports.jsx) | Choose a day, week, month or all time. Export the full period to CSV, including transactions beyond the current page. |
| [Premium leaderboard](frontend/src/Leaderboard.jsx) | Search members by name. Equal spending totals share a rank. Members see names and all-time spending totals, with individual purchases kept off the board. |

## How it works

[React 19 and Vite](frontend/package.json) power the interface. [Node.js and Express 5](backend/app.js) handle requests, and Sequelize maps the application models to MySQL.

The [React form](frontend/src/Expenses.jsx) waits 600 ms after you stop typing, then asks the API to classify the description. If you change the text, the form cancels the previous request. The API checks Gemini’s answer against the [allowed categories](backend/src/services/expenseInput.js) for income or expenses. You decide when to save.

```mermaid
sequenceDiagram
    participant UI as React
    participant API as Express
    participant AI as Gemini
    participant DB as MySQL
    UI->>API: Suggest a category
    API->>AI: Classify the description
    AI-->>API: Food
    API-->>UI: Validated category
    Note over UI,API: User selects Add expense
    UI->>API: Save ₹180 under Food
    API->>DB: Lock account and insert entry
    API->>DB: Update totals and commit
    DB-->>API: Commit confirmed
    API-->>UI: 201 Created
    UI->>API: Refresh totals and history
    API-->>UI: Updated balance and entries
```

### Why the balance stays consistent

Two purchases can arrive at the same time. If both read the same starting total, one update could overwrite the other. The [expense controller](backend/src/controllers/expenseController.js) locks the account row and writes the entry and totals in one Sequelize transaction. If either write fails, both roll back.

MySQL stores rupees as `DECIMAL`. For arithmetic, the controller converts each amount to **whole paise** using `BigInt`. That makes the ₹180 purchase an addition of exactly 18,000 paise.

### Accounts and premium features

| Area | Implementation |
| --- | --- |
| Accounts | [Argon2id password hashing](backend/src/services/passwordService.js) and [one-hour JWTs](backend/src/services/tokenService.js). Brevo delivers a single-use [reset link](backend/src/controllers/passwordController.js) that expires in 15 minutes. A successful reset invalidates older tokens. |
| Ownership | [Authentication middleware](backend/src/middleware/authMiddleware.js) resolves the account from the token. Updates and deletes match both the entry ID and the account ID. |
| Payments | [Cashfree sandbox checkout](backend/src/services/cashfreeService.js) creates a ₹99 order. The [payment controller](backend/src/controllers/paymentController.js) verifies the provider’s records and locks the order so a repeat webhook cannot apply an upgrade twice. |
| Exports | The [report service](backend/src/services/reportService.js) selects the account’s rows by date in Indian Standard Time. The [S3 service](backend/src/services/s3Service.js) uploads the CSV and issues a download link valid for **five minutes**. The object remains in S3 after the link expires. |
| Rankings | The [leaderboard query](backend/src/controllers/premiumController.js) reads stored expense totals. It uses the account ID to order ties consistently across pages while preserving equal ranks. |

<details>
<summary><strong>Database relationships</strong> &nbsp;·&nbsp; Four tables linked by account</summary>

```mermaid
erDiagram
    users ||--o{ expenses : records
    users ||--o{ orders : places
    users ||--o{ ForgotPasswordRequests : requests
    users {
        int id PK
        decimal totalIncome
        decimal totalExpense
        boolean isPremium
    }
    expenses {
        int id PK
        int userId FK
        string type
        decimal amount
    }
    orders {
        int id PK
        int userId FK
        string orderId UK
        string status
    }
    ForgotPasswordRequests {
        string id PK
        int userId FK
        boolean isActive
        datetime expiresAt
    }
```

The [models](backend/src/models) define the full schema. The `expenses` table stores both kinds of entry, with `type` set to `income` or `expense`.

</details>

## Local setup

Use **Node.js 24**, npm and a local MySQL server. Have your Cashfree sandbox credentials ready. The API checks them at startup. The transaction form also needs a Gemini API key to suggest a category and enable saving.

### 1. Install the app and create the database

Run these commands from the directory where you keep projects.

```sh
git clone https://github.com/nanidirector/PocketFlow.git
cd PocketFlow
npm ci --prefix backend
npm ci --prefix frontend
```

In MySQL Workbench, run this on your local server with an account that can create databases.

```sql
CREATE DATABASE IF NOT EXISTS pocketflow CHARACTER SET utf8mb4;
```

The [database configuration](backend/src/config/database.js) uses `127.0.0.1` and `pocketflow`. The API creates missing tables on startup. For an existing database, review the [migrations](backend/migrations) before changing its schema.

### 2. Configure the backend

Create `backend/.env` using the block below. Fill the blank values locally. The checked-in [example](backend/.env.example) covers only the database credentials and ports.

```dotenv
PORT=3001
DB_PORT=3306
DB_USER=
DB_PASSWORD=
JWT_SECRET=
CASHFREE_APP_ID=
CASHFREE_SECRET_KEY=
GEMINI_API_KEY=
FRONTEND_URL=http://localhost:5174
```

Generate a fresh 64-character hexadecimal value for `JWT_SECRET` and paste the output after the equals sign. Keep the file out of version control.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

<details>
<summary><strong>Configure email, CSV downloads and payment notifications</strong></summary>

| Feature | Configuration |
| --- | --- |
| Welcome and reset emails | Add `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` to `backend/.env`. Use a verified sender. Reset links use `FRONTEND_URL`. |
| Amazon S3 | Set `AWS_REGION` and `S3_BUCKET_NAME`. Supply AWS credentials through the SDK’s credential chain with `s3:PutObject` and `s3:GetObject` access to the bucket’s `reports/*` objects. Keep the bucket private. |
| Cashfree webhook | For sandbox delivery, configure a reachable HTTPS endpoint ending in `/api/payments/webhook`. The [payment router](backend/src/routes/paymentRoutes.js) preserves the raw request body for signature verification. |
| Gemini model | Set `GEMINI_MODEL` only to override the [controller’s default](backend/src/controllers/aiController.js). |

</details>

### 3. Start both processes

From the repository root, start the API in the first terminal.

```sh
npm run dev --prefix backend
```

In a second terminal at the same root, start React.

```sh
npm run dev --prefix frontend
```

Open [PocketFlow](http://localhost:5174) and check [API health](http://localhost:5174/api/health). The expected message is `PocketFlow API is running`. [Vite](frontend/vite.config.js) forwards `/api` and `/password/` to `127.0.0.1:3001`.

## API guide

Send JSON with `Content-Type: application/json`. For protected requests, add `Authorization: Bearer <token>` using the token returned by login.

<details>
<summary><strong>Save the ₹180 purchase</strong> &nbsp;·&nbsp; POST /api/expenses</summary>

```json
{
  "type": "expense",
  "amount": "180.00",
  "description": "Masala dosa and filter coffee",
  "category": "Food",
  "note": "Evening snack"
}
```

A successful request returns `201` with the saved row under `expense`. The API accepts positive amounts with up to two decimal places. A category that does not match the type, such as `Salary` on an expense, returns `400`.

</details>

<details>
<summary><strong>Routes and access</strong> &nbsp;·&nbsp; Accounts, transactions, payments and reports</summary>

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup` · `/api/auth/login` | Create an account or sign in |
| `GET` | `/api/auth/me` | Load the signed-in account |
| `POST` | `/api/auth/logout` | Clear the legacy cookie. The client removes its JWT. |
| `POST` | `/password/forgotpassword` · `/password/resetpassword` | Request a link or submit a new password |
| `POST` | `/api/ai/analyze` | Request a category suggestion |
| `GET` | `/api/expenses?page=1&size=10` | Read the account’s history |
| `GET` | `/api/expenses?view=totals` | Read all-time totals and daily groups |
| `POST` | `/api/expenses` | Add income or an expense |
| `PUT` · `DELETE` | `/api/expenses/:id` | Replace or remove an owned entry |
| `POST` | `/api/payments/orders` | Create a sandbox checkout |
| `POST` | `/api/payments/orders/:orderId/verify` | Verify an owned order |
| `POST` | `/api/payments/webhook` | Receive a signed Cashfree event |
| `GET` | `/api/premium/leaderboard` | Search premium rankings using `q` and `after` |
| `GET` | `/api/expenses?view=report` | Read a page of a premium report |
| `POST` | `/api/reports/download` | Generate a premium CSV download link |

For the sample week, send `{"start":"2026-12-21","end":"2026-12-27"}` to the download route. Both dates are inclusive. Send `{}` for all time. The response includes `fileName`, `downloadUrl`, `expiresIn` and `totalTransactions`.

The [download controller](backend/src/controllers/reportController.js) returns `400` for an invalid range, `404` for an empty period and `401` with code `PREMIUM_REQUIRED` for a signed-in free account.

</details>

## Checks

Run both commands from the repository root.

```sh
npm test --prefix backend
npm run build --prefix frontend
```

The [password tests](backend/test/password.test.js) check that identical passwords get different salted hashes, wrong passwords fail and spaces are preserved. The frontend build compiles the React app for production.

**Manual balance check** · On an empty account, record ₹8,500 of freelance income and the ₹180 meal. Refresh and confirm a balance of **₹8,320**. Delete the meal and confirm the balance returns to **₹8,500**.

---

Built by [Nikhilesh Ande](https://github.com/nanidirector) &nbsp;·&nbsp; [Back to product tour](#product-tour)
