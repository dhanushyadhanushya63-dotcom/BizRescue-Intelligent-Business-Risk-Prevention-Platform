package com.bizrescue.service;

import com.bizrescue.dto.AuthResponse;
import com.bizrescue.dto.LoginRequest;
import com.bizrescue.dto.RegisterRequest;
import com.bizrescue.model.Business;
import com.bizrescue.model.User;
import com.bizrescue.repository.BusinessRepository;
import com.bizrescue.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final BusinessRepository businessRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
        BusinessRepository businessRepository,
        UserRepository userRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.businessRepository = businessRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }

        String industry = (req.industry() == null || req.industry().isBlank())
            ? "General Business"
            : req.industry().trim();

        Business business = businessRepository.save(new Business(req.businessName().trim(), industry));
        String hash = passwordEncoder.encode(req.password());
        User user = userRepository.save(new User(business, req.fullName().trim(), email, hash, "OWNER"));

        return new AuthResponse(
            user.getId(),
            business.getId(),
            user.getFullName(),
            business.getName(),
            business.getIndustry(),
            user.getEmail(),
            user.getRole(),
            "Account registered successfully."
        );
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new SecurityException("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new SecurityException("Invalid email or password.");
        }

        Business business = user.getBusiness();
        return new AuthResponse(
            user.getId(),
            business.getId(),
            user.getFullName(),
            business.getName(),
            business.getIndustry(),
            user.getEmail(),
            user.getRole(),
            "Signed in successfully."
        );
    }
}
