package com.sdv.api.diagram;

import com.sdv.api.diagram.dto.DiagramResponse;
import com.sdv.api.diagram.dto.DiagramSummary;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public/diagrams")
public class PublicDiagramController {
    private final DiagramService diagramService;

    public PublicDiagramController(DiagramService diagramService) {
        this.diagramService = diagramService;
    }

    @GetMapping
    public List<DiagramSummary> list(@RequestParam(name = "q", required = false) String query) {
        return diagramService.listPublic(query);
    }

    @GetMapping("/{id}")
    public DiagramResponse get(@PathVariable Long id) {
        return diagramService.getPublic(id);
    }
}
