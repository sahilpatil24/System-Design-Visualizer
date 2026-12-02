package com.sdv.api.groq;

import java.util.List;

public record GroqRequest(String model, List<GroqMessage> messages, Integer max_tokens) {}
