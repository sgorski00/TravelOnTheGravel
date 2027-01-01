package pl.cwup.travelonthegravel.admin.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.cwup.travelonthegravel.admin.dto.response.AdminMeResponse;
import pl.cwup.travelonthegravel.common.security.AuthenticatedUser;

@Tag(name = "Panel admina", description = "Dane zalogowanego administratora")
@RestController
@RequestMapping("/api/admin/me")
public class AdminMeController {

    @Operation(summary = "Zalogowany administrator", description = "Zwraca nazwę i rolę; dostęp tylko dla ADMIN.")
    @ApiResponse(responseCode = "200", description = "Dane administratora")
    @ApiResponse(responseCode = "401", description = "Brak lub zły token")
    @ApiResponse(responseCode = "403", description = "Brak roli ADMIN")
    @GetMapping
    public AdminMeResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return AdminMeResponse.from(user);
    }
}
