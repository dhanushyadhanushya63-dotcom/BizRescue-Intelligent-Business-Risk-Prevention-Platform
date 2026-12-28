package com.bizrescue.repository;

import com.bizrescue.model.Sale;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SaleRepository extends JpaRepository<Sale, Long> {
    List<Sale> findByBusinessIdOrderByBranchAsc(Long businessId);
}
