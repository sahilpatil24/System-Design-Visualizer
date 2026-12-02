package com.sdv.api.review;

import java.util.List;

public interface Check {
    List<DeterministicFinding> evaluate(DiagramGraph graph);
}
