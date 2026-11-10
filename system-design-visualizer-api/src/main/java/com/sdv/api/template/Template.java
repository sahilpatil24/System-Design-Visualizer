package com.sdv.api.template;

import java.util.List;

// These are Java "records" — a compact way to declare a class that's just
// a bundle of fields, with a constructor and getters generated for you
// automatically. record TemplateNode(String id, ...) is roughly equivalent
// to writing a class with those fields, a constructor, and id()/type()/etc
// getter methods by hand.
//
// This mirrors src/data/templates.ts on the frontend on purpose — same
// shape, same 3 starter templates — so the frontend could eventually fetch
// these from the API instead of keeping its own hardcoded copy.
public record Template(
        String id,
        String name,
        String description,
        List<TemplateNode> nodes,
        List<TemplateEdge> edges
) {
    public record TemplateNode(String id, String type, String label, int x, int y) {
    }

    public record TemplateEdge(String source, String target, String label) {
    }
}
