package pl.cwup.travelonthegravel.admin.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pl.cwup.travelonthegravel.admin.dto.response.AdminStatsResponse;
import pl.cwup.travelonthegravel.admin.service.AdminStatsService;

@Tag(name = "Panel admina", description = "Statystyki dashboardu")
@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminStatsController {

    private final AdminStatsService adminStatsService;

    @Operation(summary = "Statystyki systemu", description = "Liczby i ostatnio zarejestrowani; tylko ADMIN.")
    @ApiResponse(responseCode = "200", description = "Statystyki")
    @ApiResponse(responseCode = "401", description = "Brak lub zły token")
    @ApiResponse(responseCode = "403", description = "Brak roli ADMIN")
    @GetMapping
    public AdminStatsResponse stats() {
        return adminStatsService.getStats();
    }
}
