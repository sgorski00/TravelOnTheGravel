package pl.cwup.travelonthegravel.admin.service;

import static org.assertj.core.api.Assertions.assertThat;
import static pl.cwup.travelonthegravel.TestData.point;
import static pl.cwup.travelonthegravel.TestData.segment;
import static pl.cwup.travelonthegravel.TestData.trip;
import static pl.cwup.travelonthegravel.TestData.user;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import pl.cwup.travelonthegravel.TestcontainersConfiguration;
import pl.cwup.travelonthegravel.trip.model.Point;
import pl.cwup.travelonthegravel.trip.model.TransportType;
import pl.cwup.travelonthegravel.trip.model.Trip;
import pl.cwup.travelonthegravel.trip.repository.PointRepository;
import pl.cwup.travelonthegravel.trip.repository.SegmentRepository;
import pl.cwup.travelonthegravel.trip.repository.TripRepository;
import pl.cwup.travelonthegravel.user.model.User;
import pl.cwup.travelonthegravel.user.repository.UserRepository;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
final class AdminUserDeletionIT {

    @Autowired
    private AdminUserDeletionService adminUserDeletionService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private PointRepository pointRepository;

    @Autowired
    private SegmentRepository segmentRepository;

    @BeforeEach
    void cleanDatabase() {
        segmentRepository.deleteAll();
        pointRepository.deleteAll();
        tripRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void deletingUserCascadesTripsPointsAndSegments() {
        final User target = userRepository.save(user("jan@example.com", "jan"));
        final Trip t = tripRepository.save(trip(target, "Bałtyk"));
        final Point from = pointRepository.save(point(t, "Start", 0));
        final Point to = pointRepository.save(point(t, "Meta", 1));
        segmentRepository.save(segment(t, from, to, TransportType.CAR));

        adminUserDeletionService.delete(target.getId() + 1, target.getId());

        assertThat(userRepository.findById(target.getId())).isEmpty();
        assertThat(tripRepository.count()).isZero();
        assertThat(pointRepository.count()).isZero();
        assertThat(segmentRepository.count()).isZero();
    }
}
