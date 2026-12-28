package com.bizrescue.controller;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
            "platform", "BizRescue",
            "status", "UP",
            "version", "0.1.0-SNAPSHOT",
            "timestamp", Instant.now().toString(),
            "modules", List.of("suppliers", "inventory", "payments", "finance", "sales", "risks", "actions")
        );
    }
}
