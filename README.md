# Todo App

A full-stack todo application with an Angular front-end and a .NET 10 Web API backend. Supports multiple users with JWT authentication, per-user todo management, overdue highlighting, and client-side filtering/search.

## Quick Start (PowerShell)

The easiest way to run both servers at once:

```powershell
.\start.ps1
```

This opens two terminal windows — one for the backend, one for the frontend. Once both are running:

- Frontend: http://localhost:4200
- API: http://localhost:5000

Close the terminal windows to stop the servers.

> If you get a script execution error, run this first:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

---



| Tool | Version |
|---|---|
| .NET SDK | 10.0+ |
| Node.js | 18+ |
| npm | 9+ |
| Angular CLI | 17+ (`npm install -g @angular/cli`) |

---

## Project Structure

```
├── backend/
│   ├── TodoApi/          # .NET 10 Web API
│   └── TodoApi.Tests/    # xUnit integration tests
└── frontend/             # Angular SPA
```

---

## Backend Setup

### 1. Configure the JWT secret

Open `backend/TodoApi/appsettings.Development.json` and set your JWT key (at least 32 characters). A key is already provided for local development:

```json
"Jwt": {
  "Key": "T0d0App$Dev#Key!2026@Kiro^Secure&Random*Jwt"
}
```

> For production, set the key via environment variable: `Jwt__Key=your_secret`  
> Never commit a real production secret to source control.

### 2. Run the API

```bash
cd backend/TodoApi
dotnet run
```

The API starts at `http://localhost:5000` (or `https://localhost:5001`).

The SQLite database (`todo.db`) is created automatically and migrations are applied on first run.

### API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login and receive a JWT |
| GET | `/api/todos` | List your todos |
| POST | `/api/todos` | Create a todo |
| PUT | `/api/todos/{id}` | Update a todo |
| DELETE | `/api/todos/{id}` | Delete a todo |

---

## Frontend Setup

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Start the dev server

```bash
npm start
```

The app opens at `http://localhost:4200`. API calls are proxied to `http://localhost:5000` via `proxy.conf.json` — make sure the backend is running first.

### Available Routes

| Route | Description |
|---|---|
| `/register` | Create a new account |
| `/login` | Sign in |
| `/todos` | Your todo list (requires login) |

---

## Running Tests

### Backend integration tests

```bash
dotnet test backend/TodoApi.Tests
```

### Frontend unit + property-based tests

```bash
cd frontend
npm run test:run
```

---

## Notes

- Todos with a past due date that are not `Completed` are highlighted in red in the UI.
- Status filter and title search are applied client-side.
- Passwords must be at least 8 characters.
- JWT tokens expire after 24 hours — log in again to get a new token.
