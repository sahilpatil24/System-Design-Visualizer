package com.sdv.api.auth;

// What we send back to the client after register/login: the token it
// should attach to future requests, plus a couple of display fields so
// the frontend doesn't need a separate call just to show "Welcome, X".
public class AuthResponse {

    private String token;
    private String username;

    public AuthResponse(String token, String username) {
        this.token = token;
        this.username = username;
    }

    public String getToken() {
        return token;
    }

    public String getUsername() {
        return username;
    }
}
