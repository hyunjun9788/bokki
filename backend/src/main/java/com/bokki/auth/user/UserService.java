package com.bokki.auth.user;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository users;

    public UserService(UserRepository users) {
        this.users = users;
    }

    /** 소셜 로그인에 성공했을 때 호출한다. 처음이면 가입시키고, 아니면 마지막 로그인 정보를 갱신한다. */
    @Transactional
    public User login(String authId, String provider, String displayName) {
        return users.upsert(authId, provider, displayName);
    }

    @Transactional(readOnly = true)
    public Optional<User> findByAuthId(String authId) {
        return users.findByAuthId(authId);
    }
}
