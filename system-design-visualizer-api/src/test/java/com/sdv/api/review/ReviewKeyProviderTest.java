package com.sdv.api.review;

import com.sdv.api.diagram.Diagram;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

class ReviewKeyProviderTest {
    private final ReviewKeyProvider keyProvider = new SavedJsonReviewKeyProvider();

    @Test
    void exactSavedJsonIsStableAndAnySavedContentChangeChangesTheKey() {
        Diagram original = new Diagram("A", 1L, "[{\"id\":\"api\"}]", "[]");
        Diagram sameContent = new Diagram("Renamed", 1L, "[{\"id\":\"api\"}]", "[]");
        Diagram coalescedVersionUpdate = new Diagram("A", 1L, "[{\"id\":\"api\",\"x\":2}]", "[]");

        assertEquals(keyProvider.contentKey(original), keyProvider.contentKey(sameContent));
        assertNotEquals(keyProvider.contentKey(original), keyProvider.contentKey(coalescedVersionUpdate));
    }
}
