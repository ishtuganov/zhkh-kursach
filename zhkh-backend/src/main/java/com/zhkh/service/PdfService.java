package com.zhkh.service;

import com.zhkh.entity.Account;
import com.zhkh.entity.Charge;
import com.zhkh.entity.Recalculation;
import com.zhkh.entity.Service;
import com.zhkh.repository.AccountRepository;
import com.zhkh.repository.ChargeRepository;
import com.zhkh.repository.RecalculationRepository;
import com.zhkh.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType0Font;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.List;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class PdfService {

    private final AccountRepository accountRepository;
    private final ChargeRepository chargeRepository;
    private final ServiceRepository serviceRepository;
    private final RecalculationRepository recalculationRepository;

    public byte[] generateEPD(Long accountId, String period) throws Exception {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Счёт не найден"));
        List<Charge> charges = chargeRepository.findByAccountIdAndPeriod(accountId, period);
        List<Recalculation> recalculations = recalculationRepository.findByAccountIdAndStatus(accountId, "Учтен");

        PDDocument document = new PDDocument();
        PDPage page = new PDPage();
        document.addPage(page);

        // Шрифт с поддержкой русского (нужен файл шрифта в resources)
        InputStream fontStream = getClass().getResourceAsStream("/fonts/DejaVuSans.ttf");
        PDType0Font font = PDType0Font.load(document, fontStream);

        PDPageContentStream content = new PDPageContentStream(document, page);
        float y = 750;

        content.setFont(font, 16);
        content.beginText();
        content.newLineAtOffset(50, y);
        content.showText("ЕДИНЫЙ ПЛАТЁЖНЫЙ ДОКУМЕНТ");
        content.endText();
        y -= 30;

        content.setFont(font, 12);
        content.beginText();
        content.newLineAtOffset(50, y);
        content.showText("Получатель: " + account.getOwnerName() + " | Счёт: " + account.getId());
        content.endText();
        y -= 20;

        content.beginText();
        content.newLineAtOffset(50, y);
        content.showText("Адрес: " + account.getAddress() + " | Период: " + period);
        content.endText();
        y -= 30;

        // Таблица
        content.beginText();
        content.newLineAtOffset(50, y);
        content.showText(String.format("%-25s %8s %8s %10s %10s", "Услуга", "Объём", "Тариф", "Начислено", "Перерасчёт"));
        content.endText();
        y -= 20;

        BigDecimal total = BigDecimal.ZERO;
        for (Charge c : charges) {
            Service s = serviceRepository.findById(c.getServiceId()).orElse(null);
            BigDecimal recalcSum = recalculations.stream()
                    .filter(r -> r.getServiceId().equals(c.getServiceId()))
                    .map(r -> r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal charged = c.getAmount().subtract(recalcSum);
            total = total.add(c.getAmount());

            content.beginText();
            content.newLineAtOffset(50, y);
            content.showText(String.format("%-25s %8s %8s %10s %10s",
                    s != null ? s.getName().substring(0, Math.min(24, s.getName().length())) : "?",
                    c.getVolume() + " " + (s != null ? s.getUnit() : ""),
                    c.getPrice() != null ? c.getPrice().toString() : "-",
                    charged.toString(),
                    recalcSum.toString()));
            content.endText();
            y -= 20;
        }

        y -= 10;
        content.beginText();
        content.newLineAtOffset(50, y);
        content.showText("ИТОГО: " + total.toString() + " руб.");
        content.endText();

        content.close();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        document.save(baos);
        document.close();

        return baos.toByteArray();
    }
}