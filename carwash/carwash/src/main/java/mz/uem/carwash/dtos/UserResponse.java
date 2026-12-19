package mz.uem.carwash.dtos;

import mz.uem.carwash.models.User;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String nome,
        String email,
        String telefone,
        String avatarUrl,
        List<String> roles,
        boolean ativo,
        LocalDateTime dataRegisto) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getNome(),
                user.getEmail(),
                user.getTelefone(),
                user.getAvatarUrl(),
                user.getRoles().stream().map(Enum::name).toList(),
                user.isAtivo(),
                user.getDataRegisto());
    }
}