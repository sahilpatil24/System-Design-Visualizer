package com.sdv.api.review;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Order(0)
public class ReviewSchemaInitializer implements ApplicationRunner {
    private final JdbcTemplate jdbcTemplate;

    public ReviewSchemaInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS knowledge_chunk (
                  card_id VARCHAR(80) PRIMARY KEY,
                  title TEXT NOT NULL,
                  topic VARCHAR(60) NOT NULL,
                  applies_to TEXT[] NOT NULL,
                  severity_hint VARCHAR(12) NOT NULL,
                  status VARCHAR(12) NOT NULL CHECK (status IN ('draft', 'approved')),
                  body TEXT NOT NULL,
                  content_hash VARCHAR(64) NOT NULL,
                  embedding JSONB NULL,
                  embedding_dimensions INTEGER NULL,
                  tsv TSVECTOR GENERATED ALWAYS AS
                    (to_tsvector('english', coalesce(title, '') || ' ' || body)) STORED,
                  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
                )
                """);
        jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_knowledge_chunk_tsv ON knowledge_chunk USING GIN (tsv)");
        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS diagram_review (
                  id BIGSERIAL PRIMARY KEY,
                  diagram_id BIGINT NOT NULL,
                  content_key VARCHAR(64) NOT NULL,
                  knowledge_version VARCHAR(128) NOT NULL,
                  model VARCHAR(80) NOT NULL,
                  response_json TEXT NOT NULL,
                  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                  UNIQUE (diagram_id, content_key, knowledge_version)
                )
                """);
        jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_diagram_review_diagram ON diagram_review (diagram_id, created_at DESC)");
    }
}
