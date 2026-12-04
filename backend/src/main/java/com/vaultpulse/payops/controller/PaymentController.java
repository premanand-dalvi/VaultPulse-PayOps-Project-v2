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

    @PostMapping("/transactions")
    public PaymentTransaction createTransaction(@RequestBody PaymentTransaction txn) {
        if (txn.getTxnRef() == null || txn.getTxnRef().isBlank()) {
            txn.setTxnRef("UPI-" + (100000 + (int)(Math.random() * 900000)));
        }
        return repository.save(txn);
    }

    @GetMapping("/transactions")
    public List<PaymentTransaction> getAllTransactions() {
        return repository.findAllByOrderByIdDesc();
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
    public Map<String, Object> getTelemetry() {
        List<PaymentTransaction> all = repository.findAll();
        long settled = all.stream().filter(t -> "SETTLED".equals(t.getSettlementStatus())).count();
        long held = all.stream().filter(t -> "HELD_FRAUD".equals(t.getSettlementStatus())).count();
        long retry = all.stream().filter(t -> "RETRY_QUEUE".equals(t.getSettlementStatus())).count();
        double volume = all.stream().mapToDouble(t -> t.getAmountInr() != null ? t.getAmountInr() : 0.0).sum();
        double avgLat = all.stream().mapToInt(t -> t.getLatencyMs() != null ? t.getLatencyMs() : 0).average().orElse(0.0);

        Map<String, Object> map = new HashMap<>();
        map.put("totalCount", all.size());
        map.put("settled", settled);
        map.put("heldFraud", held);
        map.put("retryQueue", retry);
        map.put("totalVolumeInr", Math.round(volume));
        map.put("avgLatencyMs", Math.round(avgLat));
        return map;
    }
}
