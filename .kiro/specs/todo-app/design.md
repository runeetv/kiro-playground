# Design Document: Todo App

## Overview

A full-stack todo application with an Angular front-end and a .NET 10 Web API backend. Users register and authenticate via JWT; each user sees only their own todo items. The app persists data in SQLite via EF Core. Overdue items are visually highlighted in the UI.

### Key Design Decisions

- **JWT in localStorage** — simple for an SPA; acceptable risk for this scope.
- **EF Core migrations** — schema is managed via code-first migrations applied at startup.
- **bcrypt via BCrypt.Net-Next** — industry-standard password hashing for .NET.

---

## Architecture

```mermaid
graph TD
    subgraph Browser
        A[Angular SPA]
    end

    subgraph .NET 10 Web API
        B[AuthController]
        C[TodosController]
        D[AuthService]
        E[TodoService]
        F[EF Core DbContext]
    end

    subgraph Storage
        G[(SQLite)]
    end

    A -- HTTP + JWT --> B
    A -- HTTP + JWT --> C
    B --> D
    C --> E
    D --> F
    E --> F
    F --> G
```

**Request flow for a todo create:**
1. Angular sends `POST /api/todos` with `Authorization: Bearer <jwt>`.
2. `TodosController` validates the JWT via ASP.NET Core middleware.
3. `TodoService` persists the item in SQLite.
4. Controller returns `201 Created`.

---

## Components and Interfaces

### Backend

#### AuthController — `POST /api/auth/register`, `POST /api/auth/login`

```csharp
// POST /api/auth/register
RegisterRequest  { Username: string, Password: string }
RegisterResponse { Message: string }

// POST /api/auth/login
LoginRequest  { Username: string, Password: string }
LoginResponse { Token: string, ExpiresAt: DateTime }
```

#### TodosController — `/api/todos`

```
GET    /api/todos              → TodoItemDto[]
POST   /api/todos              → TodoItemDto (201)
PUT    /api/todos/{id}         → TodoItemDto
DELETE /api/todos/{id}         → 204 No Content
```

```csharp
TodoItemDto {
    Id:          Guid
    Title:       string
    Description: string?
    Status:      string      // "Pending" | "InProgress" | "Completed"
    DueDate:     DateTime?
    CreatedAt:   DateTime
}

CreateTodoRequest  { Title: string, Description: string?, DueDate: DateTime? }
UpdateTodoRequest  { Title: string?, Description: string?, DueDate: DateTime?, Status: string? }
```

#### AuthService

```csharp
interface IAuthService {
    Task<User> RegisterAsync(string username, string password);
    Task<string> LoginAsync(string username, string password); // returns JWT
}
```

#### TodoService

```csharp
interface ITodoService {
    Task<IEnumerable<TodoItem>> GetByUserAsync(Guid userId);
    Task<TodoItem> CreateAsync(Guid userId, CreateTodoRequest req);
    Task<TodoItem> UpdateAsync(Guid userId, Guid id, UpdateTodoRequest req);
    Task DeleteAsync(Guid userId, Guid id);
}
```

### Frontend (Angular)

| Module / Component | Responsibility |
|---|---|
| `AuthModule` | Login and registration pages, JWT storage |
| `TodoModule` | Todo list, create/edit form, delete confirmation |
| `AuthService` | Stores JWT in `localStorage`, attaches `Authorization` header via `HttpInterceptor` |
| `TodoService` | Wraps API calls for CRUD operations |
| `AuthGuard` | Redirects unauthenticated users to `/login` |
| `OverduePipe` | Returns `true` if `dueDate < today && status !== 'Completed'` |

**Routing:**
```
/login        → LoginComponent
/register     → RegisterComponent
/todos        → TodoListComponent  (guarded)
```

---

## Data Models

### SQLite Schema (EF Core Code-First)

```csharp
public class User {
    public Guid   Id           { get; set; }
    public string Username     { get; set; } = "";   // unique index
    public string PasswordHash { get; set; } = "";
    public DateTime CreatedAt  { get; set; }

    public ICollection<TodoItem> TodoItems { get; set; } = [];
}

public class TodoItem {
    public Guid      Id          { get; set; }
    public string    Title       { get; set; } = "";
    public string?   Description { get; set; }
    public TodoStatus Status     { get; set; } = TodoStatus.Pending;
    public DateTime? DueDate     { get; set; }
    public DateTime  CreatedAt   { get; set; }

    public Guid  UserId { get; set; }
    public User  User   { get; set; } = null!;
}

public enum TodoStatus { Pending, InProgress, Completed }
```

**Indexes:**
- `User.Username` — unique
- `TodoItem.UserId` — for efficient per-user queries
- `TodoItem.CreatedAt` — for ordering

### JWT Claims

| Claim | Value |
|---|---|
| `sub` | `User.Id` (Guid string) |
| `unique_name` | `User.Username` |
| `exp` | `now + 24h` |

---

## Correctness Properties

### Property 1: Password is stored as a bcrypt hash

*For any* valid username and password submitted to registration, the stored credential in the SQLite_Store SHALL be a valid bcrypt hash of that password — never the plaintext value.

**Validates: Requirements 1.1**

---

### Property 2: Minimum password length is enforced for all short passwords

*For any* password string whose length is strictly less than 8 characters, the registration endpoint SHALL reject the request with a 400 Bad Request response.

**Validates: Requirements 1.4**

---

### Property 3: JWT subject matches the registered user's identifier

*For any* valid (username, password) pair that has been registered, logging in SHALL return a JWT whose `sub` claim equals the User's stored identifier and whose `exp` claim is approximately 24 hours from the time of issuance.

**Validates: Requirements 2.1**

---

### Property 4: Todo list is scoped to the authenticated user

