package com.sdv.api.review;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Repository
public class KnowledgeRepository {
    private final JdbcTemplate jdbcTemplate;

    public KnowledgeRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<StoredKnowledgeCard> findById(String cardId) {
        return jdbcTemplate.query("SELECT * FROM knowledge_chunk WHERE card_id = ?", this::mapCard, cardId)
                .stream().findFirst();
    }

    public List<StoredKnowledgeCard> findAll(boolean approvedOnly) {
        return jdbcTemplate.query("SELECT * FROM knowledge_chunk WHERE (? = false OR status = 'approved') ORDER BY card_id",
                this::mapCard, approvedOnly);
    }

    public List<StoredKnowledgeCard> searchKeyword(String query, boolean approvedOnly) {
        if (query == null || query.isBlank()) return List.of();
        return jdbcTemplate.query("""
                SELECT * FROM knowledge_chunk
                WHERE (? = false OR status = 'approved')
                  AND tsv @@ plainto_tsquery('english', ?)
                ORDER BY ts_rank(tsv, plainto_tsquery('english', ?)) DESC, card_id
                LIMIT 20
                """, this::mapCard, approvedOnly, query, query);
    }

    public int upsert(KnowledgeCard card, String embeddingJson, Integer dimensions) {
        String sql = """
                INSERT INTO knowledge_chunk
                  (card_id, title, topic, applies_to, severity_hint, status, body, content_hash, embedding, embedding_dimensions, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, now())
                ON CONFLICT (card_id) DO UPDATE SET
                  title = EXCLUDED.title,
                  topic = EXCLUDED.topic,
                  applies_to = EXCLUDED.applies_to,
                  severity_hint = EXCLUDED.severity_hint,
                  status = EXCLUDED.status,
                  body = EXCLUDED.body,
                  content_hash = EXCLUDED.content_hash,
                  embedding = EXCLUDED.embedding,
                  embedding_dimensions = EXCLUDED.embedding_dimensions,
                  updated_at = now()
                WHERE knowledge_chunk.content_hash IS DISTINCT FROM EXCLUDED.content_hash
                   OR knowledge_chunk.status IS DISTINCT FROM EXCLUDED.status
                   OR knowledge_chunk.embedding IS DISTINCT FROM EXCLUDED.embedding
                """;
        return jdbcTemplate.update(connection -> {
            PreparedStatement statement = connection.prepareStatement(sql);
            statement.setString(1, card.cardId());
            statement.setString(2, card.title());
            statement.setString(3, card.topic());
            statement.setArray(4, connection.createArrayOf("text", card.appliesTo().toArray()));
            statement.setString(5, card.severityHint());
            statement.setString(6, card.status());
            statement.setString(7, card.body());
            statement.setString(8, card.contentHash());
            if (embeddingJson == null) statement.setNull(9, Types.VARCHAR);
            else statement.setString(9, embeddingJson);
            if (dimensions == null) statement.setNull(10, Types.INTEGER);
            else statement.setInt(10, dimensions);
            return statement;
        });
    }

    public void updateEmbedding(String cardId, String embeddingJson, int dimensions) {
        jdbcTemplate.update("UPDATE knowledge_chunk SET embedding = ?::jsonb, embedding_dimensions = ?, updated_at = now() WHERE card_id = ?",
                embeddingJson, dimensions, cardId);
    }

    public void deleteNotIn(List<String> cardIds) {
        if (cardIds.isEmpty()) {
            jdbcTemplate.update("DELETE FROM knowledge_chunk");
            return;
        }
        String placeholders = cardIds.stream().map(ignored -> "?").collect(Collectors.joining(","));
        jdbcTemplate.update("DELETE FROM knowledge_chunk WHERE card_id NOT IN (" + placeholders + ")", cardIds.toArray());
    }

    public List<StoredKnowledgeCard> keywordResults(String query, boolean approvedOnly) {
        return searchKeyword(query, approvedOnly);
    }

    public Optional<String> findReview(long diagramId, String contentKey, String knowledgeVersion) {
        return jdbcTemplate.query("""
                SELECT response_json FROM diagram_review
                WHERE diagram_id = ? AND content_key = ? AND knowledge_version = ?
                """, (rs, row) -> rs.getString(1), diagramId, contentKey, knowledgeVersion).stream().findFirst();
    }

    public void saveReview(long diagramId, String contentKey, String knowledgeVersion, String model, String json) {
        jdbcTemplate.update("""
                INSERT INTO diagram_review (diagram_id, content_key, knowledge_version, model, response_json)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (diagram_id, content_key, knowledge_version) DO UPDATE SET
                  model = EXCLUDED.model,
                  response_json = EXCLUDED.response_json,
                  created_at = now()
                """, diagramId, contentKey, knowledgeVersion, model, json);
        jdbcTemplate.update("""
                DELETE FROM diagram_review
                WHERE id IN (
                  SELECT id FROM diagram_review WHERE diagram_id = ?
                  ORDER BY created_at DESC, id DESC OFFSET 5
                )
                """, diagramId);
    }

    private StoredKnowledgeCard mapCard(java.sql.ResultSet rs, int rowNum) throws java.sql.SQLException {
        java.sql.Array sqlArray = rs.getArray("applies_to");
        List<String> appliesTo = new ArrayList<>();
        if (sqlArray != null) {
            Object array = sqlArray.getArray();
            if (array instanceof Object[] values) {
                for (Object value : values) appliesTo.add(String.valueOf(value));
            }
            sqlArray.free();
        }
        int dimensions = rs.getInt("embedding_dimensions");
        Integer nullableDimensions = rs.wasNull() ? null : dimensions;
        return new StoredKnowledgeCard(
                rs.getString("card_id"), rs.getString("title"), rs.getString("topic"),
                List.copyOf(appliesTo), rs.getString("severity_hint"), rs.getString("status"),
                rs.getString("body"), rs.getString("content_hash"), rs.getString("embedding"), nullableDimensions
        );
    }
}
