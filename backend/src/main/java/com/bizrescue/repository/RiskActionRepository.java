package com.bizrescue.repository;

import com.bizrescue.model.RiskAction;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RiskActionRepository extends JpaRepository<RiskAction, Long> {
    List<RiskAction> findByBusinessIdOrderByIdDesc(Long businessId);
}
