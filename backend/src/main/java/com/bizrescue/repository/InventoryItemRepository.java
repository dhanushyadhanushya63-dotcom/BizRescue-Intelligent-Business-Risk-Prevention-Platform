package com.bizrescue.repository;

import com.bizrescue.model.InventoryItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryItemRepository extends JpaRepository<InventoryItem, Long> {
    List<InventoryItem> findByBusinessIdOrderByIdDesc(Long businessId);
    boolean existsByBusinessIdAndSkuIgnoreCase(Long businessId, String sku);
}
