package com.vaultpulse.payops.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pg_ticket_messages")
public class PgTicketMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String senderRole;    // CUSTOMER | ADMIN
    private String senderName;
    private String senderEmail;
    private String roomNumber;
    private String category;      // MESSAGE | COMPLAINT | FEEDBACK | LEAVE_REQUEST | RENT_PAYMENT
    private String content;
    private String adminReply;
    private String status;        // OPEN | RESOLVED
    private String createdAt;

    @PrePersist
    public void initDefaults() {
        this.createdAt = LocalDateTime.now().toString().substring(0, 19).replace("T", " ");
        if (this.category == null || this.category.isBlank()) this.category = "MESSAGE";
        if (this.status == null || this.status.isBlank()) this.status = "OPEN";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSenderRole() { return senderRole; }
    public void setSenderRole(String senderRole) { this.senderRole = senderRole; }

    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }

    public String getSenderEmail() { return senderEmail; }
    public void setSenderEmail(String senderEmail) { this.senderEmail = senderEmail; }

    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getAdminReply() { return adminReply; }
    public void setAdminReply(String adminReply) { this.adminReply = adminReply; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
