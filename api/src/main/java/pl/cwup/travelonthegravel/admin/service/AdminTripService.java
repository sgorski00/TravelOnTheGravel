package pl.cwup.travelonthegravel.admin.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.cwup.travelonthegravel.admin.dto.response.AdminTripDetailResponse;
import pl.cwup.travelonthegravel.admin.dto.response.AdminTripResponse;
import pl.cwup.travelonthegravel.admin.repository.AdminTripSearchRepository;
import pl.cwup.travelonthegravel.common.exception.NotFoundException;
import pl.cwup.travelonthegravel.trip.dto.response.PointResponse;
import pl.cwup.travelonthegravel.trip.dto.response.SegmentResponse;
import pl.cwup.travelonthegravel.trip.repository.PointRepository;
import pl.cwup.travelonthegravel.trip.repository.SegmentRepository;
import pl.cwup.travelonthegravel.trip.repository.TripRepository;

@Service
@RequiredArgsConstructor
public class AdminTripService {

    private final AdminTripSearchRepository adminTripSearchRepository;
    private final TripRepository tripRepository;
    private final PointRepository pointRepository;
    private final SegmentRepository segmentRepository;

    @Transactional(readOnly = true)
    public Page<AdminTripResponse> list(Boolean isPublic, Long userId, Pageable pageable) {
        return adminTripSearchRepository.search(isPublic, userId, pageable).map(AdminTripResponse::from);
    }

    @Transactional(readOnly = true)
    public AdminTripDetailResponse detail(Long tripId) {
        final var trip =
                tripRepository.findById(tripId).orElseThrow(() -> new NotFoundException("Nie znaleziono podróży"));
        final var points = pointRepository.findAllByTripIdOrderByPosition(tripId).stream()
                .map(PointResponse::from)
                .toList();
        final var segments = segmentRepository.findAllByTripIdOrderByFromPointPosition(tripId).stream()
                .map(SegmentResponse::from)
                .toList();
        return AdminTripDetailResponse.from(trip, points, segments);
    }

    @Transactional
    public void delete(Long tripId) {
        final var trip =
                tripRepository.findById(tripId).orElseThrow(() -> new NotFoundException("Nie znaleziono podróży"));
        tripRepository.delete(trip);
    }
}
