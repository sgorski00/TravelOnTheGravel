package pl.cwup.travelonthegravel.admin.dto.response;

import java.time.LocalDate;
import pl.cwup.travelonthegravel.trip.model.Trip;

public record AdminTripResponse(
        Long id,
        Long userId,
        String username,
        String name,
        LocalDate startDate,
        LocalDate endDate,
        boolean ownerPublic) {

    public static AdminTripResponse from(Trip trip) {
        return new AdminTripResponse(
                trip.getId(),
                trip.getUser().getId(),
                trip.getUser().getUsername(),
                trip.getName(),
                trip.getStartDate(),
                trip.getEndDate(),
                trip.getUser().isPublic());
    }
}
