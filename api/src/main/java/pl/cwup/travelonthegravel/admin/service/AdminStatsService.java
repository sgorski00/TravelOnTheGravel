package pl.cwup.travelonthegravel.admin.service;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.cwup.travelonthegravel.admin.dto.response.AdminStatsResponse;
import pl.cwup.travelonthegravel.admin.dto.response.AdminUserResponse;
import pl.cwup.travelonthegravel.admin.repository.DashboardRepository;

@Service
@RequiredArgsConstructor
public class AdminStatsService {

    private final DashboardRepository dashboardRepository;

    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        final List<AdminUserResponse> recentUsers = dashboardRepository.findTop10ByOrderByCreatedAtDesc().stream()
                .map(AdminUserResponse::from)
                .toList();
        return new AdminStatsResponse(
                dashboardRepository.countUsers(),
                dashboardRepository.countTrips(),
                dashboardRepository.countPoints(),
                dashboardRepository.countVisitedCountries(),
                recentUsers);
    }
}
