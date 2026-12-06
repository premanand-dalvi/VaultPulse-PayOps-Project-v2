package com.vaultpulse.payops.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pg_resident_access")
public class PgResidentAccess {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    private String fullName;
    private String phone;
    private String roomNumber;
    private String bedCode;
    private Boolean active = true;
    private String addedAt;

    @PrePersist
    public void initResident() {
        if (this.email != null) this.email = this.email.trim().toLowerCase();
        if (this.active == null) this.active = true;
        this.addedAt = LocalDateTime.now().toString().substring(0, 19).replace("T", " ");
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }

    public String getBedCode() { return bedCode; }
    public void setBedCode(String bedCode) { this.bedCode = bedCode; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }

    public String getAddedAt() { return addedAt; }
    public void setAddedAt(String addedAt) { this.addedAt = addedAt; }
}
