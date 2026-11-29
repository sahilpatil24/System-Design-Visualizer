package com.sdv.api.security;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import com.sdv.api.diagram.DiagramService;
import java.security.Principal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final Pattern DIAGRAM_DEST = Pattern.compile("^/(?:topic|app)/diagram/(\\d+)(?:/|$)");

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final DiagramService diagramService;

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            DiagramService diagramService
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.diagramService = diagramService;
    }

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {

        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) return message;

        // We only need to authenticate when the WebSocket/STOMP
        // connection is first established.
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {

            String authHeader =
                    accessor.getFirstNativeHeader("Authorization");

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new IllegalArgumentException(
                        "Missing or invalid Authorization header"
                );
            }

            String token = authHeader.substring(7);

            if (!jwtService.isTokenValid(token)) {
                throw new IllegalArgumentException(
                        "Invalid or expired JWT token"
                );
            }

            String username =
                    jwtService.extractUsername(token);

            UserDetails userDetails =
                    userDetailsService.loadUserByUsername(username);

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities()
                    );

            accessor.setUser(authentication);
        }

        if (StompCommand.SUBSCRIBE.equals(accessor.getCommand()) || StompCommand.SEND.equals(accessor.getCommand())) {
            Principal user = accessor.getUser();
            if (user == null) throw new IllegalArgumentException("Not authenticated");
            String destination = accessor.getDestination();
            if (destination != null) {
                Matcher matcher = DIAGRAM_DEST.matcher(destination);
                if (matcher.find() && !diagramService.canAccess(Long.parseLong(matcher.group(1)), user.getName())) {
                    throw new IllegalArgumentException("No access to this diagram");
                }
            }
        }

        return message;
    }
}
