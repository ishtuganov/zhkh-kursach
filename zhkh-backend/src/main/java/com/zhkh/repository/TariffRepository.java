package com.zhkh.repository;

import com.zhkh.entity.Tariff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TariffRepository extends JpaRepository<Tariff, Long> {

    @Query("SELECT t FROM Tariff t WHERE t.service.id = :serviceId " +
            "AND t.dateFrom <= :date AND (t.dateTo IS NULL OR t.dateTo >= :date) " +
            "ORDER BY t.dateFrom DESC")
    List<Tariff> findActiveTariff(@Param("serviceId") Long serviceId,
                                  @Param("date") LocalDate date);

    List<Tariff> findByServiceIdOrderByDateFromDesc(Long serviceId);
}