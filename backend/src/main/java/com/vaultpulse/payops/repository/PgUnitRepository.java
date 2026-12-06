package com.vaultpulse.payops.repository;

import com.vaultpulse.payops.model.PgUnitRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PgUnitRepository extends JpaRepository<PgUnitRecord, Long> {
    List<PgUnitRecord> findAllByOrderByIdAsc();
}
