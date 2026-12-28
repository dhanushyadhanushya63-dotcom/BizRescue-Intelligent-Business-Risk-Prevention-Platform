package com.bizrescue.controller;

import com.bizrescue.model.Invoice;
import com.bizrescue.model.Risk;
import com.bizrescue.repository.InventoryItemRepository;
import com.bizrescue.repository.InvoiceRepository;
import com.bizrescue.repository.RiskRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final RiskRepository riskRepository;
    private final InventoryItemRepository inventoryRepository;
    private final InvoiceRepository invoiceRepository;

    public DashboardController(
        RiskRepository riskRepository,
        InventoryItemRepository inventoryRepository,
        InvoiceRepository invoiceRepository
    ) {
        this.riskRepository = riskRepository;
        this.inventoryRepository = inventoryRepository;
        this.invoiceRepository = invoiceRepository;
    }

    @GetMapping("/summary")
    public Map<String, Object> summary(@RequestParam(defaultValue = "1") Long businessId) {
        List<Risk> openRisks = riskRepository.findByBusinessIdOrderByScoreDescIdDesc(businessId)
            .stream().filter(r -> !"RESOLVED".equalsIgnoreCase(r.getStatus())).toList();

        long critical = openRisks.stream().filter(r -> r.getScore() >= 17).count();
        long high = openRisks.stream().filter(r -> r.getScore() >= 10 && r.getScore() < 17).count();

        long lowStock = inventoryRepository.findByBusinessIdOrderByIdDesc(businessId)
            .stream().filter(i -> i.getQuantity() < i.getSafeLevel()).count();

        List<Invoice> overdue = invoiceRepository.findByBusinessIdOrderByDaysOverdueDesc(businessId)
            .stream().filter(inv -> "OVERDUE".equalsIgnoreCase(inv.getStatus())).toList();

        BigDecimal overdueAmount = overdue.stream()
            .map(Invoice::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        double avgScore = openRisks.isEmpty() ? 0 : openRisks.stream().mapToInt(Risk::getScore).average().orElse(0);
        int riskIndex = Math.min(100, (int) Math.round((avgScore / 25.0) * 100 + critical * 4));

        return Map.of(
            "businessId", businessId,
            "activeRisks", openRisks.size(),
            "critical", critical,
            "high", high,
            "lowStock", lowStock,
            "overdueCount", overdue.size(),
            "overdueAmount", overdueAmount,
            "riskIndex", riskIndex
        );
    }
}
