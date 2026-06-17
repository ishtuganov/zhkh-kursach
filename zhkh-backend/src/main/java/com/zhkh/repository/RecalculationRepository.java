package com.zhkh.repository;

import com.zhkh.entity.Recalculation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface RecalculationRepository extends JpaRepository<Recalculation, Long> {

    List<Recalculation> findByAccountId(Long accountId);

    List<Recalculation> findByAccountIdAndStatus(Long accountId, String status);

    List<Recalculation> findByStatus(String status);

    @Query("SELECT r FROM Recalculation r WHERE r.account.id = :accountId " +
            "AND r.service.id = :serviceId AND r.status = 'Учтен'")
    List<Recalculation> findApprovedByAccountAndService(
            @Param("accountId") Long accountId,
            @Param("serviceId") Long serviceId);
}