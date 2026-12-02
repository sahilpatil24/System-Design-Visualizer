package com.sdv.api.review;

import com.sdv.api.diagram.Diagram;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Component
public class SavedJsonReviewKeyProvider implements ReviewKeyProvider {
    @Override
    public String contentKey(Diagram diagram) {
        // Version snapshots are embedded in nodesJson and do not store hashes;
        // hash the exact saved JSON so coalesced version numbers cannot go stale.
        return sha256(diagram.getNodesJson() + "|" + diagram.getEdgesJson());
    }

    static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("SHA-256 is unavailable.", exception);
        }
    }
}
