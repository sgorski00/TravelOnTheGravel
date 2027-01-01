package pl.cwup.travelonthegravel.admin.dto.response;

import java.time.Instant;
import pl.cwup.travelonthegravel.common.model.Role;
import pl.cwup.travelonthegravel.user.model.User;

public record AdminUserDetailResponse(
        Long id,
        String email,
        String username,
        Role role,
        boolean blocked,
        boolean isPublic,
        Instant createdAt,
        long tripCount) {

    public static AdminUserDetailResponse from(User user, long tripCount) {
        return new AdminUserDetailResponse(
                user.getId(),
                user.getEmail(),
                user.getUsername(),
                user.getRole(),
                user.isBlocked(),
                user.isPublic(),
                user.getCreatedAt(),
                tripCount);
    }
}
