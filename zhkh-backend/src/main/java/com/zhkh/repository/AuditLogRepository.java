package com.zhkh.repository;

import com.zhkh.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("SELECT a FROM AuditLog a WHERE " +
            "LOWER(a.action) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(a.username) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(a.details) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "ORDER BY a.timestamp DESC")
    List<AuditLog> search(@Param("search") String search);
}