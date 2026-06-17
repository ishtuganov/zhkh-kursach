package com.zhkh.service;

import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import javax.mail.internet.MimeMessage;
import javax.mail.util.ByteArrayDataSource;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Async
    public void sendConfirmationEmail(String to, String username, String confirmationLink) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("noreply-zhkh@gmail.com");
        message.setTo(to);
        message.setSubject("ЖКХ: Подтверждение регистрации");
        message.setText(String.format(
                "Здравствуйте, %s!\n\n" +
                        "Вы зарегистрировались в системе «ЖКХ: Начисление коммунальных платежей».\n\n" +
                        "Для подтверждения email перейдите по ссылке:\n%s\n\n" +
                        "Если вы не регистрировались — просто проигнорируйте это письмо.\n\n" +
                        "С уважением, администрация.",
                username, confirmationLink
        ));

        mailSender.send(message);
    }

    @Async
    public void sendSimpleEmail(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("noreply-zhkh@gmail.com");
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        mailSender.send(message);
    }

    @Async
    public void sendEmailWithAttachment(String to, String fullName, String period, String address, byte[] pdf, String filename) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom("noreply-zhkh@gmail.com");
            helper.setTo(to);
            helper.setSubject("ЕПД за " + period + " — " + address);
            helper.setText(String.format(
                    "Здравствуйте, %s!\n\n" +
                            "Ваш Единый платёжный документ за %s по адресу %s во вложении.\n\n" +
                            "С уважением, ЖКХ.",
                    fullName, period, address
            ));
            helper.addAttachment(filename, new ByteArrayDataSource(pdf, "application/pdf"));
            mailSender.send(message);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}