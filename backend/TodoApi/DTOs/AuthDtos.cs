namespace TodoApi.DTOs;

public record RegisterRequest(string Username, string Password);
public record RegisterResponse(string Message);

public record LoginRequest(string Username, string Password);
public record LoginResponse(string Token, DateTime ExpiresAt);
