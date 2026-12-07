package com.bokki.auth;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oauth2Login;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import static org.mockito.Mockito.mock;

import java.util.Optional;
import java.util.UUID;

import com.bokki.auth.user.User;
import com.bokki.auth.user.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** DB 없이 도는 인증 흐름 테스트. */
@WebMvcTest(MeController.class)
@Import(SecurityConfig.class)
class MeControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    UserService users;

    @Test
    void 로그인하지_않으면_401() throws Exception {
        mvc.perform(get("/api/v1/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void 로그인한_사용자는_내_정보를_받는다() throws Exception {
        UUID id = UUID.randomUUID();
        User user = mock(User.class);
        when(user.getId()).thenReturn(id);
        when(user.getProvider()).thenReturn("kakao");
        when(user.getDisplayName()).thenReturn("보끼");
        when(users.findByAuthId("kakao:123")).thenReturn(Optional.of(user));

        mvc.perform(get("/api/v1/me")
                        .with(oauth2Login().attributes(a -> a.put("sub", "123")).authorities(() -> "ROLE_USER")
                                .clientRegistration(kakao())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.provider").value("kakao"))
                .andExpect(jsonPath("$.displayName").value("보끼"));
    }

    @Test
    void 계정이_없는_세션은_401() throws Exception {
        when(users.findByAuthId("kakao:999")).thenReturn(Optional.empty());

        mvc.perform(get("/api/v1/me")
                        .with(oauth2Login().attributes(a -> a.put("sub", "999")).clientRegistration(kakao())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 로그아웃은_CSRF_토큰이_있어야_하고_204() throws Exception {
        mvc.perform(post("/api/v1/auth/logout")).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/logout").with(csrf())).andExpect(status().isNoContent());
    }

    private static org.springframework.security.oauth2.client.registration.ClientRegistration kakao() {
        return org.springframework.security.oauth2.client.registration.ClientRegistration.withRegistrationId("kakao")
                .clientId("x").clientSecret("y")
                .authorizationGrantType(org.springframework.security.oauth2.core.AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri("http://localhost/cb").authorizationUri("http://localhost/a").tokenUri("http://localhost/t")
                .userNameAttributeName("sub").build();
    }
}
