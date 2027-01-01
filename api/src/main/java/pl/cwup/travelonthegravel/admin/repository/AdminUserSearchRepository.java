package pl.cwup.travelonthegravel.admin.repository;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import pl.cwup.travelonthegravel.user.model.User;

public interface AdminUserSearchRepository extends Repository<User, Long> {

    @Query(
            value = "select u from User u where :q = '' "
                    + "or lower(u.username) like lower(concat('%', :q, '%')) "
                    + "or lower(u.email) like lower(concat('%', :q, '%'))",
            countQuery = "select count(u) from User u where :q = '' "
                    + "or lower(u.username) like lower(concat('%', :q, '%')) "
                    + "or lower(u.email) like lower(concat('%', :q, '%'))")
    Page<User> search(@Param("q") String q, Pageable pageable);

    Optional<User> findById(Long id);

    @Query("select count(t) from Trip t where t.user.id = :userId")
    long countTripsByUserId(@Param("userId") Long userId);
}
