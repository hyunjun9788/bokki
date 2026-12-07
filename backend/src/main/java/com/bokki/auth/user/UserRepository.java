package com.bokki.auth.user;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByAuthId(String authId);

    /**
     * 처음이면 만들고, 이미 있으면 표시 이름과 마지막 로그인 시각만 갱신한 뒤 그 사용자를 돌려준다.
     * 조회 후 저장 방식은 같은 계정이 동시에 로그인하면 중복 가입 오류가 날 수 있어, DB 한 문장(on conflict)으로 처리한다.
     */
    @Query(nativeQuery = true, value = """
            insert into users (auth_id, provider, display_name, last_login_at)
            values (:authId, :provider, :displayName, now())
            on conflict (auth_id) do update
                set display_name = excluded.display_name, last_login_at = now()
            returning *
            """)
    User upsert(@Param("authId") String authId, @Param("provider") String provider,
            @Param("displayName") String displayName);
}
