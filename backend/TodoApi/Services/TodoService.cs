using Microsoft.EntityFrameworkCore;
using TodoApi.Data;
using TodoApi.DTOs;
using TodoApi.Models;

namespace TodoApi.Services;

public class TodoService(AppDbContext db) : ITodoService
{
    public async Task<IEnumerable<TodoItem>> GetByUserAsync(Guid userId)
    {
        return await db.TodoItems
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();
    }

    public async Task<TodoItem> CreateAsync(Guid userId, CreateTodoRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Title))
            throw new ArgumentException("Title is required.");

        var item = new TodoItem
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Title = req.Title,
            Description = req.Description,
            DueDate = req.DueDate,
            Status = TodoStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        db.TodoItems.Add(item);
        await db.SaveChangesAsync();

        return item;
    }

    public async Task<TodoItem> UpdateAsync(Guid userId, Guid id, UpdateTodoRequest req)
    {
        var item = await db.TodoItems.FindAsync(id)
            ?? throw new KeyNotFoundException("Todo item not found.");

        if (item.UserId != userId)
            throw new UnauthorizedAccessException("Forbidden.");

        if (req.Title is not null && string.IsNullOrWhiteSpace(req.Title))
            throw new ArgumentException("Title is required.");

        if (req.Title is not null)
            item.Title = req.Title;

        if (req.Description is not null)
            item.Description = req.Description;

        if (req.DueDate is not null)
            item.DueDate = req.DueDate;

        if (req.Status is not null && Enum.TryParse<TodoStatus>(req.Status, ignoreCase: true, out var parsedStatus))
            item.Status = parsedStatus;

        await db.SaveChangesAsync();

        return item;
    }

    public async Task DeleteAsync(Guid userId, Guid id)
    {
        var item = await db.TodoItems.FindAsync(id)
            ?? throw new KeyNotFoundException("Todo item not found.");

        if (item.UserId != userId)
            throw new UnauthorizedAccessException("Forbidden.");

        db.TodoItems.Remove(item);
        await db.SaveChangesAsync();
    }
}
