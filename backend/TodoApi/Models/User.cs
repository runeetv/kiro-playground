namespace TodoApi.Models;

public class User
{
    public Guid Id { get; set; }
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public DateTime CreatedAt { get; set; }

    public ICollection<TodoItem> TodoItems { get; set; } = [];
}