*For any* two distinct users each with their own set of todo items, the list returned by `GET /api/todos` for user A SHALL contain exactly the items owned by user A — no items belonging to user B — ordered by creation date descending.

**Validates: Requirements 2.3, 4.2**

---

### Property 5: Create persists all fields with default Pending status

*For any* valid create request containing a title, optional description, and optional due date, the API SHALL persist a TodoItem whose stored fields exactly match the request inputs and whose Status is `Pending`.

**Validates: Requirements 3.2, 8.3**

---

### Property 6: Todo item rendering includes all required fields

*For any* TodoItemDto with a title, status, and optionally a due date and description, the rendered UI component SHALL display the title and status, and SHALL display the due date and description when they are present.

**Validates: Requirements 4.3**

---

### Property 7: Overdue detection is correct for all (dueDate, status) combinations

*For any* todo item, the overdue indicator SHALL be applied if and only if the item's due date is strictly before the current date AND the item's status is not `Completed`.

**Validates: Requirements 4.4**

---

### Property 8: Update persists changed fields

*For any* valid update request targeting an existing todo item owned by the authenticated user, the API SHALL persist the updated fields so that a subsequent read of that item reflects the new values.

**Validates: Requirements 5.2, 8.3**

---

### Property 9: Cross-user ownership is enforced for write operations

*For any* two distinct users A and B, any attempt by user A to update or delete a todo item owned by user B SHALL be rejected with a 403 Forbidden response, and the item SHALL remain unchanged in the SQLite_Store.

**Validates: Requirements 5.4, 6.4**

---

### Property 10: Deleted item is no longer retrievable

*For any* todo item that exists in the SQLite_Store, after a successful delete request by its owner, that item SHALL no longer appear in the owner's todo list.

**Validates: Requirements 6.2, 8.3**

---

### Property 11: Status filter returns only matching items

*For any* status filter value applied to a list of todo items, every item displayed by the UI SHALL have a status equal to the selected filter value, and no item with a different status SHALL be shown.

**Validates: Requirements 7.1**

---

### Property 12: Search filter returns only title-matching items (case-insensitive)

*For any* search term applied to a list of todo items, every item displayed by the UI SHALL have a title that contains the search term as a case-insensitive substring, and no non-matching item SHALL be shown.

**Validates: Requirements 7.2**

---

### Property 13: Clearing filters restores the full list

*For any* todo list with any combination of active status filter and search term, clearing both the filter and the search term SHALL restore the displayed list to the complete set of the authenticated user's todo items.

**Validates: Requirements 7.3**

---

## Error Handling

### API Error Responses

| Scenario | HTTP Status | Response Body |
|---|---|---|
| Missing title on create/update | 400 | `{ "error": "Title is required." }` |
| Missing username or password on register | 400 | `{ "error": "Username and password are required." }` |
| Password shorter than 8 chars | 400 | `{ "error": "Password must be at least 8 characters." }` |
| Duplicate username on register | 409 | `{ "error": "Username already exists." }` |
| Invalid credentials on login | 401 | `{ "error": "Invalid username or password." }` |
| Missing or invalid JWT | 401 | `{ "error": "Unauthorized." }` |
| Todo not found | 404 | `{ "error": "Todo item not found." }` |
| Todo owned by another user | 403 | `{ "error": "Forbidden." }` |

### Frontend Error Handling

- HTTP errors from the API are caught in Angular services and surfaced via a shared `NotificationService` (toast/snackbar).
- Auth errors (401) trigger automatic logout and redirect to `/login` via the `HttpInterceptor`.

---

## Testing Strategy

### Backend (.NET)

**Unit Tests (xUnit)**
- `AuthService`: registration validation (missing fields, duplicate username, short password), login (valid credentials, invalid credentials), JWT claims.
- `TodoService`: create/update/delete with mocked `DbContext`; ownership enforcement (403 cases); 404 on missing item.

**Property-Based Tests (CsCheck)**

Library: **CsCheck** (C# property-based testing library).
Each property test runs a minimum of **100 iterations**.
Tag format: `// Feature: todo-app, Property {N}: {property_text}`

Properties to implement:
- Property 1: Password stored as bcrypt hash
- Property 2: Minimum password length enforcement
- Property 3: JWT subject matches user identifier
- Property 4: Todo list scoped to authenticated user
- Property 5: Create persists all fields with Pending status
- Property 7: Overdue detection correctness
- Property 8: Update persists changed fields
- Property 9: Cross-user ownership enforcement
- Property 10: Deleted item not retrievable

**Integration Tests (xUnit + WebApplicationFactory)**
- Full request/response cycle against an in-memory SQLite database.
- Cover: registration → login → create → list → update → delete flow.

### Frontend (Angular)

**Unit Tests (Jest + Angular Testing Library)**
- `OverduePipe`: property-based via `fast-check` — Property 7.
- `AuthService`: JWT storage, logout clears storage.
- `TodoService`: HTTP calls include Authorization header.
- Filter/search logic: Properties 11, 12, 13 via `fast-check`.
- Component rendering: Property 6 (todo item fields displayed).

**Property-Based Tests (fast-check)**

Library: **fast-check** (TypeScript/JavaScript property-based testing).
Minimum **100 iterations** per property test.
Tag format: `// Feature: todo-app, Property {N}: {property_text}`

Properties to implement:
- Property 6: Todo item rendering includes all required fields
- Property 7: Overdue detection (OverduePipe)
- Property 11: Status filter correctness
- Property 12: Search filter correctness (case-insensitive)
- Property 13: Clearing filters restores full list

**E2E Tests (Playwright)**
- Happy path: register → login → create todo → verify in list → update → delete.
- Overdue highlighting: create todo with past due date, verify CSS class applied.
