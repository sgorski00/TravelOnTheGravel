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
import org.springframework.data.domain.PageRequest;
import pl.cwup.travelonthegravel.TestcontainersConfiguration;
import pl.cwup.travelonthegravel.admin.dto.response.AdminTripResponse;
import pl.cwup.travelonthegravel.trip.model.TransportType;
import pl.cwup.travelonthegravel.trip.model.Trip;
import pl.cwup.travelonthegravel.trip.repository.PointRepository;
import pl.cwup.travelonthegravel.trip.repository.SegmentRepository;
import pl.cwup.travelonthegravel.trip.repository.TripRepository;
import pl.cwup.travelonthegravel.user.repository.UserRepository;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
final class AdminTripServiceIT {

    @Autowired
    private AdminTripService adminTripService;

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
    void listFiltersByOwnerVisibilityAndUser() {
        final var pub = user("a@example.com", "pub");
        pub.setPublic(true);
        userRepository.save(pub);
        final var priv = user("b@example.com", "priv");
        userRepository.save(priv);
        tripRepository.save(trip(pub, "Public trip"));
        tripRepository.save(trip(priv, "Private trip"));

        assertThat(adminTripService.list(true, null, PageRequest.of(0, 10)).getContent())
                .extracting(AdminTripResponse::name)
                .containsExactly("Public trip");
        assertThat(adminTripService
                        .list(null, priv.getId(), PageRequest.of(0, 10))
                        .getContent())
                .extracting(AdminTripResponse::name)
                .containsExactly("Private trip");
        assertThat(adminTripService.list(null, null, PageRequest.of(0, 10)).getTotalElements())
                .isEqualTo(2);
    }

    @Test
    void deleteRemovesTripWithPointsAndSegments() {
        final var u = userRepository.save(user("d@example.com", "dave"));
        final Trip t = tripRepository.save(trip(u, "Trasa"));
        final var from = pointRepository.save(point(t, "Start", 0));
        final var to = pointRepository.save(point(t, "Meta", 1));
        segmentRepository.save(segment(t, from, to, TransportType.CAR));

        final var detail = adminTripService.detail(t.getId());
        assertThat(detail.points()).hasSize(2);
        assertThat(detail.segments()).hasSize(1);
        assertThat(detail.username()).isEqualTo("dave");

        adminTripService.delete(t.getId());

        assertThat(tripRepository.findById(t.getId())).isEmpty();
        assertThat(pointRepository.count()).isZero();
        assertThat(segmentRepository.count()).isZero();
    }
}
