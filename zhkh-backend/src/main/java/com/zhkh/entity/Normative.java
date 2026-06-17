package com.zhkh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import javax.persistence.*;
import javax.validation.constraints.DecimalMax;

@Entity
@Table(name = "normatives")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Normative {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "normative_id")
    private Long id;

    @Column(name = "type", length = 50)
    private String type;

    @Column(name = "value")
    @DecimalMax("1000.00")
    private Double value;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id")
    private Service service;
}