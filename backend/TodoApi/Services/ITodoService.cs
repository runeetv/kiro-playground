using TodoApi.DTOs;
using TodoApi.Models;

namespace TodoApi.Services;

public interface ITodoService
{
    Task<IEnumerable<TodoItem>> GetByUserAsync(Guid userId);
    Task<TodoItem> CreateAsync(Guid userId, CreateTodoRequest req);
    Task<TodoItem> UpdateAsync(Guid userId, Guid id, UpdateTodoRequest req);
    Task DeleteAsync(Guid userId, Guid id);
}
