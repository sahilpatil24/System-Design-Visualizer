package com.sdv.api.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// A "DTO" (Data Transfer Object) — a plain class whose only job is to
// describe the shape of a request or response body. It's not a database
// entity; it's just what the JSON the client sends looks like.
// The @NotBlank / @Email / @Size annotations are checked automatically
// when this class is used with @Valid in the controller — invalid
// requests get rejected with a 400 error before our code even runs.
public class RegisterRequest {

    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 30, message = "Choose a username between 3 and 30 characters")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Choose a password with at least 8 characters")
    private String password;

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
