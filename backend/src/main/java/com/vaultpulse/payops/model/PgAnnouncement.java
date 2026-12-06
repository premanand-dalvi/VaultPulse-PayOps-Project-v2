package com.vaultpulse.payops.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pg_announcements")
public class PgAnnouncement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String body;
    private String tag; // NOTICE | MAINTENANCE | RENT_REMINDER | VISITOR
    private String createdAt;

    @PrePersist
    public void initNotice() {
        this.createdAt = LocalDateTime.now().toString().substring(0, 19).replace("T", " ");
        if (this.tag == null || this.tag.isBlank()) this.tag = "NOTICE";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }

    public String getTag() { return tag; }
    public void setTag(String tag) { this.tag = tag; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
