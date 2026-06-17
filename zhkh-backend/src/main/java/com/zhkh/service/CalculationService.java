package com.zhkh.service;

import com.zhkh.entity.*;
import com.zhkh.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class CalculationService {

    private final AccountRepository accountRepository;
    private final ServiceRepository serviceRepository;
    private final TariffService tariffService;
    private final ReadingRepository readingRepository;
    private final ChargeRepository chargeRepository;
    private final RecalculationRepository recalculationRepository;
    private final AuditService auditService;

    @Transactional
    public List<Charge> calculateForPeriod(String period, String houseFilter) {
        List<Account> accounts;
        if (houseFilter == null || houseFilter.isBlank() || houseFilter.equals("all")) {
            accounts = accountRepository.findAll();
        } else {
            accounts = accountRepository.findByHouse(houseFilter);
        }

        // Удалить старые начисления за этот период
        for (Account a : accounts) {
            chargeRepository.deleteByAccountIdAndPeriod(a.getId(), period);
        }

        List<Service> services = serviceRepository.findAll();
        List<Charge> result = new ArrayList<>();
        LocalDate calcDate = LocalDate.parse(period + "-01");

        for (Account account : accounts) {
            for (Service service : services) {
                Charge charge = calculateCharge(account, service, period, calcDate);
                if (charge != null) {
                    result.add(charge);
                }
            }
        }

        chargeRepository.saveAll(result);
        auditService.log("Массовый расчет квартплаты",
                String.format("Период: %s, дом: %s, начислений: %d", period,
                        houseFilter != null ? houseFilter : "все", result.size()));
        return result;
    }

    private Charge calculateCharge(Account account, Service service,
                                   String period, LocalDate calcDate) {
        BigDecimal volume;
        String method;

        if ("Жилищная".equals(service.getType()) || "Взнос на капремонт".equals(service.getType())) {
            // Пункты 4, 5: расчет по площади
            volume = account.getArea();
            method = "По площади";
        } else {
            // Пункт 3: коммунальные услуги
            List<Reading> readings = readingRepository
                    .findByAccountIdAndServiceIdAndTypeOrderByReadingDateDesc(
                            account.getId(), service.getId(), "ИПУ");

            if (!readings.isEmpty() && readings.get(0).getReadingDate().getMonth() == calcDate.getMonth()) {
                // Есть показания ИПУ за этот месяц
                Reading current = readings.get(0);
                BigDecimal prevValue = readings.size() > 1
                        ? BigDecimal.valueOf(readings.get(1).getValue())
                        : BigDecimal.ZERO;
                volume = BigDecimal.valueOf(current.getValue()).subtract(prevValue);
                method = "По ИПУ";
            } else {
                // По нормативу (упрощённо)
                volume = BigDecimal.valueOf(account.getResidents() != null ? account.getResidents() : 1);
                method = "По нормативу";
            }
        }

        if (volume.compareTo(BigDecimal.ZERO) <= 0) return null;

        Tariff tariff = tariffService.findActive(service.getId(), calcDate);
        BigDecimal amount = volume.multiply(tariff.getPrice());


        // Применить перерасчеты (пункт 6)
        List<Recalculation> recalculations = recalculationRepository
                .findApprovedByAccountAndService(account.getId(), service.getId());
        BigDecimal recalcSum = recalculations.stream()
                .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        amount = amount.add(recalcSum);
        if (recalcSum.compareTo(BigDecimal.ZERO) != 0) {
            method += " + перерасчет";
        }

        amount = amount.setScale(2, RoundingMode.HALF_UP);

        Charge charge = Charge.builder()
                .account(account)
                .service(service)
                .period(period)
                .volume(volume.setScale(2, RoundingMode.HALF_UP))
                .amount(amount)
                .method(method)
                .build();

        charge.setAccountId(account.getId());
        charge.setServiceId(service.getId());
        charge.setPrice(tariff.getPrice().doubleValue());

        return charge;
    }
}