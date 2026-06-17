package com.zhkh.controller;

import com.zhkh.entity.AuditLog;
import com.zhkh.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
public class AuditController {

    private final AuditService auditService;

    @GetMapping
    public ResponseEntity<List<AuditLog>> getAll() {
        return ResponseEntity.ok(auditService.findAll());
    }

    @GetMapping("/search")
    public ResponseEntity<List<AuditLog>> search(@RequestParam String query) {
        return ResponseEntity.ok(auditService.search(query));
    }
}