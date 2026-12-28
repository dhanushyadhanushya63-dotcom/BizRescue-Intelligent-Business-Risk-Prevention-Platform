package com.bizrescue.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "sales")
public class Sale {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_id", nullable = false)
    private Long businessId = 1L;

    @Column(nullable = false, length = 120)
    private String branch;

    @Column(name = "product_line", length = 120)
    private String productLine;

    @Column(name = "q3_revenue", nullable = false, precision = 14, scale = 2)
    private BigDecimal q3Revenue;

    @Column(name = "q4_revenue", nullable = false, precision = 14, scale = 2)
    private BigDecimal q4Revenue;

    public Sale() {}

    public Long getId() { return id; }
    public Long getBusinessId() { return businessId; }
    public void setBusinessId(Long businessId) { this.businessId = businessId; }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public String getProductLine() { return productLine; }
    public void setProductLine(String productLine) { this.productLine = productLine; }
    public BigDecimal getQ3Revenue() { return q3Revenue; }
    public void setQ3Revenue(BigDecimal q3Revenue) { this.q3Revenue = q3Revenue; }
    public BigDecimal getQ4Revenue() { return q4Revenue; }
    public void setQ4Revenue(BigDecimal q4Revenue) { this.q4Revenue = q4Revenue; }
}
