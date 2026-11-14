package com.codingshuttle.linkedInProject.notification_service.controller;

import com.codingshuttle.linkedInProject.notification_service.dto.NotificationDto;
import com.codingshuttle.linkedInProject.notification_service.entity.Notification;
import com.codingshuttle.linkedInProject.notification_service.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The gateway's AuthenticationFilter validates the JWT and injects X-User-Id. */
@RestController
@RequestMapping("/core")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository notificationRepository;

    @GetMapping
    public ResponseEntity<List<NotificationDto>> list(@RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.ok(notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(n -> new NotificationDto(n.getId(), n.getMessage(), n.getCreatedAt(), Boolean.TRUE.equals(n.getSeen())))
                .toList());
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> readAll(@RequestHeader("X-User-Id") Long userId) {
        List<Notification> all = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        all.forEach(n -> n.setSeen(true));
        notificationRepository.saveAll(all);
        return ResponseEntity.noContent().build();
    }
}
