package com.bokki.auth;

import com.bokki.auth.user.UserService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

/**
 * 소셜 로그인(카카오·구글) + 쿠키 세션.
 *
 * 브라우저는 Next(같은 도메인)로만 말하고 Next 가 /api/v1/** 를 이 서버로 넘기므로,
 * 로그인 시작·콜백 주소도 /api/v1/auth/** 아래에 둔다.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, UserService users, @Value("${app.base-url}") String baseUrl)
            throws Exception {
        AuthenticationSuccessHandler onSuccess = (request, response, authentication) -> {
            SocialIdentity who = SocialIdentity.from((OAuth2AuthenticationToken) authentication);
            users.login(who.authId(), who.provider(), who.displayName());
            response.sendRedirect(baseUrl + "/home");
        };

        http
                .authorizeHttpRequests(a -> a
                        .requestMatchers(HttpMethod.GET, "/api/v1/health").permitAll()
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        .anyRequest().authenticated())
                .oauth2Login(o -> o
                        .authorizationEndpoint(e -> e.baseUri("/api/v1/auth/login"))
                        .redirectionEndpoint(e -> e.baseUri("/api/v1/auth/callback/*"))
                        .successHandler(onSuccess)
                        .failureHandler((request, response, exception) -> response.sendRedirect(baseUrl + "/login?error=1")))
                .logout(l -> l
                        .logoutUrl("/api/v1/auth/logout")
                        .deleteCookies("BOKKI_SESSION")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                // 로그인 안 한 API 요청은 로그인 화면으로 보내지 않고 401 로 답한다(프론트가 처리).
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                // 프론트가 XSRF-TOKEN 쿠키를 읽어 X-XSRF-TOKEN 헤더로 보낸다. 로그아웃 같은 변경 요청에 필요하다.
                .csrf(c -> c
                        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .cors(Customizer.withDefaults());
        return http.build();
    }
}
