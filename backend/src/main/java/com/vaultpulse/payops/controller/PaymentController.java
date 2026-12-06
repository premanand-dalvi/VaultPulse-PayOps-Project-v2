package com.vaultpulse.payops.controller;

import com.vaultpulse.payops.model.PaymentTransaction;
import com.vaultpulse.payops.repository.PaymentTransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PaymentController {

    @Autowired
    private PaymentTransactionRepository repository;

    private String resolveWorkspace(String headerValue) {
        if (headerValue == null || headerValue.isBlank()) {
            return "default";
        }
        return headerValue.trim();
    }

    @PostMapping("/transactions")
    public PaymentTransaction createTransaction(
            @RequestHeader(value = "X-Workspace-Id", required = false) String workspaceHeader,
            @RequestBody PaymentTransaction txn) {
        txn.setWorkspaceId(resolveWorkspace(workspaceHeader));
        if (txn.getTxnRef() == null || txn.getTxnRef().isBlank()) {
            txn.setTxnRef("UPI-" + (100000 + (int) (Math.random() * 900000)));
        }
        return repository.save(txn);
    }

    @GetMapping("/transactions")
    public List<PaymentTransaction> getAllTransactions(
            @RequestHeader(value = "X-Workspace-Id", required = false) String workspaceHeader) {
        String ws = resolveWorkspace(workspaceHeader);
        return repository.findByWorkspaceIdOrderByIdDesc(ws);
    }

    @PatchMapping("/transactions/{id}/status")
    public ResponseEntity<PaymentTransaction> updateStatus(@PathVariable Long id, @RequestParam String status) {
        return repository.findById(id).map(txn -> {
            txn.setSettlementStatus(status.toUpperCase());
            return ResponseEntity.ok(repository.save(txn));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/transactions/{id}")
    public ResponseEntity<String> deleteTransaction(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.ok("Deleted");
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/telemetry")
    public Map<String, Object> getTelemetry(
            @RequestHeader(value = "X-Workspace-Id", required = false) String workspaceHeader) {
        String ws = resolveWorkspace(workspaceHeader);
        List<PaymentTransaction> scoped = repository.findByWorkspaceId(ws);
        long settled = scoped.stream().filter(t -> "SETTLED".equals(t.getSettlementStatus())).count();
        long held = scoped.stream().filter(t -> "HELD_FRAUD".equals(t.getSettlementStatus())).count();
        long retry = scoped.stream().filter(t -> "RETRY_QUEUE".equals(t.getSettlementStatus())).count();
        double volume = scoped.stream().mapToDouble(t -> t.getAmountInr() != null ? t.getAmountInr() : 0.0).sum();
        double avgLat = scoped.stream().mapToInt(t -> t.getLatencyMs() != null ? t.getLatencyMs() : 0).average().orElse(0.0);

        Map<String, Object> map = new HashMap<>();
        map.put("workspaceId", ws);
        map.put("totalCount", scoped.size());
        map.put("settled", settled);
        map.put("heldFraud", held);
        map.put("retryQueue", retry);
        map.put("totalVolumeInr", Math.round(volume));
        map.put("avgLatencyMs", Math.round(avgLat));
        return map;
    }
}
