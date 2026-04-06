# Implementation Plan: Todo App

## Overview

Incremental implementation of a full-stack todo application: .NET 10 Web API backend (SQLite via EF Core, JWT auth) and Angular front-end (todo CRUD, filtering, overdue highlighting). Each task builds on the previous, ending with full integration.

## Tasks

- [x] 1. Set up backend project structure and data models
  - Create .NET 10 Web API project with EF Core, SQLite, BCrypt.Net-Next, and CsCheck NuGet packages
  - Define `User`, `TodoItem`, and `TodoStatus` entities in `Models/`
  - Create `AppDbContext` with `DbSet<User>` and `DbSet<TodoItem>`, configure unique index on `User.Username`, index on `TodoItem.UserId` and `TodoItem.CreatedAt`
  - Add EF Core migration and configure startup to apply pending migrations before accepting requests
  - _Requirements: 8.1, 8.2_

- [x] 2. Implement authentication (register + login)
  - [x] 2.1 Implement `AuthService` with `RegisterAsync` and `LoginAsync`
    - Hash passwords with BCrypt.Net-Next; enforce minimum 8-character length; enforce unique username; return signed JWT (sub = User.Id, exp = now + 24h)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2_

  - [ ]* 2.2 Write property test for password stored as bcrypt hash (Property 1)
    - **Property 1: Password is stored as a bcrypt hash**
    - **Validates: Requirements 1.1**

  - [ ]* 2.3 Write property test for minimum password length enforcement (Property 2)
    - **Property 2: Minimum password length is enforced for all short passwords**
    - **Validates: Requirements 1.4**

  - [ ]* 2.4 Write property test for JWT subject matching user identifier (Property 3)
    - **Property 3: JWT subject matches the registered user's identifier**
    - **Validates: Requirements 2.1**

  - [x] 2.5 Implement `AuthController` with `POST /api/auth/register` and `POST /api/auth/login`
    - Wire `IAuthService`; return `RegisterResponse` or `LoginResponse`; map service exceptions to 400/401/409 responses per error table
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2_

  - [ ]* 2.6 Write unit tests for `AuthService` and `AuthController`
    - Test: missing fields → 400, duplicate username → 409, short password → 400, valid login → JWT, invalid login → 401
    - _Requirements: 1.2, 1.3, 1.4, 2.2_

- [x] 3. Implement todo CRUD (backend)
  - [x] 3.1 Implement `TodoService` with `GetByUserAsync`, `CreateAsync`, `UpdateAsync`, `DeleteAsync`
    - Scope all queries to `userId`; enforce ownership (403) and existence (404); commit to SQLite before returning; default status = `Pending` on create
    - _Requirements: 3.2, 3.3, 4.2, 5.2, 5.3, 5.4, 6.2, 6.3, 6.4, 8.3_

  - [ ]* 3.2 Write property test for todo list scoped to authenticated user (Property 4)
    - **Property 4: Todo list is scoped to the authenticated user**
    - **Validates: Requirements 2.3, 4.2**

  - [ ]* 3.3 Write property test for create persisting all fields with Pending status (Property 5)
    - **Property 5: Create persists all fields with default Pending status**
    - **Validates: Requirements 3.2, 8.3**

  - [ ]* 3.4 Write property test for update persisting changed fields (Property 8)
    - **Property 8: Update persists changed fields**
    - **Validates: Requirements 5.2, 8.3**

  - [ ]* 3.5 Write property test for cross-user ownership enforcement (Property 9)
    - **Property 9: Cross-user ownership is enforced for write operations**
    - **Validates: Requirements 5.4, 6.4**

  - [ ]* 3.6 Write property test for deleted item not retrievable (Property 10)
    - **Property 10: Deleted item is no longer retrievable**
    - **Validates: Requirements 6.2, 8.3**

  - [x] 3.7 Implement `TodosController` with `GET /api/todos`, `POST /api/todos`, `PUT /api/todos/{id}`, `DELETE /api/todos/{id}`
    - Require `[Authorize]`; extract `userId` from JWT `sub` claim; map `TodoItem` to `TodoItemDto`; return correct HTTP status codes
    - _Requirements: 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4_

  - [ ]* 3.8 Write unit tests for `TodoService` ownership and CRUD edge cases
    - Test: 403 on wrong user, 404 on missing item, empty title → 400, list ordering by createdAt desc
    - _Requirements: 3.3, 4.2, 5.3, 5.4, 6.3, 6.4_

