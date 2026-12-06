package com.vaultpulse.payops.controller;

import com.vaultpulse.payops.model.PgTicketMessage;
import com.vaultpulse.payops.model.PgUnitRecord;
import com.vaultpulse.payops.repository.PgMessageRepository;
import com.vaultpulse.payops.repository.PgUnitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pg")
public class PgOpsController {

    @Autowired
    private PgUnitRepository unitRepository;

    @Autowired
    private PgMessageRepository messageRepository;

    @GetMapping("/units")
    public List<PgUnitRecord> getUnits() {
        return unitRepository.findAllByOrderByIdAsc();
    }

    @PostMapping("/units")
    public PgUnitRecord addUnit(@RequestBody PgUnitRecord unit) {
        return unitRepository.save(unit);
    }

    @PutMapping("/units/{id}")
    public ResponseEntity<PgUnitRecord> updateUnit(@PathVariable Long id, @RequestBody PgUnitRecord incoming) {
        return unitRepository.findById(id).map(existing -> {
            if (incoming.getBuildingName() != null) existing.setBuildingName(incoming.getBuildingName());
            if (incoming.getFloorName() != null) existing.setFloorName(incoming.getFloorName());
            if (incoming.getRoomNumber() != null) existing.setRoomNumber(incoming.getRoomNumber());
            if (incoming.getBedCode() != null) existing.setBedCode(incoming.getBedCode());
            if (incoming.getTenantName() != null) existing.setTenantName(incoming.getTenantName());
            if (incoming.getTenantEmail() != null) existing.setTenantEmail(incoming.getTenantEmail());
            if (incoming.getTenantPhone() != null) existing.setTenantPhone(incoming.getTenantPhone());
            if (incoming.getMonthlyRentInr() != null) existing.setMonthlyRentInr(incoming.getMonthlyRentInr());
            if (incoming.getRentStatus() != null) existing.setRentStatus(incoming.getRentStatus().toUpperCase());
            if (incoming.getOccupancyStatus() != null) existing.setOccupancyStatus(incoming.getOccupancyStatus().toUpperCase());
            if (incoming.getLeaveRequestNote() != null) existing.setLeaveRequestNote(incoming.getLeaveRequestNote());
            return ResponseEntity.ok(unitRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/units/{id}")
    public ResponseEntity<String> deleteUnit(@PathVariable Long id) {
        if (unitRepository.existsById(id)) {
            unitRepository.deleteById(id);
            return ResponseEntity.ok("Deleted");
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/units/{id}/pay-rent")
    public ResponseEntity<PgUnitRecord> payRent(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> payload) {
        return unitRepository.findById(id).map(unit -> {
            unit.setRentStatus("PAID");
            String payerName = (payload != null && payload.get("payerName") != null)
                    ? String.valueOf(payload.get("payerName"))
                    : (unit.getTenantName() != null ? unit.getTenantName() : "Resident");
            String payerEmail = (payload != null && payload.get("payerEmail") != null)
                    ? String.valueOf(payload.get("payerEmail"))
                    : (unit.getTenantEmail() != null ? unit.getTenantEmail() : "resident@pg.local");

            PgTicketMessage receipt = new PgTicketMessage();
            receipt.setSenderRole("CUSTOMER");
            receipt.setSenderName(payerName);
            receipt.setSenderEmail(payerEmail);
            receipt.setRoomNumber(unit.getRoomNumber() + " (" + unit.getBedCode() + ")");
            receipt.setCategory("RENT_PAYMENT");
            receipt.setContent("Paid monthly rent ₹" + Math.round(unit.getMonthlyRentInr()) + " via App");
            receipt.setStatus("RESOLVED");
            messageRepository.save(receipt);

            return ResponseEntity.ok(unitRepository.save(unit));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/units/{id}/leave-request")
    public ResponseEntity<PgUnitRecord> requestLeave(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> payload) {
        return unitRepository.findById(id).map(unit -> {
            String reason = (payload != null && payload.get("reason") != null && !String.valueOf(payload.get("reason")).isBlank())
                    ? String.valueOf(payload.get("reason")).trim()
                    : "Requested room vacating / notice";
            unit.setOccupancyStatus("LEAVE_REQUESTED");
            unit.setLeaveRequestNote(reason);

            PgTicketMessage msg = new PgTicketMessage();
            msg.setSenderRole("CUSTOMER");
            msg.setSenderName(unit.getTenantName() != null && !unit.getTenantName().isBlank() ? unit.getTenantName() : "Resident");
            msg.setSenderEmail(unit.getTenantEmail() != null ? unit.getTenantEmail() : "resident@pg.local");
            msg.setRoomNumber(unit.getRoomNumber() + " (" + unit.getBedCode() + ")");
            msg.setCategory("LEAVE_REQUEST");
            msg.setContent("Room Leave Request: " + reason);
            msg.setStatus("OPEN");
            messageRepository.save(msg);

            return ResponseEntity.ok(unitRepository.save(unit));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/messages")
    public List<PgTicketMessage> getMessages() {
        return messageRepository.findAllByOrderByIdDesc();
    }

    @PostMapping("/messages")
    public PgTicketMessage createMessage(@RequestBody PgTicketMessage msg) {
        return messageRepository.save(msg);
    }

    @PatchMapping("/messages/{id}/resolve")
    public ResponseEntity<PgTicketMessage> resolveMessage(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> payload) {
        return messageRepository.findById(id).map(msg -> {
            if (payload != null && payload.get("adminReply") != null) {
                msg.setAdminReply(String.valueOf(payload.get("adminReply")));
            }
            msg.setStatus("RESOLVED");
            return ResponseEntity.ok(messageRepository.save(msg));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        List<PgUnitRecord> units = unitRepository.findAll();
        long totalBeds = units.size();
        long occupiedBeds = units.stream().filter(u -> "OCCUPIED".equalsIgnoreCase(u.getOccupancyStatus()) || "LEAVE_REQUESTED".equalsIgnoreCase(u.getOccupancyStatus())).count();
        long vacantBeds = units.stream().filter(u -> "VACANT".equalsIgnoreCase(u.getOccupancyStatus())).count();
        long leaveRequests = units.stream().filter(u -> "LEAVE_REQUESTED".equalsIgnoreCase(u.getOccupancyStatus())).count();
        double collectedRent = units.stream().filter(u -> "PAID".equalsIgnoreCase(u.getRentStatus())).mapToDouble(u -> u.getMonthlyRentInr() != null ? u.getMonthlyRentInr() : 0.0).sum();
        double pendingRent = units.stream().filter(u -> !"PAID".equalsIgnoreCase(u.getRentStatus())).mapToDouble(u -> u.getMonthlyRentInr() != null ? u.getMonthlyRentInr() : 0.0).sum();
        long openTickets = messageRepository.findAll().stream().filter(m -> !"RESOLVED".equalsIgnoreCase(m.getStatus())).count();

        Map<String, Object> out = new HashMap<>();
        out.put("totalBeds", totalBeds);
        out.put("occupiedBeds", occupiedBeds);
        out.put("vacantBeds", vacantBeds);
        out.put("leaveRequests", leaveRequests);
        out.put("collectedRentInr", Math.round(collectedRent));
        out.put("pendingRentInr", Math.round(pendingRent));
        out.put("openTickets", openTickets);
        return out;
    }
}
