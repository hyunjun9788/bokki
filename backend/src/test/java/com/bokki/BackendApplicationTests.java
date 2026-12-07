package com.bokki;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import com.bokki.auth.user.User;
import com.bokki.auth.user.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * 실제 PostgreSQL(Testcontainers)에 Flyway 마이그레이션을 적용하고 앱이 뜨는지 확인한다.
 * Docker 가 꺼져 있으면 건너뛴다.
 */
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
class BackendApplicationTests {

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void 마이그레이션으로_모든_테이블이_만들어진다() {
        List<String> tables = jdbc.queryForList(
                "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'",
                String.class);
        assertThat(tables).contains(
                "users", "folders", "topics", "material_versions", "questions",
                "attempts", "evaluations", "review_items", "review_schedules", "usage_events",
                "spring_session", "spring_session_attributes");
    }

    @Autowired
    UserService users;

    @Test
    void 같은_소셜_계정으로_다시_로그인하면_계정을_새로_만들지_않는다() {
        User first = users.login("kakao:test-1", "kakao", "처음 이름");
        User again = users.login("kakao:test-1", "kakao", "바뀐 이름");

        assertThat(again.getId()).isEqualTo(first.getId());
        assertThat(users.findByAuthId("kakao:test-1")).get().extracting(User::getDisplayName).isEqualTo("바뀐 이름");
        assertThat(users.findByAuthId("kakao:없는사람")).isEmpty();
    }
}
