package com.sdv.api.diagram;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class JoinRateLimiter {
    private static final int MAX_ATTEMPTS = 10;
    private static final long WINDOW_MS = 10 * 60 * 1000L;
    private final Map<String, Deque<Long>> attempts = new ConcurrentHashMap<>();
    public void check(String username) {
        long now = System.currentTimeMillis();
        Deque<Long> queue = attempts.computeIfAbsent(username, ignored -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && now - queue.peekFirst() > WINDOW_MS) queue.pollFirst();
            if (queue.size() >= MAX_ATTEMPTS) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Try again later.");
            queue.addLast(now);
        }
    }
}
