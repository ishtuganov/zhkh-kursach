package com.zhkh.controller;

import com.zhkh.dto.LoginRequest;
import com.zhkh.dto.LoginResponse;
import com.zhkh.dto.RegisterRequest;
import com.zhkh.entity.UserEntity;
import com.zhkh.repository.UserRepository;
import com.zhkh.service.AuditService;
import com.zhkh.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final EmailService emailService;

    // Временное хранилище подтверждений (в реальном проекте — в БД)
    private final ConcurrentHashMap<String, String> pendingConfirmations = new ConcurrentHashMap<>();

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        UserEntity user = userRepository.findByUsername(request.getUsername()).orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            auditService.log("Неудачная попытка входа", "Логин: " + request.getUsername());
            return ResponseEntity.status(401).body("Неверный логин или пароль");
        }

        if (!user.isEmailConfirmed()) {
            return ResponseEntity.status(403).body("Email не подтверждён. Проверьте почту.");
        }

        auditService.log("Вход в систему", "Пользователь: " + user.getFullName());
        return ResponseEntity.ok(LoginResponse.builder()
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(user.getRole())
                .build());
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        // Валидация
        if (userRepository.existsByUsername(request.getUsername())) {
            return ResponseEntity.badRequest().body("Пользователь с таким логином уже существует");
        }

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            return ResponseEntity.badRequest().body("Пароли не совпадают");
        }

        if (request.getPassword().length() < 4) {
            return ResponseEntity.badRequest().body("Пароль должен содержать минимум 4 символа");
        }

        String confirmationToken = UUID.randomUUID().toString();
        String fullEmail = request.getEmail() + request.getEmailDomain();

        UserEntity user = UserEntity.builder()
                .username(request.getUsername())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .email(fullEmail)
                .role("CALCULATOR")
                .emailConfirmed(false)
                .confirmationToken(confirmationToken)
                .build();

        userRepository.save(user);
        pendingConfirmations.put(confirmationToken, user.getUsername());

        // Отправка реального письма
        String confirmationLink = "http://localhost:5173/confirm?token=" + confirmationToken;
        emailService.sendConfirmationEmail(fullEmail, request.getFullName(), confirmationLink);

        auditService.log("Регистрация нового пользователя",
                "Логин: " + request.getUsername() + ", email: " + fullEmail);

        return ResponseEntity.ok("Регистрация успешна. На email отправлено письмо для подтверждения.");
    }

    @GetMapping("/confirm")
    public ResponseEntity<?> confirmEmail(@RequestParam String token) {
        String username = pendingConfirmations.get(token);
        if (username == null) {
            return ResponseEntity.badRequest().body("Недействительная или устаревшая ссылка подтверждения");
        }

        UserEntity user = userRepository.findByUsername(username).orElse(null);
        if (user == null) {
            return ResponseEntity.badRequest().body("Пользователь не найден");
        }

        user.setEmailConfirmed(true);
        userRepository.save(user);
        pendingConfirmations.remove(token);

        auditService.log("Подтверждение email", "Пользователь: " + username);

        return ResponseEntity.ok("Email подтверждён. Теперь вы можете войти.");
    }

    @GetMapping("/email-domains")
    public ResponseEntity<List<String>> getEmailDomains() {
        return ResponseEntity.ok(List.of("mail.ru", "gmail.com", "yandex.ru", "inbox.ru"));
    }
}