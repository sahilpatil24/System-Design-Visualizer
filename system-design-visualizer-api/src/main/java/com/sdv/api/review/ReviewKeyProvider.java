package com.sdv.api.review;

import com.sdv.api.diagram.Diagram;

public interface ReviewKeyProvider {
    String contentKey(Diagram diagram);
}
