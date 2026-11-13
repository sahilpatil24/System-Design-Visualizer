package com.sdv.api.collaboration;

public class CollaborationMessage {

    private String type;

    private Long diagramId;

    private Long userId;

    private String username;

    private Object payload;

    public CollaborationMessage() {
    }

    public CollaborationMessage(
            String type,
            Long diagramId,
            Long userId,
            String username,
            Object payload
    ) {
        this.type = type;
        this.diagramId = diagramId;
        this.userId = userId;
        this.username = username;
        this.payload = payload;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getDiagramId() {
        return diagramId;
    }

    public void setDiagramId(Long diagramId) {
        this.diagramId = diagramId;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public Object getPayload() {
        return payload;
    }

    public void setPayload(Object payload) {
        this.payload = payload;
    }
}