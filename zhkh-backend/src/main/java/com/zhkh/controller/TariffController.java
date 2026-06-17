package com.zhkh.controller;

import com.zhkh.entity.Tariff;
import com.zhkh.service.TariffService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/services/{serviceId}/tariffs")
@RequiredArgsConstructor
public class TariffController {

    private final TariffService tariffService;

    @GetMapping
    public ResponseEntity<List<Tariff>> getByService(@PathVariable Long serviceId) {
        return ResponseEntity.ok(tariffService.findByServiceId(serviceId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Tariff> update(@PathVariable Long serviceId,
                                         @PathVariable Long id,
                                         @Valid @RequestBody Tariff tariff) {
        return ResponseEntity.ok(tariffService.update(id, tariff));
    }

    @PostMapping
    public ResponseEntity<Tariff> create(@PathVariable Long serviceId,
                                         @Valid @RequestBody Tariff tariff) {
        return ResponseEntity.ok(tariffService.create(serviceId, tariff));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long serviceId,
                                       @PathVariable Long id) {
        tariffService.delete(id);
        return ResponseEntity.ok().build();
    }
}