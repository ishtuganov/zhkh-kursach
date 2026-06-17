package com.zhkh.service;

import com.zhkh.entity.Tariff;
import com.zhkh.repository.TariffRepository;
import com.zhkh.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class TariffService {

    private final TariffRepository tariffRepository;
    private final ServiceRepository serviceRepository;
    private final AuditService auditService;

    @Cacheable(value = "tariffs")
    public List<Tariff> findByServiceId(Long serviceId) {
        return tariffRepository.findByServiceIdOrderByDateFromDesc(serviceId);
    }

    @Cacheable(value = "tariffs", key = "#serviceId + '_' + #date.toString()")
    public Tariff findActive(Long serviceId, LocalDate date) {
        return tariffRepository.findActiveTariff(serviceId, date)
                .stream()
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Тариф не найден для услуги " + serviceId + " на " + date));
    }

    @Transactional
    @CacheEvict(value = "tariffs", allEntries = true)
    public Tariff update(Long id, Tariff data) {
        Tariff tariff = tariffRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Тариф не найден: " + id));
        tariff.setPrice(data.getPrice());
        tariff.setDateFrom(data.getDateFrom());
        tariff.setDateTo(data.getDateTo());
        Tariff saved = tariffRepository.save(tariff);
        auditService.log("Обновление тарифа", "Тариф №" + id + ", цена: " + saved.getPrice());
        return saved;
    }

    @Transactional
    @CacheEvict(value = "tariffs", allEntries = true)
    public Tariff create(Long serviceId, Tariff tariff) {
        com.zhkh.entity.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Услуга не найдена"));
        tariff.setService(service);
        Tariff saved = tariffRepository.save(tariff);
        auditService.log("Добавление тарифа", "Услуга: " + service.getName() + ", цена: " + saved.getPrice());
        return saved;
    }

    @Transactional
    @CacheEvict(value = "tariffs", allEntries = true)
    public void delete(Long id) {
        tariffRepository.deleteById(id);
        auditService.log("Удаление тарифа", "Тариф №" + id);
    }
}