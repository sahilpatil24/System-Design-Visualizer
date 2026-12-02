package com.sdv.api.auth;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

// @RestController = @Controller + @ResponseBody, meaning every method's
// return value is automatically serialized to JSON in the response body
// (instead of, say, looking for an HTML template).
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // POST http://localhost:8080/api/auth/register
    // Body: { "username": "...", "email": "...", "password": "..." }
    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    // POST http://localhost:8080/api/auth/login
    // Body: { "username": "...", "password": "..." }
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

}
