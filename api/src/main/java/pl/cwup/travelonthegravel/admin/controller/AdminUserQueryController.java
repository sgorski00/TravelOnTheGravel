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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pl.cwup.travelonthegravel.admin.dto.response.AdminUserDetailResponse;
import pl.cwup.travelonthegravel.admin.dto.response.AdminUserResponse;
import pl.cwup.travelonthegravel.admin.service.AdminUserQueryService;

@Tag(name = "Panel admina", description = "Lista i szczegóły użytkowników")
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserQueryController {

    private final AdminUserQueryService adminUserQueryService;

    @Operation(summary = "Lista użytkowników", description = "Paginacja, wyszukiwanie po nazwie/e-mailu; tylko ADMIN.")
    @ApiResponse(responseCode = "200", description = "Strona użytkowników")
    @GetMapping
    public Page<AdminUserResponse> list(
            @RequestParam(defaultValue = "") String q,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {
        return adminUserQueryService.list(q, pageable);
    }

    @Operation(summary = "Szczegóły użytkownika", description = "Dane konta i liczba podróży; tylko ADMIN.")
    @ApiResponse(responseCode = "200", description = "Szczegóły")
    @ApiResponse(responseCode = "404", description = "Nie ma takiego użytkownika")
    @GetMapping("/{id}")
    public AdminUserDetailResponse detail(@PathVariable Long id) {
        return adminUserQueryService.detail(id);
    }
}
