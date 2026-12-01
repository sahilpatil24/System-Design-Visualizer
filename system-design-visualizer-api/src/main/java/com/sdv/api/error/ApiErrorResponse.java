package com.sdv.api.error;

public record ApiErrorResponse(int status, String message, String path) {
}
