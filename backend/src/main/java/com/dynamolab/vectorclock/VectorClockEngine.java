package com.dynamolab.vectorclock;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Component
public class VectorClockEngine {

    public Map<String, Long> create() {
        return new HashMap<>();
    }

    public Map<String, Long> increment(Map<String, Long> clock, String nodeId) {
        Map<String, Long> newClock = new HashMap<>(clock);
        newClock.merge(nodeId, 1L, Long::sum);
        return newClock;
    }

    public Map<String, Long> merge(Map<String, Long> clock1, Map<String, Long> clock2) {
        Map<String, Long> merged = new HashMap<>(clock1);
        clock2.forEach((key, val) -> merged.merge(key, val, Math::max));
        return merged;
    }

    public VectorClockRelation compare(Map<String, Long> v1, Map<String, Long> v2) {
        if (v1 == null && v2 == null) return VectorClockRelation.EQUAL;
        if (v1 == null) return VectorClockRelation.BEFORE;
        if (v2 == null) return VectorClockRelation.AFTER;

        boolean v1LessOrEqual = true;
        boolean v2LessOrEqual = true;

        Set<String> allKeys = new java.util.HashSet<>();
        allKeys.addAll(v1.keySet());
        allKeys.addAll(v2.keySet());

        for (String key : allKeys) {
            long val1 = v1.getOrDefault(key, 0L);
            long val2 = v2.getOrDefault(key, 0L);
            if (val1 > val2) v2LessOrEqual = false;
            if (val2 > val1) v1LessOrEqual = false;
        }

        if (v1LessOrEqual && v2LessOrEqual) return VectorClockRelation.EQUAL;
        if (v1LessOrEqual) return VectorClockRelation.BEFORE;
        if (v2LessOrEqual) return VectorClockRelation.AFTER;
        return VectorClockRelation.CONCURRENT;
    }

    public enum VectorClockRelation {
        BEFORE, AFTER, EQUAL, CONCURRENT
    }
}
