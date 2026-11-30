package com.grydfynd;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/**
 * Smoke test: verifies the Spring application context loads successfully.
 *
 * <p>NOTE: This test requires a running PostgreSQL instance. In CI, this will
 * be provided by a Testcontainers setup (to be added in Phase 2).
 *
 * <p>For Phase 1 local development, start the Docker Compose stack first:
 * <pre>docker compose -f infrastructure/docker-compose.yml up -d</pre>
 */
@SpringBootTest
@ActiveProfiles("dev")
class GrydFyndApplicationTests {

    @Test
    void contextLoads() {
        // If this test passes, the entire Spring context started without errors:
        // - Configuration loaded correctly
        // - DataSource connected to PostgreSQL
        // - Flyway migrations executed
        // - All beans wired successfully
    }
}
