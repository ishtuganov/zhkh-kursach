package com.zhkh.dto;

import lombok.*;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
public class CalculationRequest {
    private String period;
    private String house;
}