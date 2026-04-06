namespace TodoApi.DTOs;

public record TodoItemDto(
    Guid Id,
    string Title,
    string? Description,
    string Status,
    DateTime? DueDate,
    DateTime CreatedAt
);

public record CreateTodoRequest(string Title, string? Description, DateTime? DueDate);

public record UpdateTodoRequest(string? Title, string? Description, DateTime? DueDate, string? Status);
