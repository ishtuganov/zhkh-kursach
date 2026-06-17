package com.zhkh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import javax.persistence.*;
import javax.validation.constraints.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "charges")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Charge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "charge_id")
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @Column(name = "account_id", insertable = false, updatable = false)
    private Long accountId;

    @Column(name = "service_id", insertable = false, updatable = false)
    private Long serviceId;

    @Transient
    private Double price;

    @NotNull
    @Column(name = "period", nullable = false)
    private String period; // YYYY-MM

    @Column(name = "amount", precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "volume", precision = 15, scale = 2)
    private BigDecimal volume;

    @Column(name = "method")
    private String method; // По ИПУ, По нормативу, По площади

    @OneToMany(mappedBy = "charge", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Payment> payments = new ArrayList<>();
}