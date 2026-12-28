package com.bizrescue.controller;

import com.bizrescue.model.AuditLog;
import com.bizrescue.model.Expense;
import com.bizrescue.model.Invoice;
import com.bizrescue.model.Sale;
import com.bizrescue.repository.AuditLogRepository;
import com.bizrescue.repository.ExpenseRepository;
import com.bizrescue.repository.InvoiceRepository;
import com.bizrescue.repository.SaleRepository;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class FinanceController {

    private final InvoiceRepository invoiceRepository;
    private final ExpenseRepository expenseRepository;
    private final SaleRepository saleRepository;
    private final AuditLogRepository auditLogRepository;

    public FinanceController(
        InvoiceRepository invoiceRepository,
        ExpenseRepository expenseRepository,
        SaleRepository saleRepository,
        AuditLogRepository auditLogRepository
    ) {
        this.invoiceRepository = invoiceRepository;
        this.expenseRepository = expenseRepository;
        this.saleRepository = saleRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping("/invoices")
    public List<Invoice> invoices(@RequestParam(defaultValue = "1") Long businessId) {
        return invoiceRepository.findByBusinessIdOrderByDaysOverdueDesc(businessId);
    }

    @PostMapping("/invoices/{id}/pay")
    public ResponseEntity<Invoice> markPaid(@PathVariable Long id) {
        return invoiceRepository.findById(id).map(inv -> {
            inv.setStatus("PAID");
            inv.setDaysOverdue(0);
            Invoice saved = invoiceRepository.save(inv);
            auditLogRepository.save(new AuditLog(
                saved.getBusinessId(),
                "API",
                "FINANCE",
                "Marked invoice " + saved.getInvoiceCode() + " as PAID"
            ));
            return ResponseEntity.ok(saved);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/expenses")
    public List<Expense> expenses(@RequestParam(defaultValue = "1") Long businessId) {
        return expenseRepository.findByBusinessIdOrderByActualAmountDesc(businessId);
    }

    @GetMapping("/sales")
    public List<Sale> sales(@RequestParam(defaultValue = "1") Long businessId) {
        return saleRepository.findByBusinessIdOrderByBranchAsc(businessId);
    }
}
