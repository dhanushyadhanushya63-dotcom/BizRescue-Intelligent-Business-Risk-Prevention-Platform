package com.bizrescue.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "risks")
public class Risk {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_id", nullable = false)
    private Long businessId = 1L;

    @Column(nullable = false, length = 30)
    private String category;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false)
    private int likelihood;

    @Column(nullable = false)
    private int impact;

    @Column(nullable = false)
    private int score;

    @Column(nullable = false, length = 400)
    private String reason;

    @Column(length = 400)
    private String recommendation;

    @Column(nullable = false, length = 20)
    private String status = "OPEN";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Risk() {}

    public Risk(Long businessId, String category, String title, int likelihood, int impact, String reason, String recommendation) {
        this.businessId = businessId;
        this.category = category;
        this.title = title;
        this.likelihood = likelihood;
        this.impact = impact;
        this.score = likelihood * impact;
        this.reason = reason;
        this.recommendation = recommendation;
    }

    public Long getId() { return id; }
    public Long getBusinessId() { return businessId; }
    public void setBusinessId(Long businessId) { this.businessId = businessId; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public int getLikelihood() { return likelihood; }
    public void setLikelihood(int likelihood) { this.likelihood = likelihood; this.score = this.likelihood * this.impact; }
    public int getImpact() { return impact; }
    public void setImpact(int impact) { this.impact = impact; this.score = this.likelihood * this.impact; }
    public int getScore() { return score; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
