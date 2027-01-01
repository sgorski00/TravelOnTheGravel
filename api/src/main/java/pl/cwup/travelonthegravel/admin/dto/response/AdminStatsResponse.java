package pl.cwup.travelonthegravel.admin.dto.response;

import java.util.List;

public record AdminStatsResponse(
        long users, long trips, long points, long countries, List<AdminUserResponse> recentUsers) {}
