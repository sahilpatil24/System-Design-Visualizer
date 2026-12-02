package com.sdv.api.review;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ReviewRateLimiter {
    private static final Duration WINDOW = Duration.ofHours(1);
    private final int limit;
    private final Map<String, Deque<Instant>> attempts = new ConcurrentHashMap<>();

    public ReviewRateLimiter(@Value("${review.max-uncached-per-hour:10}") int limit) {
        this.limit = limit;
    }

    public void checkAndRecord(String username) {
        Instant now = Instant.now();
        Deque<Instant> queue = attempts.computeIfAbsent(username, ignored -> new ArrayDeque<>());
        synchronized (queue) {
            while (!queue.isEmpty() && queue.peekFirst().isBefore(now.minus(WINDOW))) queue.removeFirst();
            if (queue.size() >= limit) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "You've reached the hourly limit for new diagram reviews. Try again later.");
            }
            queue.addLast(now);
        }
    }
}
