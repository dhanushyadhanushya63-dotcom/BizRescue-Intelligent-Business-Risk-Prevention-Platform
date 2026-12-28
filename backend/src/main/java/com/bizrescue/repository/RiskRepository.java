package com.bizrescue.repository;

import com.bizrescue.model.Risk;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RiskRepository extends JpaRepository<Risk, Long> {
    List<Risk> findByBusinessIdOrderByScoreDescIdDesc(Long businessId);
}
