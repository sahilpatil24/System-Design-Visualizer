package com.sdv.api.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.sdv.api.security.JwtAuthenticationFilter;

// This class configures how the whole app handles authentication.
// Each @Bean method below registers one piece Spring wires together at
// startup — that's a common pattern in Spring, so don't worry if it looks
// unfamiliar at first: think of each @Bean as "here's how to build this
// particular tool, let Spring hand it to whoever needs it."
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final UserDetailsService userDetailsService;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter, UserDetailsService userDetailsService) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.userDetailsService = userDetailsService;
    }

    // BCrypt is a one-way hashing algorithm designed for passwords — used
    // both when we register a user (hash the password before saving) and
    // when we log in (hash the attempt and compare).
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Tells Spring Security to check passwords using our UserDetailsService
    // (which loads users from Postgres) and our PasswordEncoder above.
    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    // AuthenticationManager is what AuthService actually calls to verify a
    // username/password pair during login. Spring assembles it for us from
    // the AuthenticationConfiguration.
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    // Allows the frontend (running on a different port during development)
    // to actually call this API from the browser. Without this, the
    // browser blocks the requests with a CORS error before they even reach
    // our controllers.
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        // Add your deployed frontend's URL here too once you host it.
        // config.setAllowedOrigins(List.of("http://localhost:5173"));
        config.setAllowedOrigins(List.of(
             "http://localhost:5173",
             "https://system-design-visualizerr-sigma.vercel.app"
        ));
        // config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    // The main security rulebook: which URLs need a valid login, and how
    // requests are authenticated.
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // CSRF protection is for browser-session/cookie-based apps.
                // We're stateless (JWT in a header, no cookies), so it's not
                // needed here and would just get in the way.
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                // No server-side session — every request must carry its own
                // valid JWT. This is what makes the API easy to scale
                // horizontally later (no shared session store needed).
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // .authorizeHttpRequests(auth -> auth
                //         // Registering and logging in obviously can't require being logged in already.
                //         .requestMatchers("/api/auth/**").permitAll()
                //         // Templates are public reference data, no login needed to view them.
                //         .requestMatchers("/api/templates/**").permitAll()
                //         // Everything else (saving/loading diagrams) requires a valid JWT.
                //         .anyRequest().authenticated()
                // )
                .authorizeHttpRequests(auth -> auth
                // Preflight (OPTIONS) requests never carry a login token by
                // design — browsers send them before the real request purely to
                // ask "are you allowed to call this?". They must always be let
                // through regardless of the URL, or every authenticated endpoint
                // becomes unreachable from a browser.
                .requestMatchers(org.springframework.http.HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/api/templates/**").permitAll()
                //Mit
                .requestMatchers("/ws").permitAll()
                .anyRequest().authenticated()
                )

                // Run our JWT check before Spring's own username/password
                // filter, since we're replacing that flow with token checks.
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
