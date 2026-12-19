package mz.uem.carwash.dtos;

public record AuthResponse(String token, UserResponse user) {
}