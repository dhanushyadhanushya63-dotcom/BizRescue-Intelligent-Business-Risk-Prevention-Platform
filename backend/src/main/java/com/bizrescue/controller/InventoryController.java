package com.bizrescue.controller;

import com.bizrescue.model.AuditLog;
import com.bizrescue.model.InventoryItem;
import com.bizrescue.model.Risk;
import com.bizrescue.repository.AuditLogRepository;
import com.bizrescue.repository.InventoryItemRepository;
import com.bizrescue.repository.RiskRepository;
import com.bizrescue.service.RiskEngineService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryItemRepository inventoryRepository;
    private final RiskRepository riskRepository;
    private final AuditLogRepository auditLogRepository;
    private final RiskEngineService riskEngine;

    public InventoryController(
        InventoryItemRepository inventoryRepository,
        RiskRepository riskRepository,
        AuditLogRepository auditLogRepository,
        RiskEngineService riskEngine
    ) {
        this.inventoryRepository = inventoryRepository;
        this.riskRepository = riskRepository;
        this.auditLogRepository = auditLogRepository;
        this.riskEngine = riskEngine;
    }

    @GetMapping
    public List<InventoryItem> list(@RequestParam(defaultValue = "1") Long businessId) {
        return inventoryRepository.findByBusinessIdOrderByIdDesc(businessId);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@RequestBody InventoryItem item) {
        if (item.getSku() == null || item.getSku().isBlank() || item.getName() == null || item.getName().isBlank()) {
            throw new IllegalArgumentException("SKU and product name are required.");
        }
        if (inventoryRepository.existsByBusinessIdAndSkuIgnoreCase(item.getBusinessId(), item.getSku())) {
            throw new IllegalArgumentException("SKU already exists for this business.");
        }
        InventoryItem saved = inventoryRepository.save(item);
        String status = riskEngine.inventoryStatus(saved.getQuantity(), saved.getSafeLevel(), saved.getExcessLevel());

        if ("LOW".equals(status)) {
            riskRepository.save(new Risk(
                saved.getBusinessId(),
                "INVENTORY",
                saved.getName() + " below safe buffer (" + saved.getQuantity() + "/" + saved.getSafeLevel() + ")",
                saved.getQuantity() == 0 ? 5 : 4,
                saved.getDaysCover() <= 4 ? 4 : 3,
                saved.getDaysCover() + " days cover left vs safe level " + saved.getSafeLevel() + ".",
                "Place reorder for at least " + saved.getSafeLevel() + " units."
            ));
        }

        auditLogRepository.save(new AuditLog(
            saved.getBusinessId(),
            "API",
            "LOW".equals(status) ? "ALERT" : "SYSTEM",
            "Added inventory SKU " + saved.getSku() + " (" + status + ")"
        ));

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "item", saved,
            "status", status
        ));
    }

    @PostMapping("/{id}/restock")
    public ResponseEntity<InventoryItem> restock(
        @PathVariable Long id,
        @RequestParam(required = false) Integer quantity
    ) {
        return inventoryRepository.findById(id).map(item -> {
            int add = (quantity != null && quantity > 0) ? quantity : item.getSafeLevel();
            item.setQuantity(item.getQuantity() + add);
            item.setDaysCover(item.getDaysCover() + 14);
            InventoryItem updated = inventoryRepository.save(item);
            auditLogRepository.save(new AuditLog(
                updated.getBusinessId(),
                "API",
                "ACTION",
                "Restocked +" + add + " units of " + updated.getName()
            ));
            return ResponseEntity.ok(updated);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
}
