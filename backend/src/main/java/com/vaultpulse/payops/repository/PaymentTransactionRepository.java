package com.vaultpulse.payops.repository;

import com.vaultpulse.payops.model.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    List<PaymentTransaction> findAllByOrderByIdDesc();
    List<PaymentTransaction> findByWorkspaceIdOrderByIdDesc(String workspaceId);
    List<PaymentTransaction> findByWorkspaceId(String workspaceId);
}
