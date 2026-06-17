package com.zhkh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import javax.persistence.*;
import javax.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "tariffs")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Tariff {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "tariff_id")
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @Column(name = "service_id", insertable = false, updatable = false)
    private Long serviceId;

    @NotNull
    @Column(name = "price", precision = 12, scale = 2, nullable = false)
    @DecimalMin("0.01")
    @DecimalMax("10000.00")
    private BigDecimal price;

    @NotNull
    @Column(name = "date_from", nullable = false)
    private LocalDate dateFrom;

    @Column(name = "date_to")
    private LocalDate dateTo;

    public Long getServiceId() {
        if (serviceId != null) return serviceId;
        return service != null ? service.getId() : null;
    }
}