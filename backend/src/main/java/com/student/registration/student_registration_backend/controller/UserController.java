package com.student.registration.student_registration_backend.controller;

import com.student.registration.student_registration_backend.model.User;
import com.student.registration.student_registration_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register")
    public User createTransaction(@RequestBody User txn) {
        if (txn.getTxnRef() == null || txn.getTxnRef().isBlank()) {
            txn.setTxnRef("UPI-" + (100000 + (int)(Math.random() * 900000)));
        }
        return userRepository.save(txn);
    }

    @GetMapping("/users")
    public List<User> getAllTransactions() {
        return userRepository.findAll();
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<User> updateStatus(@PathVariable Long id, @RequestParam String status) {
        return userRepository.findById(id).map(txn -> {
            txn.setSettlementStatus(status.toUpperCase());
            return ResponseEntity.ok(userRepository.save(txn));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<String> deleteTransaction(@PathVariable Long id) {
        if (userRepository.existsById(id)) {
            userRepository.deleteById(id);
            return ResponseEntity.ok("Deleted");
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/stats")
    public Map<String, Object> getTelemetry() {
        List<User> all = userRepository.findAll();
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
