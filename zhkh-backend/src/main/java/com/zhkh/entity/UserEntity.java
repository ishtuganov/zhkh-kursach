package com.zhkh.entity;

import lombok.*;
import javax.persistence.*;

@Entity
@Table(name = "users")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long id;

    @Column(name = "username", nullable = false, unique = true)
    private String username;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "full_name")
    private String fullName;

    @Column(name = "email")
    private String email;

    @Column(name = "role")
    @Builder.Default
    private String role = "CALCULATOR";

    @Column(name = "email_confirmed")
    @Builder.Default
    private boolean emailConfirmed = false;

    @Column(name = "confirmation_token")
    private String confirmationToken;
}