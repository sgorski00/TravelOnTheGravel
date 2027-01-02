package pl.cwup.travelonthegravel.admin.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.cwup.travelonthegravel.common.exception.BadRequestException;
import pl.cwup.travelonthegravel.common.exception.NotFoundException;
import pl.cwup.travelonthegravel.common.model.ErrorCode;
import pl.cwup.travelonthegravel.user.repository.UserRepository;

@Service
@RequiredArgsConstructor
public class AdminUserDeletionService {

    private final UserRepository userRepository;

    @Transactional
    public void delete(Long adminId, Long userId) {
        if (adminId.equals(userId)) {
            throw new BadRequestException(ErrorCode.CANNOT_MODIFY_SELF, "Nie można usunąć własnego konta");
        }
        final var user =
                userRepository.findById(userId).orElseThrow(() -> new NotFoundException("Nie znaleziono użytkownika"));
        userRepository.delete(user);
    }
}
