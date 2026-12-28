package com.bizrescue.controller;

import com.bizrescue.model.AuditLog;
import com.bizrescue.model.Risk;
import com.bizrescue.model.Supplier;
import com.bizrescue.repository.AuditLogRepository;
import com.bizrescue.repository.RiskRepository;
import com.bizrescue.repository.SupplierRepository;
import com.bizrescue.service.RiskEngineService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {

    private final SupplierRepository supplierRepository;
    private final RiskRepository riskRepository;
    private final AuditLogRepository auditLogRepository;
    private final RiskEngineService riskEngine;

    public SupplierController(
        SupplierRepository supplierRepository,
        RiskRepository riskRepository,
        AuditLogRepository auditLogRepository,
        RiskEngineService riskEngine
    ) {
        this.supplierRepository = supplierRepository;
        this.riskRepository = riskRepository;
        this.auditLogRepository = auditLogRepository;
        this.riskEngine = riskEngine;
    }

    @GetMapping
    public List<Supplier> list(@RequestParam(defaultValue = "1") Long businessId) {
        return supplierRepository.findByBusinessIdOrderByIdDesc(businessId);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(
        @RequestBody Supplier input,
        @RequestParam(defaultValue = "30") int lateThresholdPct
    ) {
        if (input.getName() == null || input.getName().isBlank()) {
            throw new IllegalArgumentException("Supplier name is required.");
        }
        int total = Math.max(1, input.getTotalDeliveries());
        int late = Math.min(total, Math.max(0, input.getLateDeliveries()));
        input.setTotalDeliveries(total);
        input.setLateDeliveries(late);
        input.setDependencyLevel(input.getDependencyLevel() == null ? "MEDIUM" : input.getDependencyLevel().toUpperCase());
        Supplier saved = supplierRepository.save(input);

        int lateRate = riskEngine.calculateLateRatePct(late, total);
        Risk createdRisk = null;
        if (lateRate > lateThresholdPct) {
            int l = riskEngine.supplierLikelihood(lateRate);
            int i = riskEngine.dependencyImpact(saved.getDependencyLevel());
            createdRisk = riskRepository.save(new Risk(
                saved.getBusinessId(),
                "SUPPLIER",
                saved.getName() + " late delivery rate hit " + lateRate + "%",
                l,
                i,
                late + " late out of " + total + " total (threshold: " + lateThresholdPct + "%).",
                "Review SLA terms and onboard a backup supplier."
            ));
        }

        auditLogRepository.save(new AuditLog(
            saved.getBusinessId(),
            "API",
            createdRisk != null ? "ALERT" : "SYSTEM",
            "Added supplier " + saved.getName() + " (" + lateRate + "% late rate)"
        ));

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "supplier", saved,
            "lateRatePct", lateRate,
            "riskFlagged", createdRisk != null
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!supplierRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        supplierRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