- [x] 4. Backend checkpoint
  - Ensure all backend tests pass, ask the user if questions arise.

- [x] 5. Set up Angular project structure
  - Create Angular project with `AuthModule`, `TodoModule`, routing (`/login`, `/register`, `/todos`), `AuthGuard`, `HttpInterceptor` for JWT attachment, and `NotificationService` for toasts
  - Install `fast-check` and configure Jest
  - _Requirements: 2.3, 2.4, 2.5, 4.1_

- [x] 6. Implement Angular authentication
  - [x] 6.1 Implement `AuthService` (Angular) — store/retrieve JWT in `localStorage`, expose `login()`, `register()`, `logout()` methods
    - `logout()` clears `localStorage` and redirects to `/login`; `HttpInterceptor` attaches `Authorization: Bearer <token>` header; 401 responses trigger automatic logout
    - _Requirements: 2.3, 2.4, 2.5_

  - [x] 6.2 Implement `LoginComponent` and `RegisterComponent`
    - Forms with validation; call `AuthService`; redirect to `/todos` on success; display API error messages via `NotificationService`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2_

  - [ ]* 6.3 Write unit tests for `AuthService` JWT storage and logout
    - Test: JWT stored after login, localStorage cleared on logout, interceptor attaches header
    - _Requirements: 2.3, 2.5_

- [x] 7. Implement Angular todo list and CRUD
  - [x] 7.1 Implement `TodoService` (Angular) — wraps `GET`, `POST`, `PUT`, `DELETE /api/todos`
    - _Requirements: 3.1, 4.1, 5.1, 6.1_

  - [x] 7.2 Implement `OverduePipe` — returns `true` if `dueDate < today && status !== 'Completed'`
    - _Requirements: 4.4_

  - [ ]* 7.3 Write property test for overdue detection (Property 7)
    - **Property 7: Overdue detection is correct for all (dueDate, status) combinations**
    - **Validates: Requirements 4.4**

  - [x] 7.4 Implement `TodoListComponent` — display list, empty state message, overdue highlight via `OverduePipe`, delete confirmation
    - Apply distinct CSS class when `OverduePipe` returns `true`; show empty-state message when list is empty
    - _Requirements: 4.3, 4.4, 4.5, 6.1_

  - [ ]* 7.5 Write property test for todo item rendering including all required fields (Property 6)
    - **Property 6: Todo item rendering includes all required fields**
    - **Validates: Requirements 4.3**

  - [x] 7.6 Implement create/edit form component — fields: title (required), description, due date, status; call `TodoService` on submit
    - _Requirements: 3.1, 3.2, 3.3, 5.1, 5.2, 5.3_

- [x] 8. Implement Angular filter and search
  - [x] 8.1 Add status filter and search input to `TodoListComponent`; filter/search applied client-side against the loaded list
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 8.2 Write property test for status filter correctness (Property 11)
    - **Property 11: Status filter returns only matching items**
    - **Validates: Requirements 7.1**

  - [ ]* 8.3 Write property test for search filter correctness (Property 12)
    - **Property 12: Search filter returns only title-matching items (case-insensitive)**
    - **Validates: Requirements 7.2**

  - [ ]* 8.4 Write property test for clearing filters restoring full list (Property 13)
    - **Property 13: Clearing filters restores the full list**
    - **Validates: Requirements 7.3**

- [x] 9. Frontend checkpoint
  - Ensure all frontend tests pass, ask the user if questions arise.

- [x] 10. Integration and E2E tests
  - [x] 10.1 Write xUnit integration tests using `WebApplicationFactory` with in-memory SQLite
    - Cover full flow: register → login → create → list → update → delete
    - _Requirements: 3.2, 4.2, 5.2, 6.2_

  - [ ]* 10.2 Write Playwright E2E tests
    - Happy path: register → login → create todo → verify in list → update → delete
    - Overdue highlighting: create todo with past due date, verify CSS class applied
    - _Requirements: 4.4_

- [x] 11. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use CsCheck (backend) and fast-check (frontend), minimum 100 iterations each
- Each property test must include the comment: `// Feature: todo-app, Property {N}: {property_text}`
