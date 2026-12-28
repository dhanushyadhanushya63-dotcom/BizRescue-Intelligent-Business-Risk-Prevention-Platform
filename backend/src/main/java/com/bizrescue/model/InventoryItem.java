package com.bizrescue.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "inventory_items")
public class InventoryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_id", nullable = false)
    private Long businessId = 1L;

    @Column(nullable = false, length = 64)
    private String sku;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(length = 80)
    private String category;

    @Column(nullable = false)
    private int quantity = 0;

    @Column(name = "safe_level", nullable = false)
    private int safeLevel = 10;

    @Column(name = "excess_level", nullable = false)
    private int excessLevel = 200;

    @Column(name = "days_cover", nullable = false)
    private int daysCover = 0;

    @Column(name = "unit_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitCost = BigDecimal.ZERO;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public InventoryItem() {}

    public Long getId() { return id; }
    public Long getBusinessId() { return businessId; }
    public void setBusinessId(Long businessId) { this.businessId = businessId; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; this.updatedAt = Instant.now(); }
    public int getSafeLevel() { return safeLevel; }
    public void setSafeLevel(int safeLevel) { this.safeLevel = safeLevel; }
    public int getExcessLevel() { return excessLevel; }
    public void setExcessLevel(int excessLevel) { this.excessLevel = excessLevel; }
    public int getDaysCover() { return daysCover; }
    public void setDaysCover(int daysCover) { this.daysCover = daysCover; }
    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }
    public Instant getUpdatedAt() { return updatedAt; }
}
