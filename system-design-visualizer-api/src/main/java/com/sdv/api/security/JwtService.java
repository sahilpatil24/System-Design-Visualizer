package com.sdv.api.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

// A JWT ("JSON Web Token") is a signed piece of text the server hands the
// client after a successful login. The client sends it back on every
// request (in the Authorization header) instead of re-sending a password.
// Because it's signed with a secret only the server knows, the server can
// trust it wasn't tampered with — without needing to look anything up in
// a database on every request.
@Service
public class JwtService {

    // Both values are read from application.properties (jwt.secret and
    // jwt.expiration-ms) via Spring's @Value injection.
    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms}") long expirationMs
    ) {
        // Turns our plain-text secret string into a cryptographic key object.
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    // Creates a new signed token containing the username as its "subject".
    public String generateToken(String username) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(username)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    // Reads the username back out of a token — but only after verifying
    // the signature is valid, which proves the token wasn't forged or
    // edited since we issued it.
    public String extractUsername(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();
    }

    // Returns true if the token's signature checks out and it hasn't
    // expired yet. Any parsing failure (bad signature, malformed token,
    // expired) throws an exception, which we catch and treat as "invalid".
    public boolean isTokenValid(String token) {
        try {
            Jwts.parser().verifyWith(signingKey).build().parseSignedClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
