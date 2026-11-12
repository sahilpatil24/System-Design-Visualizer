package com.sdv.api.review;

import java.util.List;

// Matches the JSON shape we instruct the model to return — Jackson parses
// the model's text response straight into this.
public class ReviewResponse {
    private List<String> missing;
    private List<String> bottlenecks;
    private String alternative;

    public List<String> getMissing() { return missing; }
    public void setMissing(List<String> missing) { this.missing = missing; }

    public List<String> getBottlenecks() { return bottlenecks; }
    public void setBottlenecks(List<String> bottlenecks) { this.bottlenecks = bottlenecks; }

    public String getAlternative() { return alternative; }
    public void setAlternative(String alternative) { this.alternative = alternative; }
}