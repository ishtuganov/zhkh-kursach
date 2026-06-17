package com.zhkh.controller;

import com.zhkh.dto.ReadingRequest;
import com.zhkh.entity.Reading;
import com.zhkh.service.ReadingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/readings")
@RequiredArgsConstructor
public class ReadingController {

    private final ReadingService readingService;

    @GetMapping("/all")
    public ResponseEntity<List<Reading>> getAll() {
        return ResponseEntity.ok(readingService.findAll());
    }

    @GetMapping
    public ResponseEntity<List<Reading>> getByAccountAndService(
            @RequestParam Long accountId,
            @RequestParam Long serviceId,
            @RequestParam(defaultValue = "ИПУ") String type) {
        return ResponseEntity.ok(readingService.findByAccountAndService(accountId, serviceId, type));
    }

    @GetMapping("/can-edit")
    public ResponseEntity<Boolean> canEdit(
            @RequestParam Long accountId,
            @RequestParam Long serviceId,
            @RequestParam(defaultValue = "ИПУ") String type,
            @RequestParam String month) {
        return ResponseEntity.ok(readingService.canEditReading(accountId, serviceId, type, month));
    }

    @GetMapping("/batch")
    public ResponseEntity<List<Reading>> getBatch(
            @RequestParam String period,
            @RequestParam(required = false) Long serviceId,
            @RequestParam(defaultValue = "ИПУ") String type) {
        return ResponseEntity.ok(readingService.findBatch(period, serviceId, type));
    }

    @PostMapping
    public ResponseEntity<?> save(@Valid @RequestBody ReadingRequest request) {
        try {
            Reading saved = readingService.saveReading(
                    request.getAccountId(),
                    request.getServiceId(),
                    request.getValue(),
                    request.getType(),
                    request.getReadingDate());
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/batch")
    public ResponseEntity<?> saveBatch(@Valid @RequestBody List<ReadingRequest> requests) {
        try {
            int count = 0;
            List<String> errors = new ArrayList<>();

            for (ReadingRequest r : requests) {
                try {
                    readingService.saveReading(
                            r.getAccountId(), r.getServiceId(), r.getValue(),
                            r.getType(), r.getReadingDate());
                    count++;
                } catch (IllegalArgumentException e) {
                    errors.add(e.getMessage());
                }
            }

            Map<String, Object> response = new HashMap<>();
            response.put("saved", count);
            if (!errors.isEmpty()) {
                response.put("errors", errors);
            }
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        }
    }

    @GetMapping("/validate-odpu")
    public ResponseEntity<Map<String, String>> validateODPU(
            @RequestParam Long accountId,
            @RequestParam Long serviceId,
            @RequestParam Integer value,
            @RequestParam String month) {
        String warning = readingService.validateODPU(accountId, serviceId, value, month);
        Map<String, String> response = new HashMap<>();
        if (warning != null) {
            response.put("warning", warning);
        }
        return ResponseEntity.ok(response);
    }
}