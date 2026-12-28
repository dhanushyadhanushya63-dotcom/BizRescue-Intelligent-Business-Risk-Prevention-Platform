package com.bizrescue.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "suppliers")
public class Supplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_id", nullable = false)
    private Long businessId = 1L;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(length = 80)
    private String category;

    @Column(name = "dependency_level", nullable = false, length = 20)
    private String dependencyLevel = "MEDIUM";

    @Column(name = "total_deliveries", nullable = false)
    private int totalDeliveries = 0;

    @Column(name = "late_deliveries", nullable = false)
    private int lateDeliveries = 0;

    @Column(name = "lead_days", nullable = false)
    private int leadDays = 5;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Supplier() {}

    public Long getId() { return id; }
    public Long getBusinessId() { return businessId; }
    public void setBusinessId(Long businessId) { this.businessId = businessId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDependencyLevel() { return dependencyLevel; }
    public void setDependencyLevel(String dependencyLevel) { this.dependencyLevel = dependencyLevel; }
    public int getTotalDeliveries() { return totalDeliveries; }
    public void setTotalDeliveries(int totalDeliveries) { this.totalDeliveries = totalDeliveries; }
    public int getLateDeliveries() { return lateDeliveries; }
    public void setLateDeliveries(int lateDeliveries) { this.lateDeliveries = lateDeliveries; }
    public int getLeadDays() { return leadDays; }
    public void setLeadDays(int leadDays) { this.leadDays = leadDays; }
    public Instant getCreatedAt() { return createdAt; }
}
