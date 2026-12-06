package com.vaultpulse.payops.repository;

import com.vaultpulse.payops.model.PgAnnouncement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PgAnnouncementRepository extends JpaRepository<PgAnnouncement, Long> {
    List<PgAnnouncement> findAllByOrderByIdDesc();
}
