package com.zhkh.controller;

import com.zhkh.dto.RecalculationRequest;
import com.zhkh.entity.Recalculation;
import com.zhkh.service.RecalculationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recalculations")
@RequiredArgsConstructor
public class RecalculationController {

    private final RecalculationService recalculationService;

    @GetMapping
    public ResponseEntity<List<Recalculation>> getAll() {
        return ResponseEntity.ok(recalculationService.findAll());
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<Recalculation>> getByAccount(@PathVariable Long accountId) {
        return ResponseEntity.ok(recalculationService.findByAccount(accountId));
    }

    @PostMapping
    public ResponseEntity<Recalculation> create(@RequestBody RecalculationRequest request) {
        Recalculation r = Recalculation.builder()
                .dateFrom(request.getDateFrom())
                .dateTo(request.getDateTo())
                .amount(request.getAmount())
                .reason(request.getReason())
                .comment(request.getComment())
                .status("Новый")
                .build();
        return ResponseEntity.ok(
                recalculationService.create(r, request.getAccountId(), request.getServiceId()));
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<Recalculation> approve(@PathVariable Long id) {
        return ResponseEntity.ok(recalculationService.approve(id));
    }
}