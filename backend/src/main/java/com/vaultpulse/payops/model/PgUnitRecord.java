package com.vaultpulse.payops.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pg_unit_records")
public class PgUnitRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String buildingName;
    private String floorName;
    private String roomNumber;
    private String bedCode;
    private String tenantName;
    private String tenantEmail;
    private String tenantPhone;
    private Double monthlyRentInr;
    private Double meterUnits;
    private Double utilityShareInr;
    private String rentStatus;      // PAID | PENDING
    private String occupancyStatus; // OCCUPIED | VACANT | LEAVE_REQUESTED
    private String leaveRequestNote;
    private String updatedAt;

    @PrePersist
    @PreUpdate
    public void syncDefaults() {
        this.updatedAt = LocalDateTime.now().toString().substring(0, 19).replace("T", " ");
        if (this.buildingName == null || this.buildingName.isBlank()) this.buildingName = "VaultPulse Heights";
        if (this.floorName == null || this.floorName.isBlank()) this.floorName = "Floor 1";
        if (this.roomNumber == null || this.roomNumber.isBlank()) this.roomNumber = "101";
        if (this.bedCode == null || this.bedCode.isBlank()) this.bedCode = "Bed-A";
        if (this.monthlyRentInr == null || this.monthlyRentInr < 0) this.monthlyRentInr = 8000.0;
        if (this.meterUnits == null || this.meterUnits < 0) this.meterUnits = 25.0;
        if (this.utilityShareInr == null || this.utilityShareInr < 0) {
            this.utilityShareInr = Math.round(this.meterUnits * 9.0 * 100.0) / 100.0;
        }
        if (this.rentStatus == null || this.rentStatus.isBlank()) this.rentStatus = "PENDING";
        if (this.occupancyStatus == null || this.occupancyStatus.isBlank()) {
            this.occupancyStatus = (this.tenantName != null && !this.tenantName.isBlank()) ? "OCCUPIED" : "VACANT";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getBuildingName() { return buildingName; }
    public void setBuildingName(String buildingName) { this.buildingName = buildingName; }

    public String getFloorName() { return floorName; }
    public void setFloorName(String floorName) { this.floorName = floorName; }

    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }

    public String getBedCode() { return bedCode; }
    public void setBedCode(String bedCode) { this.bedCode = bedCode; }

    public String getTenantName() { return tenantName; }
    public void setTenantName(String tenantName) { this.tenantName = tenantName; }

    public String getTenantEmail() { return tenantEmail; }
    public void setTenantEmail(String tenantEmail) { this.tenantEmail = tenantEmail; }

    public String getTenantPhone() { return tenantPhone; }
    public void setTenantPhone(String tenantPhone) { this.tenantPhone = tenantPhone; }

    public Double getMonthlyRentInr() { return monthlyRentInr; }
    public void setMonthlyRentInr(Double monthlyRentInr) { this.monthlyRentInr = monthlyRentInr; }

    public Double getMeterUnits() { return meterUnits; }
    public void setMeterUnits(Double meterUnits) { this.meterUnits = meterUnits; }

    public Double getUtilityShareInr() { return utilityShareInr; }
    public void setUtilityShareInr(Double utilityShareInr) { this.utilityShareInr = utilityShareInr; }

    public String getRentStatus() { return rentStatus; }
    public void setRentStatus(String rentStatus) { this.rentStatus = rentStatus; }

    public String getOccupancyStatus() { return occupancyStatus; }
    public void setOccupancyStatus(String occupancyStatus) { this.occupancyStatus = occupancyStatus; }

    public String getLeaveRequestNote() { return leaveRequestNote; }
    public void setLeaveRequestNote(String leaveRequestNote) { this.leaveRequestNote = leaveRequestNote; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
