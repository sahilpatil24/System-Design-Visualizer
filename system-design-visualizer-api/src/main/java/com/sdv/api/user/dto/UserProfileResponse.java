package com.sdv.api.user.dto;

import java.time.Instant;

public class UserProfileResponse {
    private String username;
    private String email;
    private Instant createdAt;

    public UserProfileResponse(String username, String email, Instant createdAt) {
        this.username = username;
        this.email = email;
        this.createdAt = createdAt;
    }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
    public Instant getCreatedAt() { return createdAt; }
}