package pl.cwup.travelonthegravel.admin.dto.response;

import pl.cwup.travelonthegravel.common.model.Role;
import pl.cwup.travelonthegravel.common.security.AuthenticatedUser;

public record AdminMeResponse(String username, Role role) {

    public static AdminMeResponse from(AuthenticatedUser user) {
        return new AdminMeResponse(user.username(), user.role());
    }
}
