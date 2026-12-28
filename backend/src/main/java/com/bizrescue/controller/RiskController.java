package com.bizrescue.controller;

import com.bizrescue.model.AuditLog;
import com.bizrescue.model.Risk;
import com.bizrescue.model.RiskAction;
import com.bizrescue.repository.AuditLogRepository;
import com.bizrescue.repository.RiskActionRepository;
import com.bizrescue.repository.RiskRepository;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class RiskController {

    private final RiskRepository riskRepository;
    private final RiskActionRepository actionRepository;
    private final AuditLogRepository auditLogRepository;

    public RiskController(
        RiskRepository riskRepository,
        RiskActionRepository actionRepository,
        AuditLogRepository auditLogRepository
    ) {
        this.riskRepository = riskRepository;
        this.actionRepository = actionRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping("/risks")
    public List<Risk> risks(@RequestParam(defaultValue = "1") Long businessId) {
        return riskRepository.findByBusinessIdOrderByScoreDescIdDesc(businessId);
    }

    @PatchMapping("/risks/{id}/status")
    public ResponseEntity<Risk> updateRiskStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "RESOLVED").toUpperCase();
        return riskRepository.findById(id).map(risk -> {
            risk.setStatus(status);
            Risk saved = riskRepository.save(risk);
            auditLogRepository.save(new AuditLog(
                saved.getBusinessId(),
                "API",
                "ACTION",
                "Updated risk #" + saved.getId() + " status to " + status
            ));
            return ResponseEntity.ok(saved);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/actions")
    public List<RiskAction> actions(@RequestParam(defaultValue = "1") Long businessId) {
        return actionRepository.findByBusinessIdOrderByIdDesc(businessId);
    }

    @PostMapping("/actions")
    public ResponseEntity<RiskAction> createAction(@RequestBody RiskAction action) {
        if (action.getTitle() == null || action.getTitle().isBlank()) {
            throw new IllegalArgumentException("Action title is required.");
        }
        RiskAction saved = actionRepository.save(action);
        auditLogRepository.save(new AuditLog(
            saved.getBusinessId(),
            "API",
            "ACTION",
            "Assigned action: " + saved.getTitle() + " to " + saved.getOwnerName()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/actions/{id}/status")
    public ResponseEntity<RiskAction> updateActionStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "RESOLVED").toUpperCase();
        return actionRepository.findById(id).map(act -> {
            act.setStatus(status);
            RiskAction saved = actionRepository.save(act);
            auditLogRepository.save(new AuditLog(
                saved.getBusinessId(),
                "API",
                "ACTION",
                "Moved action #" + saved.getId() + " to " + status
            ));
            return ResponseEntity.ok(saved);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/audit-logs")
    public List<AuditLog> auditLogs(@RequestParam(defaultValue = "1") Long businessId) {
        return auditLogRepository.findTop50ByBusinessIdOrderByIdDesc(businessId);
    }
}
