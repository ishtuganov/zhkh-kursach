package com.zhkh.dto;

import lombok.*;
import java.time.LocalDate;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
public class ReadingRequest {
    private Long accountId;
    private Long serviceId;
    private Integer value;
    private String type;   // ИПУ или ОДПУ
    private LocalDate readingDate;
}