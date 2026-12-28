package com.bizrescue.dto;

public record AuthResponse(
    Long userId,
    Long businessId,
    String fullName,
    String businessName,
    String industry,
    String email,
    String role,
    String message
) {}
