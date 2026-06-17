package com.zhkh.service;

import com.zhkh.entity.Reading;
import com.zhkh.entity.Account;
import com.zhkh.entity.Service;
import com.zhkh.repository.ReadingRepository;
import com.zhkh.repository.AccountRepository;
import com.zhkh.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class ReadingService {

    private final ReadingRepository readingRepository;
    private final AccountRepository accountRepository;
    private final ServiceRepository serviceRepository;
    private final AuditService auditService;

    @Cacheable(value = "readings", key = "#accountId + '_' + #serviceId + '_' + #type")
    public List<Reading> findByAccountAndService(Long accountId, Long serviceId, String type) {
        return readingRepository.findByAccountIdAndServiceIdAndTypeOrderByReadingDateDesc(
                accountId, serviceId, type);
    }

    public List<Reading> findAll() {
        return readingRepository.findAll();
    }

    public List<Reading> findBatch(String period, Long serviceId, String type) {
        LocalDate startDate = LocalDate.parse(period + "-01");
        LocalDate endDate = startDate.plusMonths(1);

        if (serviceId != null) {
            return readingRepository.findByTypeAndReadingDateBetweenAndServiceId(type, startDate, endDate, serviceId);
        }
        return readingRepository.findByTypeAndReadingDateBetween(type, startDate, endDate);
    }

    @Transactional
    @CacheEvict(value = "readings", allEntries = true)
    public Reading saveReading(Long accountId, Long serviceId, Integer value,
                               String type, LocalDate readingDate) {
        String month = readingDate.toString().substring(0, 7);
        List<Reading> existing = readingRepository
                .findByAccountIdAndServiceIdAndTypeOrderByReadingDateDesc(accountId, serviceId, type);

        // 1. Проверить, есть ли уже показание за этот месяц — обновить
        if (!existing.isEmpty()) {
            Reading latest = existing.get(0);
            if (latest.getReadingDate().toString().startsWith(month)) {
                latest.setValue(value);
                Reading saved = readingRepository.save(latest);
                auditService.log("Обновление показаний",
                        String.format("%s, счет №%d, значение: %d", type, accountId, value));
                return saved;
            }
        }

        // 2. Проверить, что нет показаний за более поздние месяцы
        List<Reading> laterReadings = readingRepository
                .findByAccountIdAndServiceIdAndTypeAndReadingDateAfter(accountId, serviceId, type, readingDate);
        if (!laterReadings.isEmpty()) {
            String latestMonth = laterReadings.stream()
                    .map(r -> r.getReadingDate().toString().substring(0, 7))
                    .max(String::compareTo).orElse("");
            throw new IllegalArgumentException(
                    String.format("Нельзя ввести показания за %s. Есть более поздние показания за %s. " +
                            "Сначала удалите показания за %s.", month, latestMonth, latestMonth));
        }

        // 3. Проверить, что предыдущий месяц заполнен (если это не первый ввод)
        if (!existing.isEmpty()) {
            LocalDate prevMonth = readingDate.minusMonths(1);
            String prevMonthStr = prevMonth.toString().substring(0, 7);
            boolean hasPrevMonth = existing.stream()
                    .anyMatch(r -> r.getReadingDate().toString().startsWith(prevMonthStr));
            if (!hasPrevMonth) {
                throw new IllegalArgumentException(
                        String.format("Нельзя ввести показания за %s. Сначала введите показания за %s.", month, prevMonthStr));
            }
        }

        // 4. Проверить, что не меньше предыдущего
        if (!existing.isEmpty() && value < existing.get(0).getValue()) {
            throw new IllegalArgumentException(
                    String.format("Новое показание (%d) не может быть меньше предыдущего (%d)", value, existing.get(0).getValue()));
        }

        // 5. Создать новое
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Счет не найден"));
        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new RuntimeException("Услуга не найдена"));

        Reading reading = Reading.builder()
                .account(account)
                .service(service)
                .value(value)
                .type(type)
                .readingDate(readingDate)
                .build();

        Reading saved = readingRepository.save(reading);
        auditService.log("Сохранение показаний",
                String.format("%s, счет №%d, значение: %d", type, accountId, value));
        return saved;
    }

    public boolean canEditReading(Long accountId, Long serviceId, String type, String month) {
        LocalDate requestedDate = LocalDate.parse(month + "-01");
        List<Reading> laterReadings = readingRepository
                .findByAccountIdAndServiceIdAndTypeAndReadingDateAfter(
                        accountId, serviceId, type, requestedDate);
        return laterReadings.isEmpty();
    }

    @Transactional
    @CacheEvict(value = "readings", allEntries = true)
    public void saveBatch(List<Reading> readings) {
        for (Reading r : readings) {
            saveReading(r.getAccount().getId(), r.getService().getId(),
                    r.getValue(), r.getType(), r.getReadingDate());
        }
    }

    public String validateODPU(Long accountId, Long serviceId, Integer odpuValue, String month) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Счет не найден"));
        String house = account.getHouse();

        // Найти все счета в этом доме
        List<Account> houseAccounts = accountRepository.findByHouse(house);

        // Сумма ИПУ по этому дому и услуге за этот месяц
        int ipuSum = 0;
        String monthPrefix = month + "-";

        for (Account a : houseAccounts) {
            List<Reading> readings = readingRepository
                    .findByAccountIdAndServiceIdAndTypeOrderByReadingDateDesc(a.getId(), serviceId, "ИПУ");
            for (Reading r : readings) {
                if (r.getReadingDate().toString().startsWith(monthPrefix)) {
                    // Нашли ИПУ за этот месяц — нужно получить разницу с предыдущим
                    Reading prevReading = getPreviousReading(a.getId(), serviceId, "ИПУ", r.getReadingDate());
                    int prevValue = prevReading != null ? prevReading.getValue() : 0;
                    ipuSum += (r.getValue() - prevValue);
                    break;
                }
            }
        }

        // Найти предыдущее ОДПУ для вычисления потребления по дому
        Reading prevODPU = getPreviousReading(accountId, serviceId, "ОДПУ", LocalDate.parse(month + "-01"));
        int prevODPUValue = prevODPU != null ? prevODPU.getValue() : 0;
        int odpuConsumption = odpuValue - prevODPUValue;

        if (odpuConsumption < ipuSum) {
            return String.format(
                    "⚠ Внимание! Потребление по ОДПУ (%d) меньше суммы ИПУ (%d) по дому %s. ОДН = %d.",
                    odpuConsumption, ipuSum, house, odpuConsumption - ipuSum);
        }

        return null; // всё ок
    }

    private Reading getPreviousReading(Long accountId, Long serviceId, String type, LocalDate date) {
        List<Reading> readings = readingRepository
                .findByAccountIdAndServiceIdAndTypeOrderByReadingDateDesc(accountId, serviceId, type);
        for (Reading r : readings) {
            if (r.getReadingDate().isBefore(date)) {
                return r;
            }
        }
        return null;
    }
}