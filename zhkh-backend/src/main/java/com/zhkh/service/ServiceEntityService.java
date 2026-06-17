package com.zhkh.service;

import com.zhkh.entity.Service;
import com.zhkh.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class ServiceEntityService {

    private final ServiceRepository serviceRepository;
    private final AuditService auditService;

    @Cacheable(value = "services")
    public List<Service> findAll() {
        return serviceRepository.findAll();
    }

    @Cacheable(value = "services", key = "#id")
    public Service findById(Long id) {
        return serviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Услуга не найдена: " + id));
    }

    @Transactional
    @CacheEvict(value = "services", allEntries = true)
    public Service create(Service service) {
        if (serviceRepository.findAll().stream()
                .anyMatch(s -> s.getName().equalsIgnoreCase(service.getName()))) {
            throw new RuntimeException("Услуга с таким наименованием уже существует");
        }

        if (service.getNormatives() != null) {
            service.getNormatives().forEach(n -> n.setService(service));
        }

        Service saved = serviceRepository.save(service);
        auditService.log("Добавление услуги", "Услуга: " + saved.getName());
        return saved;
    }

    @Transactional
    @CacheEvict(value = "services", allEntries = true)
    public Service update(Long id, Service data) {
        Service service = findById(id);
        service.setName(data.getName());
        service.setUnit(data.getUnit());
        service.setType(data.getType());

        service.getNormatives().clear();
        if (data.getNormatives() != null) {
            data.getNormatives().forEach(n -> {
                n.setService(service);
                service.getNormatives().add(n);
            });
        }

        Service saved = serviceRepository.save(service);
        auditService.log("Редактирование услуги", "Услуга: " + saved.getName());
        return saved;
    }

    @Transactional
    @CacheEvict(value = "services", allEntries = true)
    public void delete(Long id) {
        Service service = findById(id);
        auditService.log("Удаление услуги", "Услуга: " + service.getName());
        serviceRepository.deleteById(id);
    }
}