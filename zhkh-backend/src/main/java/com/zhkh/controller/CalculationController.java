package com.zhkh.controller;

import com.zhkh.dto.CalculationRequest;
import com.zhkh.entity.Charge;
import com.zhkh.service.CalculationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/calculations")
@RequiredArgsConstructor
public class CalculationController {

    private final CalculationService calculationService;

    @PostMapping
    public ResponseEntity<List<Charge>> calculate(@RequestBody CalculationRequest request) {
        List<Charge> charges = calculationService.calculateForPeriod(
                request.getPeriod(), request.getHouse());
        return ResponseEntity.ok(charges);
    }
}