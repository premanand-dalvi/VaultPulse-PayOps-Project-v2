package com.vaultpulse.payops.repository;

import com.vaultpulse.payops.model.PgTicketMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PgMessageRepository extends JpaRepository<PgTicketMessage, Long> {
    List<PgTicketMessage> findAllByOrderByIdDesc();
}
