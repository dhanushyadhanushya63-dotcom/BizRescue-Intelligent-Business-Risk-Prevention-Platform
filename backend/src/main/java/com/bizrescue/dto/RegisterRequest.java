package com.bizrescue.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
    @NotBlank(message = "Full name is required")
    @Size(min = 2, max = 120)
    String fullName,

    @NotBlank(message = "Business name is required")
    @Size(min = 2, max = 160)
    String businessName,

    @Size(max = 100)
    String industry,

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 160)
    String email,

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 72, message = "Password must be at least 6 characters")
    String password
) {}
