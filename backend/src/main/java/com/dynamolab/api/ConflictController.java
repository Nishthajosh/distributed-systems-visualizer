package com.dynamolab.api;

import com.dynamolab.conflict.ConflictDetector;
import com.dynamolab.model.ConflictEntry;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/conflicts")
@RequiredArgsConstructor
public class ConflictController {
    private final ConflictDetector conflictDetector;

    @GetMapping
    public ResponseEntity<List<ConflictEntry>> getConflicts() {
        return ResponseEntity.ok(conflictDetector.getAllConflicts());
    }

    @PostMapping("/{id}/resolve")
    public ResponseEntity<?> resolve(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        String strategy = body.getOrDefault("strategy", "LWW");
        String mergedValue = body.get("mergedValue");
        Optional<?> resolved = conflictDetector.resolve(id, strategy, mergedValue);
        if (resolved.isPresent()) {
            return ResponseEntity.ok(Map.of("resolved", true, "strategy", strategy));
        }
        return ResponseEntity.notFound().build();
    }
}
