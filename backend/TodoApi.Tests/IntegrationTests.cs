using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using TodoApi.Data;
using TodoApi.DTOs;

namespace TodoApi.Tests;

/// <summary>
/// Custom WebApplicationFactory that replaces the SQLite DB with an in-memory EF Core database.
/// Each factory instance gets a unique DB name for test isolation.
/// </summary>
public class TodoApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = Guid.NewGuid().ToString();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureServices(services =>
        {
            // Remove ALL descriptors related to AppDbContext and its options
            // to prevent the "two providers registered" conflict
            var descriptorsToRemove = services
                .Where(d =>
                    d.ServiceType == typeof(DbContextOptions<AppDbContext>) ||
                    d.ServiceType == typeof(DbContextOptions) ||
                    d.ServiceType == typeof(AppDbContext) ||
                    (d.ServiceType.IsGenericType &&
                     d.ServiceType.GetGenericTypeDefinition() == typeof(IDbContextOptionsConfiguration<>) &&
                     d.ServiceType.GenericTypeArguments[0] == typeof(AppDbContext)))
                .ToList();

            foreach (var d in descriptorsToRemove)
                services.Remove(d);

            // Register in-memory database
            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_dbName));
        });
    }
}

/// <summary>
/// Integration tests covering the full request/response cycle.
/// Requirements: 3.2, 4.2, 5.2, 6.2
/// </summary>
public class IntegrationTests : IClassFixture<TodoApiFactory>
{
    private readonly HttpClient _client;
    private readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web);

    public IntegrationTests(TodoApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private async Task<string> RegisterAndLoginAsync(string username, string password)
    {
        await _client.PostAsJsonAsync("/api/auth/register",
            new { username, password });

        var resp = await _client.PostAsJsonAsync("/api/auth/login",
            new { username, password });

        resp.EnsureSuccessStatusCode();
        var body = await resp.Content.ReadFromJsonAsync<LoginResponse>(_json);
        return body!.Token;
    }

    private HttpClient AuthorizedClient(string token)
    {
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", token);
        return _client;
    }

    // ── 1. Register a user → 200 OK ──────────────────────────────────────────

    [Fact]
    public async Task Register_ValidCredentials_Returns200()
    {
        var resp = await _client.PostAsJsonAsync("/api/auth/register",
            new { username = "user_reg1", password = "Password1!" });

        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    // ── 2. Login with valid credentials → 200 OK with JWT token ─────────────

    [Fact]
    public async Task Login_ValidCredentials_Returns200WithToken()
    {
        await _client.PostAsJsonAsync("/api/auth/register",
            new { username = "user_login1", password = "Password1!" });

        var resp = await _client.PostAsJsonAsync("/api/auth/login",
            new { username = "user_login1", password = "Password1!" });

        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        var body = await resp.Content.ReadFromJsonAsync<LoginResponse>(_json);
        Assert.NotNull(body);
        Assert.False(string.IsNullOrWhiteSpace(body.Token));
    }

    // ── 3. Login with invalid credentials → 401 ─────────────────────────────

    [Fact]
    public async Task Login_InvalidCredentials_Returns401()
    {
        var resp = await _client.PostAsJsonAsync("/api/auth/login",
            new { username = "nobody", password = "wrongpassword" });

        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }

    // ── 4. Create a todo (authenticated) → 201 with todo item ───────────────

    [Fact]
    public async Task CreateTodo_Authenticated_Returns201WithItem()
    {
        var token = await RegisterAndLoginAsync("user_create1", "Password1!");
        AuthorizedClient(token);

        var resp = await _client.PostAsJsonAsync("/api/todos",
            new { title = "Buy groceries", description = "Milk and eggs" });

        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

        var item = await resp.Content.ReadFromJsonAsync<TodoItemDto>(_json);
        Assert.NotNull(item);
        Assert.Equal("Buy groceries", item.Title);
        Assert.Equal("Milk and eggs", item.Description);
        Assert.Equal("Pending", item.Status);
    }

    // ── 5. Create a todo without title → 400 ────────────────────────────────

    [Fact]
    public async Task CreateTodo_MissingTitle_Returns400()
    {
        var token = await RegisterAndLoginAsync("user_create2", "Password1!");
        AuthorizedClient(token);

        var resp = await _client.PostAsJsonAsync("/api/todos",
            new { title = "", description = "No title here" });

        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    // ── 6. List todos → 200, returns only the authenticated user's todos ─────

    [Fact]
    public async Task ListTodos_ReturnsOnlyOwnTodos()
    {
        // User A creates two todos
        var tokenA = await RegisterAndLoginAsync("user_listA", "Password1!");
        AuthorizedClient(tokenA);
        await _client.PostAsJsonAsync("/api/todos", new { title = "A-Todo-1" });
        await _client.PostAsJsonAsync("/api/todos", new { title = "A-Todo-2" });

        // User B creates one todo
        var tokenB = await RegisterAndLoginAsync("user_listB", "Password1!");
        AuthorizedClient(tokenB);
        await _client.PostAsJsonAsync("/api/todos", new { title = "B-Todo-1" });

        // User A lists — should see exactly 2 items, none from B
        AuthorizedClient(tokenA);
        var resp = await _client.GetAsync("/api/todos");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);

        var items = await resp.Content.ReadFromJsonAsync<TodoItemDto[]>(_json);
        Assert.NotNull(items);
        Assert.Equal(2, items.Length);
        Assert.All(items, i => Assert.StartsWith("A-Todo", i.Title));
    }

    // ── 7. Update a todo → 200 with updated fields ───────────────────────────

    [Fact]
    public async Task UpdateTodo_ValidRequest_Returns200WithUpdatedFields()
    {
        var token = await RegisterAndLoginAsync("user_update1", "Password1!");
        AuthorizedClient(token);

        var createResp = await _client.PostAsJsonAsync("/api/todos",
            new { title = "Original title" });
        var created = await createResp.Content.ReadFromJsonAsync<TodoItemDto>(_json);
        Assert.NotNull(created);

        var updateResp = await _client.PutAsJsonAsync($"/api/todos/{created.Id}",
            new { title = "Updated title", status = "InProgress" });

        Assert.Equal(HttpStatusCode.OK, updateResp.StatusCode);

        var updated = await updateResp.Content.ReadFromJsonAsync<TodoItemDto>(_json);
        Assert.NotNull(updated);
        Assert.Equal("Updated title", updated.Title);
        Assert.Equal("InProgress", updated.Status);
    }

    // ── 8. Update another user's todo → 403 ─────────────────────────────────

    [Fact]
    public async Task UpdateTodo_OtherUsersTodo_Returns403()
    {
        // User A creates a todo
        var tokenA = await RegisterAndLoginAsync("user_updateA", "Password1!");
        AuthorizedClient(tokenA);
        var createResp = await _client.PostAsJsonAsync("/api/todos",
            new { title = "A's todo" });
        var created = await createResp.Content.ReadFromJsonAsync<TodoItemDto>(_json);
        Assert.NotNull(created);

        // User B tries to update it
        var tokenB = await RegisterAndLoginAsync("user_updateB", "Password1!");
        AuthorizedClient(tokenB);
        var updateResp = await _client.PutAsJsonAsync($"/api/todos/{created.Id}",
            new { title = "Hijacked" });

        Assert.Equal(HttpStatusCode.Forbidden, updateResp.StatusCode);
    }

    // ── 9. Delete a todo → 204 ───────────────────────────────────────────────

    [Fact]
    public async Task DeleteTodo_OwnTodo_Returns204()
    {
        var token = await RegisterAndLoginAsync("user_delete1", "Password1!");
        AuthorizedClient(token);

        var createResp = await _client.PostAsJsonAsync("/api/todos",
            new { title = "To be deleted" });
        var created = await createResp.Content.ReadFromJsonAsync<TodoItemDto>(_json);
        Assert.NotNull(created);

        var deleteResp = await _client.DeleteAsync($"/api/todos/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResp.StatusCode);
    }

    // ── 10. Delete non-existent todo → 404 ──────────────────────────────────

    [Fact]
    public async Task DeleteTodo_NonExistent_Returns404()
    {
        var token = await RegisterAndLoginAsync("user_delete2", "Password1!");
        AuthorizedClient(token);

        var fakeId = Guid.NewGuid();
        var resp = await _client.DeleteAsync($"/api/todos/{fakeId}");

        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
    }
}
