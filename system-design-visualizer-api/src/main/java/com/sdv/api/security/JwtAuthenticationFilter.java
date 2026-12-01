package com.sdv.api.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.sdv.api.error.ApiErrorWriter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

// A "filter" runs once for every incoming HTTP request, before it reaches
// our @RestController methods. This one's job: look for a JWT in the
// Authorization header, and if it's valid, tell Spring Security "this
// request is coming from this logged-in user" so @PreAuthorize checks and
// things like getting the "current user" work later in the request.
//
// Extending OncePerRequestFilter guarantees this logic runs exactly once
// per request even in edge cases (like internal request forwarding).
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final ApiErrorWriter apiErrorWriter;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            ApiErrorWriter apiErrorWriter
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.apiErrorWriter = apiErrorWriter;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // Expected format: "Authorization: Bearer <token>". If it's missing
        // or doesn't start with "Bearer ", there's nothing for us to do —
        // let the request continue unauthenticated (Spring Security will
        // reject it later if the endpoint requires login).
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7); // strip the "Bearer " prefix

        if (jwtService.isTokenValid(token)) {
            try {
                String username = jwtService.extractUsername(token);
                UserDetails userDetails = userDetailsService.loadUserByUsername(username);

                // This object is what Spring Security uses to represent "who is
                // making this request." Setting it on the SecurityContext is
                // what actually marks the request as authenticated.
                UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authToken);
            } catch (UsernameNotFoundException exception) {
                SecurityContextHolder.clearContext();
                apiErrorWriter.write(request, response, HttpStatus.UNAUTHORIZED,
                        "Your session is no longer valid. Please sign in again.");
                return;
            } catch (DataAccessException exception) {
                SecurityContextHolder.clearContext();
                log.error("Could not verify the signed-in account for {}", request.getRequestURI(), exception);
                apiErrorWriter.write(request, response, HttpStatus.INTERNAL_SERVER_ERROR,
                        "We couldn't verify your account right now. Please try again.");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
