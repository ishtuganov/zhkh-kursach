package com.zhkh.service;

import com.zhkh.entity.Account;
import com.zhkh.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final AuditService auditService;

    @Cacheable(value = "accounts")
    public List<Account> findAll() {
        return accountRepository.findAll();
    }

    @Cacheable(value = "accounts", key = "#id")
    public Account findById(Long id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Счет не найден: " + id));
    }

    public List<Account> search(String query) {
        return accountRepository.search(query);
    }

    @Transactional
    @CacheEvict(value = "accounts", allEntries = true)
    public Account create(Account account) {
        Account saved = accountRepository.save(account);
        auditService.log("Создание лицевого счета", "Счет №" + saved.getId() + ", " + saved.getAddress());
        return saved;
    }

    @Transactional
    @CacheEvict(value = "accounts", allEntries = true)
    public Account update(Long id, Account data) {
        Account account = findById(id);
        account.setAddress(data.getAddress());
        account.setOwnerName(data.getOwnerName());
        account.setArea(data.getArea());
        account.setResidents(data.getResidents());
        account.setEmail(data.getEmail());
        account.setHouse(data.getHouse());
        account.setApartment(data.getApartment());
        Account saved = accountRepository.save(account);
        auditService.log("Редактирование лицевого счета", "Счет №" + id + ", " + saved.getAddress());
        return saved;
    }

    @Transactional
    @CacheEvict(value = "accounts", allEntries = true)
    public void delete(Long id) {
        Account account = findById(id);
        auditService.log("Удаление лицевого счета", "Счет №" + id + ", " + account.getAddress());
        accountRepository.deleteById(id);
    }

    @Transactional
    @CacheEvict(value = "accounts", allEntries = true)
    public Account updateEpdFile(Long id, String epdFile) {
        Account account = findById(id);
        account.setEpdFile(epdFile);
        return accountRepository.save(account);
    }
}