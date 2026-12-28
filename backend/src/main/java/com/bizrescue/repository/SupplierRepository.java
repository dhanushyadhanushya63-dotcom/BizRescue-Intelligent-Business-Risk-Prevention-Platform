package com.bizrescue.repository;

import com.bizrescue.model.Supplier;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    List<Supplier> findByBusinessIdOrderByIdDesc(Long businessId);
}
