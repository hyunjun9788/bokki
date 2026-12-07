package com.bokki.auth;

import java.util.Map;

import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;

/** 소셜 로그인 결과에서 우리 서비스가 쓰는 값만 뽑는다(이메일은 쓰지 않는다). */
public record SocialIdentity(String provider, String authId, String displayName) {

    public static SocialIdentity from(OAuth2AuthenticationToken token) {
        String provider = token.getAuthorizedClientRegistrationId();
        OAuth2User user = token.getPrincipal();
        // 카카오는 id, 구글은 sub 가 제공자 안에서 바뀌지 않는 사용자 번호다. getName() 이 그 값을 돌려준다.
        return new SocialIdentity(provider, provider + ":" + user.getName(), displayName(provider, user));
    }

    private static String displayName(String provider, OAuth2User user) {
        String name = null;
        if ("kakao".equals(provider)) {
            Object props = user.getAttribute("properties");
            if (props instanceof Map<?, ?> m && m.get("nickname") instanceof String s) {
                name = s;
            }
        } else {
            name = user.getAttribute("name");
        }
        return name == null || name.isBlank() ? null : name.strip();
    }
}
