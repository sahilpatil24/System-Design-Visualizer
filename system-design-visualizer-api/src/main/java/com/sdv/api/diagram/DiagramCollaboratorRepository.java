package com.sdv.api.diagram;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DiagramCollaboratorRepository extends JpaRepository<DiagramCollaborator, Long> {

    boolean existsByDiagramIdAndUserId(Long diagramId, Long userId);

    // Used later (Phase 7 step 2) to know who's allowed to subscribe to a
    // diagram's live WebSocket topic — not needed yet, but the query is
    // cheap to add now while we're already in this file.
    List<DiagramCollaborator> findByDiagramId(Long diagramId);

    List<DiagramCollaborator> findByUserId(Long userId);

    void deleteByDiagramId(Long diagramId);
}
