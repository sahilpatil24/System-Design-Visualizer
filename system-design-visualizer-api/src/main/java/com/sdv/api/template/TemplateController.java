package com.sdv.api.template;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static com.sdv.api.template.Template.TemplateEdge;
import static com.sdv.api.template.Template.TemplateNode;

// Public, read-only reference data — no login required (see the
// permitAll() rule for "/api/templates/**" in SecurityConfig). These are
// hardcoded here rather than stored in the database since they're fixed
// content the app ships with, not user data — the equivalent of a
// constants file, just exposed over HTTP too.
@RestController
@RequestMapping("/api/templates")
public class TemplateController {

    private static final List<Template> TEMPLATES = List.of(
            new Template(
                    "url-shortener",
                    "URL shortener",
                    "The classic system design starter — a good first template.",
                    List.of(
                            new TemplateNode("t1", "client", "Client", 40, 150),
                            new TemplateNode("t2", "loadbalancer", "Load balancer", 260, 150),
                            new TemplateNode("t3", "server", "App server", 480, 60),
                            new TemplateNode("t4", "cache", "Cache", 480, 240),
                            new TemplateNode("t5", "database", "Database", 700, 150)
                    ),
                    List.of(
                            new TemplateEdge("t1", "t2", null),
                            new TemplateEdge("t2", "t3", null),
                            new TemplateEdge("t3", "t4", "check cache"),
                            new TemplateEdge("t3", "t5", "read / write")
                    )
            ),
            new Template(
                    "chat-app",
                    "Chat application",
                    "Real-time messaging with a queue decoupling delivery.",
                    List.of(
                            new TemplateNode("c1", "client", "Client", 40, 150),
                            new TemplateNode("c2", "gateway", "API gateway", 260, 150),
                            new TemplateNode("c3", "server", "Chat server", 480, 150),
                            new TemplateNode("c4", "queue", "Message queue", 700, 60),
                            new TemplateNode("c5", "database", "Message store", 700, 240)
                    ),
                    List.of(
                            new TemplateEdge("c1", "c2", null),
                            new TemplateEdge("c2", "c3", null),
                            new TemplateEdge("c3", "c4", "publish"),
                            new TemplateEdge("c3", "c5", "persist")
                    )
            ),
            new Template(
                    "rate-limiter",
                    "Rate limiter",
                    "Where a rate limiter sits in a typical request path.",
                    List.of(
                            new TemplateNode("r1", "client", "Client", 40, 150),
                            new TemplateNode("r2", "gateway", "API gateway", 260, 150),
                            new TemplateNode("r3", "cache", "Rate limit store", 260, 320),
                            new TemplateNode("r4", "server", "App server", 480, 150)
                    ),
                    List.of(
                            new TemplateEdge("r1", "r2", null),
                            new TemplateEdge("r2", "r3", "check / increment"),
                            new TemplateEdge("r2", "r4", "if allowed")
                    )
            )
    );

    @GetMapping
    public List<Template> list() {
        return TEMPLATES;
    }

    @GetMapping("/{id}")
    public Template get(@PathVariable String id) {
        return TEMPLATES.stream()
                .filter(t -> t.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "That template couldn't be found. Refresh the page and try again."));
    }
}
