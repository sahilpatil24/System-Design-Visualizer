package com.sdv.api.user;

import jakarta.persistence.*;
import java.time.Instant;

// @Entity tells JPA/Hibernate "this class maps to a database table."
// By default the table is named after the class (lowercase) — here, "user".
// Each non-static field below becomes a column.
@Entity
@Table(name = "app_user") // "user" is a reserved word in SQL, so we rename the table to be safe
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // let Postgres auto-increment the id
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    // We NEVER store the plain-text password — only a bcrypt hash of it,
    // produced by Spring Security's PasswordEncoder. See AuthService.
    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    // JPA requires a no-argument constructor so it can create instances
    // via reflection when loading rows from the database.
    public User() {
    }

    public User(String username, String email, String passwordHash) {
        this.username = username;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    // --- Plain getters and setters. Verbose, but explicit — no "magic"
    // annotations generating hidden code, which makes it easier to see
    // exactly what's happening while you're still learning Spring. ---

    public Long getId() {
        return id;
    }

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

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
