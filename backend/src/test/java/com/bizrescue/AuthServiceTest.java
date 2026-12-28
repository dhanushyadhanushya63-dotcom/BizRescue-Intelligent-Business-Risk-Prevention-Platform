package com.bizrescue;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.bizrescue.dto.AuthResponse;
import com.bizrescue.dto.LoginRequest;
import com.bizrescue.dto.RegisterRequest;
import com.bizrescue.model.Business;
import com.bizrescue.model.User;
import com.bizrescue.repository.BusinessRepository;
import com.bizrescue.repository.UserRepository;
import com.bizrescue.service.AuthService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private BusinessRepository businessRepository;

    @Mock
    private UserRepository userRepository;

    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @InjectMocks
    private AuthService authService;

    @Test
    void registerHashesPasswordAndCreatesBusiness() {
        when(userRepository.existsByEmailIgnoreCase("owner@apex.io")).thenReturn(false);
        when(businessRepository.save(any(Business.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        RegisterRequest req = new RegisterRequest("Arun Kumar", "Apex Retail", "Retail", "Owner@Apex.io", "Secure@123");
        AuthResponse res = authService.register(req);

        assertEquals("owner@apex.io", res.email());
        assertEquals("Apex Retail", res.businessName());
        assertEquals("OWNER", res.role());
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("dup@apex.io")).thenReturn(true);
        RegisterRequest req = new RegisterRequest("Arun", "Apex", "Retail", "dup@apex.io", "Secure@123");
        assertThrows(IllegalArgumentException.class, () -> authService.register(req));
    }

    @Test
    void loginRejectsWrongPassword() {
        Business biz = new Business("Apex", "Retail");
        User user = new User(biz, "Arun", "owner@apex.io", passwordEncoder.encode("RightPass1"), "OWNER");
        when(userRepository.findByEmailIgnoreCase("owner@apex.io")).thenReturn(Optional.of(user));

        assertThrows(SecurityException.class, () -> authService.login(new LoginRequest("owner@apex.io", "WrongPass")));
    }
}
