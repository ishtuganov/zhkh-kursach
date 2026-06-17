package com.zhkh.service;

import com.zhkh.entity.AuditLog;
import com.zhkh.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    @Async
    @Transactional
    public void log(String action, String details) {
        AuditLog log = AuditLog.builder()
                .action(action)
                .details(details)
                .username(getCurrentUsername())
                .build();
        auditLogRepository.save(log);
    }

    public List<AuditLog> findAll() {
        return auditLogRepository.findAll();
    }

    public List<AuditLog> search(String query) {
        return auditLogRepository.search(query);
    }

    private String getCurrentUsername() {
        return "system";
    }
}