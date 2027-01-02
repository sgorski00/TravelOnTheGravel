package pl.cwup.travelonthegravel.admin.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static pl.cwup.travelonthegravel.TestData.user;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pl.cwup.travelonthegravel.common.exception.BadRequestException;
import pl.cwup.travelonthegravel.common.exception.NotFoundException;
import pl.cwup.travelonthegravel.common.model.ErrorCode;
import pl.cwup.travelonthegravel.user.model.User;
import pl.cwup.travelonthegravel.user.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
final class AdminUserDeletionServiceTest {

    private static final Long ADMIN_ID = 1L;
    private static final Long USER_ID = 2L;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AdminUserDeletionService adminUserDeletionService;

    @Test
    void deletesExistingUser() {
        final User target = user("jan@example.com", "jan");
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(target));

        adminUserDeletionService.delete(ADMIN_ID, USER_ID);

        verify(userRepository).delete(target);
    }

    @Test
    void adminCannotDeleteSelf() {
        assertThatThrownBy(() -> adminUserDeletionService.delete(ADMIN_ID, ADMIN_ID))
                .isInstanceOf(BadRequestException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.CANNOT_MODIFY_SELF);
        verify(userRepository, never()).findById(any());
    }

    @Test
    void unknownUserThrowsNotFound() {
        when(userRepository.findById(USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> adminUserDeletionService.delete(ADMIN_ID, USER_ID))
                .isInstanceOf(NotFoundException.class);
    }
}
