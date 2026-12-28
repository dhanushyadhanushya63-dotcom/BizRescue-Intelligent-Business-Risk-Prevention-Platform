package com.bizrescue.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_id", nullable = false)
    private Long businessId = 1L;

    @Column(nullable = false, length = 120)
    private String actor;

    @Column(name = "action_type", nullable = false, length = 40)
    private String actionType;

    @Column(nullable = false, length = 400)
    private String description;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public AuditLog() {}

    public AuditLog(Long businessId, String actor, String actionType, String description) {
        this.businessId = businessId;
        this.actor = actor;
        this.actionType = actionType;
        this.description = description;
    }

    public Long getId() { return id; }
    public Long getBusinessId() { return businessId; }
    public String getActor() { return actor; }
    public String getActionType() { return actionType; }
    public String getDescription() { return description; }
    public Instant getCreatedAt() { return createdAt; }
}
