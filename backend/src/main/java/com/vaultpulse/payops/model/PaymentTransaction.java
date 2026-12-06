package com.vaultpulse.payops.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String txnRef;
    private String merchantName;
    private String paymentRail;
    private Double amountInr;
    private String bankRegion;
    private Integer latencyMs;
    private Integer riskScore;
    private String settlementStatus;
    private String timestamp;

    @Column(name = "workspace_id", nullable = false)
    private String workspaceId = "default";

    @PrePersist
    public void evaluateTransaction() {
        if (this.workspaceId == null || this.workspaceId.isBlank()) {
            this.workspaceId = "default";
        }
        this.timestamp = LocalDateTime.now().toString().substring(0, 19).replace("T", " ");
        double amt = (this.amountInr != null) ? this.amountInr : 0.0;
        int lat = (this.latencyMs != null) ? this.latencyMs : 120;

        int score = 10;
        if (amt > 100000) score += 45;
        else if (amt > 25000) score += 20;

        if (lat > 800) score += 35;
        else if (lat > 400) score += 15;

        if ("Card-3DS".equalsIgnoreCase(this.paymentRail)) score += 10;

        this.riskScore = Math.min(100, score);

        if (this.riskScore >= 70) {
            this.settlementStatus = "HELD_FRAUD";
        } else if (lat > 650 || this.riskScore >= 45) {
            this.settlementStatus = "RETRY_QUEUE";
        } else {
            this.settlementStatus = "SETTLED";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTxnRef() { return txnRef; }
    public void setTxnRef(String txnRef) { this.txnRef = txnRef; }

    public String getMerchantName() { return merchantName; }
    public void setMerchantName(String merchantName) { this.merchantName = merchantName; }

    public String getPaymentRail() { return paymentRail; }
    public void setPaymentRail(String paymentRail) { this.paymentRail = paymentRail; }

    public Double getAmountInr() { return amountInr; }
    public void setAmountInr(Double amountInr) { this.amountInr = amountInr; }

    public String getBankRegion() { return bankRegion; }
    public void setBankRegion(String bankRegion) { this.bankRegion = bankRegion; }

    public Integer getLatencyMs() { return latencyMs; }
    public void setLatencyMs(Integer latencyMs) { this.latencyMs = latencyMs; }

    public Integer getRiskScore() { return riskScore; }
    public void setRiskScore(Integer riskScore) { this.riskScore = riskScore; }

    public String getSettlementStatus() { return settlementStatus; }
    public void setSettlementStatus(String settlementStatus) { this.settlementStatus = settlementStatus; }

    public String getTimestamp() { return timestamp; }
    public void setTimestamp(String timestamp) { this.timestamp = timestamp; }

    public String getWorkspaceId() { return workspaceId; }
    public void setWorkspaceId(String workspaceId) { this.workspaceId = workspaceId; }
}
