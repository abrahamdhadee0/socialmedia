package com.codingshuttle.linkedInProject.ConnectionsService.dto;

/** status: NONE | OUTGOING (I requested) | INCOMING (they requested me) | CONNECTED */
public record PersonStatusDto(Long userId, String name, String status) {
}
