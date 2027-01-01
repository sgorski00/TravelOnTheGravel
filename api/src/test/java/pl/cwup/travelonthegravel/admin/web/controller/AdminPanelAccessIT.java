package pl.cwup.travelonthegravel.admin.web.controller;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.authenticated;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import pl.cwup.travelonthegravel.TestcontainersConfiguration;
import pl.cwup.travelonthegravel.common.model.Role;
import pl.cwup.travelonthegravel.user.model.User;
import pl.cwup.travelonthegravel.user.repository.UserRepository;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
final class AdminPanelAccessIT {

    private static final String PASSWORD = "tajnehaslo";
    private static final String ADMIN_EMAIL = "admin@example.com";
    private static final String USER_EMAIL = "jan@example.com";
    private static final String BLOCKED_ADMIN_EMAIL = "blocked@example.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
        saveUser(ADMIN_EMAIL, "admin", Role.ADMIN, false);
        saveUser(USER_EMAIL, "jan", Role.USER, false);
        saveUser(BLOCKED_ADMIN_EMAIL, "blocked", Role.ADMIN, true);
    }

    @Test
    void anonymousIsRedirectedToLogin() throws Exception {
        mockMvc.perform(get("/admin")).andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/admin/login"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanOpenPanel() throws Exception {
        mockMvc.perform(get("/admin"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Panel administracyjny")));
    }

    @Test
    @WithMockUser(roles = "USER")
    void loggedInUserWithoutAdminRoleGetsForbidden() throws Exception {
        mockMvc.perform(get("/admin")).andExpect(status().isForbidden());
    }

    @Test
    void adminLoginRedirectsToPanel() throws Exception {
        mockMvc.perform(formLogin("/admin/login").user("email", ADMIN_EMAIL).password(PASSWORD))
                .andExpect(authenticated())
                .andExpect(redirectedUrl("/admin"));
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        mockMvc.perform(formLogin("/admin/login").user("email", ADMIN_EMAIL).password("zlehaslo"))
                .andExpect(unauthenticated())
                .andExpect(redirectedUrl("/admin/login?error"));
    }

    @Test
    void blockedAdminCannotLogIn() throws Exception {
        mockMvc.perform(formLogin("/admin/login")
                        .user("email", BLOCKED_ADMIN_EMAIL)
                        .password(PASSWORD))
                .andExpect(unauthenticated())
                .andExpect(redirectedUrl("/admin/login?error"));
    }

    @Test
    void logoutInvalidatesSession() throws Exception {
        final MvcResult loginResult = mockMvc.perform(
                        formLogin("/admin/login").user("email", ADMIN_EMAIL).password(PASSWORD))
                .andExpect(authenticated())
                .andReturn();

        final MockHttpSession session =
                (MockHttpSession) loginResult.getRequest().getSession(false);

        mockMvc.perform(post("/admin/logout").session(session).with(csrf()))
                .andExpect(unauthenticated())
                .andExpect(redirectedUrl("/admin/login?logout"));
    }

    private void saveUser(String email, String username, Role role, boolean blocked) {
        final var user = new User(email, username, passwordEncoder.encode(PASSWORD));
        user.setRole(role);
        user.setBlocked(blocked);
        userRepository.save(user);
    }
}
