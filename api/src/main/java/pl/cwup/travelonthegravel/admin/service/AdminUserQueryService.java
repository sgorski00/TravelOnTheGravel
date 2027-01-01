package pl.cwup.travelonthegravel.admin.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.cwup.travelonthegravel.admin.dto.response.AdminUserDetailResponse;
import pl.cwup.travelonthegravel.admin.dto.response.AdminUserResponse;
import pl.cwup.travelonthegravel.admin.repository.AdminUserSearchRepository;
import pl.cwup.travelonthegravel.common.exception.NotFoundException;

@Service
@RequiredArgsConstructor
public class AdminUserQueryService {

    private final AdminUserSearchRepository adminUserSearchRepository;

    @Transactional(readOnly = true)
    public Page<AdminUserResponse> list(String q, Pageable pageable) {
        return adminUserSearchRepository.search(q, pageable).map(AdminUserResponse::from);
    }

    @Transactional(readOnly = true)
    public AdminUserDetailResponse detail(Long id) {
        final var user = adminUserSearchRepository
                .findById(id)
                .orElseThrow(() -> new NotFoundException("Nie znaleziono użytkownika"));
        return AdminUserDetailResponse.from(user, adminUserSearchRepository.countTripsByUserId(id));
    }
}
