package com.zhkh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import javax.persistence.*;
import javax.validation.constraints.*;
import java.time.LocalDate;

@Entity
@Table(name = "readings")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Reading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "reading_id")
    private Long id;

    @JsonIgnore
    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @JsonIgnore
    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @NotNull
    @Column(name = "reading_date", nullable = false)
    private LocalDate readingDate;

    @NotNull
    @Column(name = "value", nullable = false)
    private Integer value;

    @Column(name = "type") // ИПУ или ОДПУ
    private String type;

    @Column(name = "account_id", insertable = false, updatable = false)
    private Long accountId;

    @Column(name = "service_id", insertable = false, updatable = false)
    private Long serviceId;
}