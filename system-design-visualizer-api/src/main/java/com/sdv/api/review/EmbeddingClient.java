package com.sdv.api.review;

import java.util.List;

public interface EmbeddingClient {
    float[] embedQuery(String text);
    List<float[]> embedQueries(List<String> texts);
    List<float[]> embedDocuments(List<String> texts);
}
