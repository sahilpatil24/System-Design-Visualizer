package com.sdv.api.review;

import java.util.List;
import java.time.Instant;

// Matches the JSON shape we instruct the model to return — Jackson parses
// the model's text response straight into this.
public class ReviewResponse {
    private List<String> missing;
    private List<String> bottlenecks;
    private String alternative;
    private boolean cached;
    private Instant reviewedAt;
    private String contentKey;
    private List<ReviewFinding> findings = List.of();
    private List<String> strengths = List.of();
    private String summary;
    private boolean deterministicOnly;

    public ReviewResponse() {
        this.missing = List.of();
        this.bottlenecks = List.of();
        this.alternative = "";
    }

    public ReviewResponse(List<String> missing, List<String> bottlenecks, String alternative,
                          boolean cached, Instant reviewedAt, String contentKey,
                          List<ReviewFinding> findings, List<String> strengths,
                          String summary, boolean deterministicOnly) {
        this.missing = missing == null ? List.of() : missing;
        this.bottlenecks = bottlenecks == null ? List.of() : bottlenecks;
        this.alternative = alternative == null ? "" : alternative;
        this.cached = cached;
        this.reviewedAt = reviewedAt;
        this.contentKey = contentKey;
        this.findings = findings == null ? List.of() : findings;
        this.strengths = strengths == null ? List.of() : strengths;
        this.summary = summary;
        this.deterministicOnly = deterministicOnly;
    }

    public List<String> getMissing() { return missing; }
    public void setMissing(List<String> missing) { this.missing = missing; }

    public List<String> getBottlenecks() { return bottlenecks; }
    public void setBottlenecks(List<String> bottlenecks) { this.bottlenecks = bottlenecks; }

    public String getAlternative() { return alternative; }
    public void setAlternative(String alternative) { this.alternative = alternative; }

    public boolean isCached() { return cached; }
    public void setCached(boolean cached) { this.cached = cached; }

    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }

    public String getContentKey() { return contentKey; }
    public void setContentKey(String contentKey) { this.contentKey = contentKey; }

    public List<ReviewFinding> getFindings() { return findings; }
    public void setFindings(List<ReviewFinding> findings) { this.findings = findings == null ? List.of() : findings; }

    public List<String> getStrengths() { return strengths; }
    public void setStrengths(List<String> strengths) { this.strengths = strengths == null ? List.of() : strengths; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }

    public boolean isDeterministicOnly() { return deterministicOnly; }
    public void setDeterministicOnly(boolean deterministicOnly) { this.deterministicOnly = deterministicOnly; }
}
