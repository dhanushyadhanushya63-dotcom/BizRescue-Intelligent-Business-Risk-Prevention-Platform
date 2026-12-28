package com.bizrescue;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.bizrescue.service.RiskEngineService;
import org.junit.jupiter.api.Test;

class RiskEngineServiceTest {

    private final RiskEngineService engine = new RiskEngineService();

    @Test
    void computesSupplierLateRateAndLikelihood() {
        int rate = engine.calculateLateRatePct(4, 10);
        assertEquals(40, rate);
        assertEquals(4, engine.supplierLikelihood(rate));
        assertEquals(4, engine.dependencyImpact("HIGH"));
        assertEquals("HIGH", engine.severityLabel(16));
        assertEquals("CRITICAL", engine.severityLabel(20));
    }

    @Test
    void handlesZeroDeliveriesSafely() {
        assertEquals(0, engine.calculateLateRatePct(2, 0));
        assertEquals(1, engine.supplierLikelihood(0));
    }

    @Test
    void classifiesInventoryStatus() {
        assertEquals("LOW", engine.inventoryStatus(42, 120, 400));
        assertEquals("EXCESS", engine.inventoryStatus(142, 40, 100));
        assertEquals("HEALTHY", engine.inventoryStatus(54, 30, 85));
    }
}
