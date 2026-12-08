package com.csitg5g6.focuslearn.service;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class StudentCatalogService {
    private final EntityManager entities;

    public StudentCatalogService(EntityManager entities) {
        this.entities = entities;
    }

    @Transactional(readOnly = true)
    public List<CourseView> courses() {
        List<CatalogRow> rows = entities.createQuery("""
                select c.courseID, c.title, c.description, m.moduleID, m.title, m.starterKey,
                       p.pageID, p.heading, p.bodyText, p.imageURL
                from Course c
                left join Module m on m.course = c
                left join ContentPage p on p.module = m
                order by lower(c.title), c.courseID, m.sequenceOrder nulls last, m.moduleID,
                         p.sequenceOrder nulls last, p.pageID
                """, CatalogRow.class).getResultList();
        Map<Long, CourseView> courses = new LinkedHashMap<>();
        Map<Long, ModuleView> modules = new HashMap<>();
        for (CatalogRow row : rows) {
            CourseView course = courses.computeIfAbsent(row.courseId(), id ->
                    new CourseView(id.toString(), row.courseTitle(), row.description(), new ArrayList<>()));
            if (row.moduleId() == null) continue;
            ModuleView module = modules.computeIfAbsent(row.moduleId(), id -> {
                ModuleView view = new ModuleView(id.toString(), row.moduleTitle(), row.starterKey(), new ArrayList<>());
                course.modules().add(view);
                return view;
            });
            if (row.pageId() != null) {
                module.pages().add(new PageView(row.pageId().toString(), row.heading(), row.bodyText(), row.imageUrl()));
            }
        }
        return List.copyOf(courses.values());
    }

    private record CatalogRow(Long courseId, String courseTitle, String description, Long moduleId,
                              String moduleTitle, String starterKey, Long pageId, String heading,
                              String bodyText, String imageUrl) {}

    public record CourseView(String id, String title, String description, List<ModuleView> modules) {}

    public record ModuleView(String id, String title, String starterKey, List<PageView> pages) {}

    public record PageView(String id, String heading, String bodyText, String imageUrl) {}
}
