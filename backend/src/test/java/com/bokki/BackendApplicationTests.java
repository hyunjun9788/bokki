package com.bokki;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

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
                "attempts", "evaluations", "review_items", "review_schedules", "usage_events");
    }
}
