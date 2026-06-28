package com.dynamolab.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(name = "wal_entries")
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class WalEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nodeId;

    @Column(nullable = false)
    private String operation; // PUT, DELETE

    @Column(nullable = false)
    private String key;

    @Column(columnDefinition = "TEXT")
    private String value;

    @Column(columnDefinition = "TEXT")
    private String vectorClockJson;

    @Column(nullable = false)
    private Instant timestamp;

    private boolean applied;
    private long sequenceNumber;
}
