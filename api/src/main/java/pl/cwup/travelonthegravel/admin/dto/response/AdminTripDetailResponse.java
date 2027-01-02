package pl.cwup.travelonthegravel.admin.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import pl.cwup.travelonthegravel.trip.dto.response.PointResponse;
import pl.cwup.travelonthegravel.trip.dto.response.SegmentResponse;
import pl.cwup.travelonthegravel.trip.model.Trip;

public record AdminTripDetailResponse(
        Long id,
        Long userId,
        String username,
        String name,
        LocalDate startDate,
        LocalDate endDate,
        String description,
        Instant createdAt,
        List<PointResponse> points,
        List<SegmentResponse> segments) {

    public static AdminTripDetailResponse from(Trip trip, List<PointResponse> points, List<SegmentResponse> segments) {
        return new AdminTripDetailResponse(
                trip.getId(),
                trip.getUser().getId(),
                trip.getUser().getUsername(),
                trip.getName(),
                trip.getStartDate(),
                trip.getEndDate(),
                trip.getDescription(),
                trip.getCreatedAt(),
                points,
                segments);
    }
}
