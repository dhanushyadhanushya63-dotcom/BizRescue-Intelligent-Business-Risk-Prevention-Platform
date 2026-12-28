package com.bizrescue.service;

import org.springframework.stereotype.Service;

/**
 * Transparent, explainable rule-based risk scoring engine.
 * Score = Likelihood (1-5) x Impact (1-5) => 1-4 Low, 5-9 Medium, 10-16 High, 17-25 Critical.
 */
@Service
public class RiskEngineService {

    public int calculateLateRatePct(int lateDeliveries, int totalDeliveries) {
        if (totalDeliveries <= 0) return 0;
        return Math.min(100, (int) Math.round(((double) Math.max(0, lateDeliveries) / totalDeliveries) * 100));
    }

    public int supplierLikelihood(int lateRatePct) {
        if (lateRatePct >= 50) return 5;
        if (lateRatePct >= 35) return 4;
        if (lateRatePct >= 25) return 3;
        if (lateRatePct >= 10) return 2;
        return 1;
    }

    public int dependencyImpact(String dependencyLevel) {
        if (dependencyLevel == null) return 3;
        return switch (dependencyLevel.trim().toUpperCase()) {
            case "CRITICAL" -> 5;
            case "HIGH" -> 4;
            case "MEDIUM" -> 3;
            default -> 2;
        };
    }

    public String severityLabel(int score) {
        if (score >= 17) return "CRITICAL";
        if (score >= 10) return "HIGH";
        if (score >= 5) return "MEDIUM";
        return "LOW";
    }

    public String inventoryStatus(int quantity, int safeLevel, int excessLevel) {
        if (quantity < safeLevel) return "LOW";
        if (quantity > excessLevel) return "EXCESS";
        return "HEALTHY";
    }
}
