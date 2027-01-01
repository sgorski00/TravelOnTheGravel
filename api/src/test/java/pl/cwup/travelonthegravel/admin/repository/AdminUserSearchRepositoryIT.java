package pl.cwup.travelonthegravel.admin.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static pl.cwup.travelonthegravel.TestData.user;

import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import pl.cwup.travelonthegravel.TestcontainersConfiguration;
import pl.cwup.travelonthegravel.user.model.User;
import pl.cwup.travelonthegravel.user.repository.UserRepository;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
final class AdminUserSearchRepositoryIT {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AdminUserSearchRepository adminUserSearchRepository;

    @BeforeEach
    void cleanDatabase() {
        userRepository.deleteAll();
    }

    @Test
    void searchMatchesUsernameOrEmailIgnoringCase() {
        userRepository.saveAll(List.of(
                user("anna@example.com", "anna"), user("bob@test.com", "bob"), user("celina@mail.com", "celina")));

        assertThat(adminUserSearchRepository
                        .search("BOB", PageRequest.of(0, 10))
                        .getContent())
                .extracting(User::getUsername)
                .containsExactly("bob");

        assertThat(adminUserSearchRepository
                        .search("example", PageRequest.of(0, 10))
                        .getContent())
                .extracting(User::getUsername)
                .containsExactly("anna");
    }

    @Test
    void emptyQueryReturnsAllPaged() {
        userRepository.saveAll(
                List.of(user("a@example.com", "aaa"), user("b@example.com", "bbb"), user("c@example.com", "ccc")));

        final var page = adminUserSearchRepository.search("", PageRequest.of(0, 2));

        assertThat(page.getTotalElements()).isEqualTo(3);
        assertThat(page.getContent()).hasSize(2);
    }
}
