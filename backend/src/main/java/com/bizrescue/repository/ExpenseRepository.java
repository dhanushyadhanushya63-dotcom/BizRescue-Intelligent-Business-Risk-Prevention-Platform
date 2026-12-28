package com.bizrescue.repository;

import com.bizrescue.model.Expense;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {
    List<Expense> findByBusinessIdOrderByActualAmountDesc(Long businessId);
}
