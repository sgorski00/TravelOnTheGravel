package pl.cwup.travelonthegravel.admin.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import pl.cwup.travelonthegravel.trip.model.Trip;

public interface AdminTripSearchRepository extends Repository<Trip, Long> {

    @Query(
            value = "select t from Trip t join fetch t.user u "
                    + "where (:isPublic is null or u.isPublic = :isPublic) "
                    + "and (:userId is null or u.id = :userId)",
            countQuery = "select count(t) from Trip t "
                    + "where (:isPublic is null or t.user.isPublic = :isPublic) "
                    + "and (:userId is null or t.user.id = :userId)")
    Page<Trip> search(@Param("isPublic") Boolean isPublic, @Param("userId") Long userId, Pageable pageable);
}
