package com.bokki.auth;

import java.util.Map;
import java.util.UUID;

import com.bokki.auth.user.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 로그인한 사용자 정보. 프론트와 Next 서버의 AI 라우트가 세션 쿠키를 넘겨 로그인 여부를 확인할 때 쓴다. */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {

    public record Me(UUID id, String provider, String displayName) {
    }

    private final UserService users;

    public MeController(UserService users) {
        this.users = users;
    }

    @GetMapping
    public ResponseEntity<?> me(Authentication authentication, CsrfToken csrf) {
        csrf.getToken(); // XSRF-TOKEN 쿠키가 내려가도록 토큰을 읽는다.
        if (!(authentication instanceof OAuth2AuthenticationToken token)) {
            return ResponseEntity.status(401).body(Map.of("error", "unauthenticated"));
        }
        return users.findByAuthId(SocialIdentity.from(token).authId())
                .<ResponseEntity<?>>map(a -> ResponseEntity.ok(new Me(a.getId(), a.getProvider(), a.getDisplayName())))
                // 세션은 있는데 계정이 없으면(삭제됨 등) 로그인 안 한 것으로 본다.
                .orElseGet(() -> ResponseEntity.status(401).body(Map.of("error", "unauthenticated")));
    }
}
