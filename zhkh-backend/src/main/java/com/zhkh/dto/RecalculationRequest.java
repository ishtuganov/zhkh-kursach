package com.zhkh.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
public class RecalculationRequest {
    private Long accountId;
    private Long serviceId;
    private LocalDate dateFrom;
    private LocalDate dateTo;
    private BigDecimal amount;
    private String reason;
    private String comment;
}