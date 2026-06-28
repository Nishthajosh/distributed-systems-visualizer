package com.dynamolab.wal;

import com.dynamolab.model.WalEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WalRepository extends JpaRepository<WalEntry, Long> {
    List<WalEntry> findByNodeIdOrderBySequenceNumberAsc(String nodeId);
    List<WalEntry> findByNodeIdAndAppliedFalseOrderBySequenceNumberAsc(String nodeId);
    long countByNodeId(String nodeId);
}
