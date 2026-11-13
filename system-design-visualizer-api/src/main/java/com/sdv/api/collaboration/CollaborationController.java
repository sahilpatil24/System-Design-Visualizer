package com.sdv.api.collaboration;

import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

@Controller
public class CollaborationController {

    @MessageMapping("/diagram/{diagramId}/change")
    @SendTo("/topic/diagram/{diagramId}")
    public CollaborationMessage diagramChange(
            @DestinationVariable Long diagramId,
            CollaborationMessage message
    ) {

        System.out.println(
                "📡 Diagram change received: "
                        + message.getType()
                        + " | diagram="
                        + diagramId
                        + " | user="
                        + message.getUsername()
        );

        return message;
    }
}