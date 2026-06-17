package com.zhkh.service;

import com.zhkh.entity.Recalculation;
import com.zhkh.entity.Account;
import com.zhkh.entity.Service;
import com.zhkh.repository.RecalculationRepository;
import com.zhkh.repository.AccountRepository;
import com.zhkh.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class RecalculationService {

    private final RecalculationRepository recalculationRepository;
    private final AccountRepository accountRepository;
    private final ServiceRepository serviceRepository;
    private final AuditService auditService;

    @Cacheable(value = "recalculations", key = "#accountId")
    public List<Recalculation> findByAccount(Long accountId) {
        return recalculationRepository.findByAccountId(accountId);
    }

    public List<Recalculation> findAll() {
        return recalculationRepository.findAll();
    }

    @Transactional
    @CacheEvict(value = "recalculations", allEntries = true)
    public Recalculation create(Recalculation recalculation, Long accountId, Long serviceId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Счет не найден"));
        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Услуга не найдена"));

        recalculation.setAccount(account);
        recalculation.setService(service);
        recalculation.setAccountId(accountId);
        recalculation.setServiceId(serviceId);
        Recalculation saved = recalculationRepository.save(recalculation);
        auditService.log("Добавление перерасчета",
                String.format("Счет №%d, услуга: %s, сумма: %.2f, причина: %s",
                        accountId, service.getName(), recalculation.getAmount(), recalculation.getReason()));
        return saved;
    }

    @Transactional
    @CacheEvict(value = "recalculations", allEntries = true)
    public Recalculation approve(Long id) {
        Recalculation r = recalculationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Перерасчет не найден"));
        r.setStatus("Учтен");
        auditService.log("Утверждение перерасчета", "Перерасчет №" + id);
        return recalculationRepository.save(r);
    }
}