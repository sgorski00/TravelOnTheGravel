package pl.cwup.travelonthegravel.admin.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pl.cwup.travelonthegravel.admin.service.AdminUserDeletionService;
import pl.cwup.travelonthegravel.common.security.AuthenticatedUser;

@Tag(name = "Admin: użytkownicy", description = "Usuwanie kont, tylko dla roli ADMIN")
@RestController
@RequestMapping("/api/admin/users/{id}")
@RequiredArgsConstructor
public class AdminUserDeletionController {

    private final AdminUserDeletionService adminUserDeletionService;

    @Operation(summary = "Usunięcie konta", description = "Trwale usuwa konto wraz z podróżami, punktami i odcinkami.")
    @ApiResponse(responseCode = "204", description = "Konto usunięte")
    @ApiResponse(responseCode = "400", description = "Próba usunięcia własnego konta (CANNOT_MODIFY_SELF)")
    @ApiResponse(responseCode = "403", description = "Brak roli ADMIN")
    @ApiResponse(responseCode = "404", description = "Nie ma takiego użytkownika")
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable Long id) {
        adminUserDeletionService.delete(admin.id(), id);
    }
}
