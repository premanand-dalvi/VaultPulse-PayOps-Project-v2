package com.vaultpulse.payops.repository;

import com.vaultpulse.payops.model.PgResidentAccess;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface PgResidentAccessRepository extends JpaRepository<PgResidentAccess, Long> {
    Optional<PgResidentAccess> findByEmailIgnoreCase(String email);
    List<PgResidentAccess> findAllByOrderByIdDesc();
}
