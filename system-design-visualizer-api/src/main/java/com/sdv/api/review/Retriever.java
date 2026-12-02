package com.sdv.api.review;

import java.util.List;

public interface Retriever {
    List<RetrievedCard> retrieve(RetrievalRequest request);
}
