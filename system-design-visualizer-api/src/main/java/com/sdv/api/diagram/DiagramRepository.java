package com.sdv.api.diagram;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DiagramRepository extends JpaRepository<Diagram, Long> {

    List<Diagram> findByOwnerId(Long ownerId);

    // Used to check a diagram belongs to the requesting user before
    // letting them view/edit/delete it — see DiagramService.
    Optional<Diagram> findByIdAndOwnerId(Long id, Long ownerId);

    boolean existsByShareCode(String shareCode);
    java.util.Optional<Diagram> findByShareCode(String shareCode);
}
