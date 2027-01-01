package pl.cwup.travelonthegravel.admin.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static pl.cwup.travelonthegravel.TestData.user;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pl.cwup.travelonthegravel.admin.repository.DashboardRepository;

@ExtendWith(MockitoExtension.class)
final class AdminStatsServiceTest {

    @Mock
    private DashboardRepository dashboardRepository;

    @InjectMocks
    private AdminStatsService adminStatsService;

    @Test
    void aggregatesCountsAndRecentUsers() {
        when(dashboardRepository.countUsers()).thenReturn(5L);
        when(dashboardRepository.countTrips()).thenReturn(8L);
        when(dashboardRepository.countPoints()).thenReturn(42L);
        when(dashboardRepository.countVisitedCountries()).thenReturn(3L);
        when(dashboardRepository.findTop10ByOrderByCreatedAtDesc())
                .thenReturn(List.of(user("jan@example.com", "jan"), user("anna@example.com", "anna")));

        final var stats = adminStatsService.getStats();

        assertThat(stats.users()).isEqualTo(5L);
        assertThat(stats.trips()).isEqualTo(8L);
        assertThat(stats.points()).isEqualTo(42L);
        assertThat(stats.countries()).isEqualTo(3L);
        assertThat(stats.recentUsers()).hasSize(2);
        assertThat(stats.recentUsers().getFirst().username()).isEqualTo("jan");
    }

    @Test
    void emptyDatabaseYieldsZerosAndEmptyList() {
        when(dashboardRepository.countUsers()).thenReturn(0L);
        when(dashboardRepository.countTrips()).thenReturn(0L);
        when(dashboardRepository.countPoints()).thenReturn(0L);
        when(dashboardRepository.countVisitedCountries()).thenReturn(0L);
        when(dashboardRepository.findTop10ByOrderByCreatedAtDesc()).thenReturn(List.of());

        final var stats = adminStatsService.getStats();

        assertThat(stats.users()).isZero();
        assertThat(stats.trips()).isZero();
        assertThat(stats.points()).isZero();
        assertThat(stats.countries()).isZero();
        assertThat(stats.recentUsers()).isEmpty();
    }
}
