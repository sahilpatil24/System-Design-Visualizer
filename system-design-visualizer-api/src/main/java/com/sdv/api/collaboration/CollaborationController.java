package com.sdv.api.collaboration;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;
import java.security.Principal;
import java.util.Set;

@Controller
public class CollaborationController {

    private static final Set<String> ALLOWED_TYPES = Set.of(
            "NODE_CHANGE", "EDGE_CHANGE", "EDGE_LABEL", "DIAGRAM_STATE", "CURSOR_MOVE",
            "CURSOR_LEAVE", "PRESENCE", "RELOAD"
    );

    @MessageMapping("/diagram/{diagramId}/change")
    @SendTo("/topic/diagram/{diagramId}")
    public CollaborationMessage diagramChange(
            @DestinationVariable Long diagramId,
            CollaborationMessage message,
            Principal principal
    ) {
        if (principal == null || message == null || !ALLOWED_TYPES.contains(message.getType())) return null;
        message.setDiagramId(diagramId);
        message.setUsername(principal.getName());
        return message;
    }
}
