package com.zhkh.controller;

import com.zhkh.service.EmailService;
import com.zhkh.service.PdfService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import javax.mail.util.ByteArrayDataSource;
import java.util.Map;

@RestController
@RequestMapping("/api/epd")
@RequiredArgsConstructor
public class EPDController {

    private final EmailService emailService;
    private final PdfService pdfService;

    @PostMapping("/send-email")
    public ResponseEntity<?> sendEmail(@RequestBody Map<String, Object> request) {
        try {
            String email = (String) request.get("email");
            String fullName = (String) request.get("fullName");
            String period = (String) request.get("period");
            String address = (String) request.get("address");
            Long accountId = Long.valueOf(String.valueOf(request.get("accountId")));

            byte[] pdf = pdfService.generateEPD(accountId, period);
            String filename = "EPD_" + period + "_" + accountId + ".pdf";

            emailService.sendEmailWithAttachment(email, fullName, period, address, pdf, filename);
            return ResponseEntity.ok(Map.of("status", "sent"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}