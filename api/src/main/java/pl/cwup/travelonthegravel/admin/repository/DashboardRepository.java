package pl.cwup.travelonthegravel.admin.repository;

import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import pl.cwup.travelonthegravel.user.model.User;

/**
 * Repozytorium tylko do odczytu na potrzeby dashboardu. Liczniki liczone zapytaniami JPQL
 * bezpośrednio na encjach, bez modyfikacji istniejących repozytoriów.
 */
public interface DashboardRepository extends Repository<User, Long> {

    @Query("select count(u) from User u")
    long countUsers();

    @Query("select count(t) from Trip t")
    long countTrips();

    @Query("select count(p) from Point p")
    long countPoints();

    @Query("select count(distinct p.countryCode) from Point p where p.countryCode is not null")
    long countVisitedCountries();

    List<User> findTop10ByOrderByCreatedAtDesc();
}
