package pl.cwup.travelonthegravel.admin.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pl.cwup.travelonthegravel.admin.dto.response.AdminTripDetailResponse;
import pl.cwup.travelonthegravel.admin.dto.response.AdminTripResponse;
import pl.cwup.travelonthegravel.admin.service.AdminTripService;

@Tag(name = "Panel admina", description = "Przegląd i moderacja podróży")
@RestController
@RequestMapping("/api/admin/trips")
@RequiredArgsConstructor
public class AdminTripController {

    private final AdminTripService adminTripService;

    @Operation(
            summary = "Lista podróży",
            description = "Wszystkie podróże; filtry po widoczności właściciela i użytkowniku; tylko ADMIN.")
    @ApiResponse(responseCode = "200", description = "Strona podróży")
    @GetMapping
    public Page<AdminTripResponse> list(
            @RequestParam(required = false) Boolean isPublic,
            @RequestParam(required = false) Long userId,
            @ParameterObject @PageableDefault(size = 20, sort = "startDate", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return adminTripService.list(isPublic, userId, pageable);
    }

    @Operation(summary = "Szczegóły podróży", description = "Punkty i odcinki; tylko ADMIN.")
    @ApiResponse(responseCode = "200", description = "Szczegóły")
    @ApiResponse(responseCode = "404", description = "Nie ma takiej podróży")
    @GetMapping("/{id}")
    public AdminTripDetailResponse detail(@PathVariable Long id) {
        return adminTripService.detail(id);
    }

    @Operation(summary = "Usunięcie podróży", description = "Usuwa też punkty i odcinki; tylko ADMIN.")
    @ApiResponse(responseCode = "204", description = "Podróż usunięta")
    @ApiResponse(responseCode = "404", description = "Nie ma takiej podróży")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        adminTripService.delete(id);
    }
}
