# Requirements Document

## Introduction

A full-stack Todo application consisting of an Angular front-end and a .NET 10 Web API backend. The application supports multiple authenticated users — each user logs in and sees only their own todo items. The system provides a clean, responsive UI and a RESTful API that persists todo data in SQLite.

## Glossary

- **Todo_Item**: A unit of work with a title, optional description, status, optional due date, and an owner User.
- **API**: The .NET 10 Web API backend that exposes RESTful endpoints for managing Todo_Items.
- **UI**: The Angular front-end application that users interact with.
- **User**: An authenticated account with a unique username and password credential.
- **Auth_Service**: The backend service responsible for registering users, validating credentials, and issuing tokens.
- **JWT**: A JSON Web Token issued by the Auth_Service and used to authenticate API requests.
- **Status**: The current state of a Todo_Item — one of `Pending`, `In Progress`, or `Completed`.
- **Overdue**: A Todo_Item whose due date is earlier than the current date and whose Status is not `Completed`.
- **SQLite_Store**: The SQLite database used by the API to persist Users and Todo_Items.

---

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to register an account, so that I can log in and manage my own todo items.

#### Acceptance Criteria

1. WHEN a user submits a registration request with a username and password, THE Auth_Service SHALL create a new User record in the SQLite_Store with the password stored as a bcrypt hash.
2. IF the registration request is missing a username or password, THEN THE Auth_Service SHALL return a 400 Bad Request response with a descriptive error message.
3. IF the registration request contains a username that already exists, THEN THE Auth_Service SHALL return a 409 Conflict response with a descriptive error message.
4. THE Auth_Service SHALL enforce a minimum password length of 8 characters, returning a 400 Bad Request response if the requirement is not met.

---

### Requirement 2: User Authentication

**User Story:** As a registered user, I want to log in, so that I can access my todo items securely.

#### Acceptance Criteria

1. WHEN a user submits valid credentials, THE Auth_Service SHALL return a signed JWT with the User identifier as the subject and an expiry of 24 hours.
2. IF the submitted credentials do not match a registered User, THEN THE Auth_Service SHALL return a 401 Unauthorized response.
3. WHILE a request carries a valid JWT, THE API SHALL identify the requesting User from the token subject and scope all Todo_Item operations to that User.
4. IF a request to a protected endpoint is missing a JWT or carries an expired or invalid JWT, THEN THE API SHALL return a 401 Unauthorized response.
5. WHEN a user logs out, THE UI SHALL discard the stored JWT and redirect the user to the login page.

---

### Requirement 3: Create a Todo Item

**User Story:** As an authenticated user, I want to create a new todo item, so that I can track a task I need to complete.

#### Acceptance Criteria

1. WHEN an authenticated user submits a new todo item with a title, THE UI SHALL send a create request to the API including the JWT.
2. WHEN the API receives a valid create request, THE API SHALL persist the Todo_Item in the SQLite_Store with a unique identifier, the requesting User as owner, a title, an optional description, an optional due date, and a default Status of `Pending`.
3. IF the create request is missing a title, THEN THE API SHALL return a 400 Bad Request response with a descriptive error message.

---

### Requirement 4: View Todo Items

**User Story:** As an authenticated user, I want to view all my todo items, so that I can see what tasks I have.

#### Acceptance Criteria

1. WHEN the UI loads after login, THE UI SHALL request the list of Todo_Items from the API using the stored JWT.
2. WHEN the API receives a list request, THE API SHALL return only the Todo_Items owned by the authenticated User, ordered by creation date descending.
3. THE UI SHALL display each Todo_Item showing its title, status, due date (if set), and description (if set).
4. WHEN a Todo_Item is Overdue, THE UI SHALL apply a distinct visual highlight to that Todo_Item to indicate it is past its due date.
5. WHEN the todo list is empty, THE UI SHALL display a message indicating there are no todo items.

---

### Requirement 5: Update a Todo Item

**User Story:** As an authenticated user, I want to update a todo item's title, description, due date, or status, so that I can keep my tasks current.

#### Acceptance Criteria

1. WHEN a user submits an update for a Todo_Item, THE UI SHALL send an update request to the API with the Todo_Item identifier and the changed fields.
2. WHEN the API receives a valid update request, THE API SHALL persist the updated Todo_Item fields in the SQLite_Store.
3. IF the update request sets the title to an empty value, THEN THE API SHALL return a 400 Bad Request response with a descriptive error message.
4. IF the API receives an update request for a Todo_Item not owned by the authenticated User, THEN THE API SHALL return a 403 Forbidden response.

---

### Requirement 6: Delete a Todo Item

**User Story:** As an authenticated user, I want to delete a todo item, so that I can remove tasks I no longer need to track.

#### Acceptance Criteria

1. WHEN a user confirms deletion of a Todo_Item, THE UI SHALL send a delete request to the API with the Todo_Item identifier.
2. WHEN the API receives a valid delete request, THE API SHALL remove the Todo_Item from the SQLite_Store.
3. IF the API receives a delete request for a Todo_Item identifier that does not exist, THEN THE API SHALL return a 404 Not Found response.
4. IF the API receives a delete request for a Todo_Item not owned by the authenticated User, THEN THE API SHALL return a 403 Forbidden response.

---

### Requirement 7: Filter and Search Todo Items

**User Story:** As an authenticated user, I want to filter and search my todo items, so that I can quickly find specific tasks.

#### Acceptance Criteria

1. WHEN a user selects a Status filter, THE UI SHALL display only the authenticated User's Todo_Items matching the selected Status.
2. WHEN a user enters a search term, THE UI SHALL display only the authenticated User's Todo_Items whose title contains the search term (case-insensitive).
3. WHEN a user clears the search term and filter, THE UI SHALL display all Todo_Items belonging to the authenticated User.

---

### Requirement 8: Data Persistence

**User Story:** As a user, I want my todo items to be saved between sessions, so that I do not lose my work.

#### Acceptance Criteria

1. THE API SHALL use the SQLite_Store as the sole persistence mechanism for all User and Todo_Item data.
2. WHEN the API starts, THE API SHALL apply any pending SQLite_Store schema migrations before accepting requests.
3. WHEN a Todo_Item is created, updated, or deleted, THE API SHALL commit the change to the SQLite_Store before returning a response to the UI.
