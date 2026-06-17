package com.zhkh.repository;

import com.zhkh.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByChargeId(Long chargeId);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.charge.id = :chargeId")
    Double sumByChargeId(@Param("chargeId") Long chargeId);
}