package com.zhkh.repository;

import com.zhkh.entity.Reading;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ReadingRepository extends JpaRepository<Reading, Long> {

    List<Reading> findByAccountIdAndType(Long accountId, String type);

    @Query("SELECT r FROM Reading r WHERE r.account.id = :accountId " +
            "AND r.service.id = :serviceId AND r.type = :type " +
            "AND r.readingDate > :date ORDER BY r.readingDate DESC")
    List<Reading> findByAccountIdAndServiceIdAndTypeAndReadingDateAfter(
            @Param("accountId") Long accountId,
            @Param("serviceId") Long serviceId,
            @Param("type") String type,
            @Param("date") LocalDate date);

    @Query("SELECT r FROM Reading r WHERE r.account.id = :accountId " +
            "AND r.service.id = :serviceId AND r.readingDate < :date " +
            "ORDER BY r.readingDate DESC")
    List<Reading> findPreviousReading(@Param("accountId") Long accountId,
                                      @Param("serviceId") Long serviceId,
                                      @Param("date") LocalDate date);

    @Query("SELECT r FROM Reading r WHERE r.account.id = :accountId " +
            "AND r.service.id = :serviceId AND r.type = :type " +
            "ORDER BY r.readingDate DESC")
    List<Reading> findLatestByAccountAndService(
            @Param("accountId") Long accountId,
            @Param("serviceId") Long serviceId,
            @Param("type") String type);

    List<Reading> findByTypeAndReadingDateBetween(String type, LocalDate start, LocalDate end);

    List<Reading> findByTypeAndReadingDateBetweenAndServiceId(String type, LocalDate start, LocalDate end, Long serviceId);

    List<Reading> findByAccountIdAndServiceIdAndTypeOrderByReadingDateDesc(
            Long accountId, Long serviceId, String type);
}