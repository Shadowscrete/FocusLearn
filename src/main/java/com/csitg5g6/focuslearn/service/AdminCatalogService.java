package com.csitg5g6.focuslearn.service;

import com.csitg5g6.focuslearn.entity.Course;
import com.csitg5g6.focuslearn.entity.Module;
import com.csitg5g6.focuslearn.entity.User;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Repository
@Transactional(readOnly = true)
public class AdminCatalogService {
    private final EntityManager entities;

    public AdminCatalogService(EntityManager entities) {
        this.entities = entities;
    }

    public List<CourseView> courses() {
        return entities.createQuery("select c from Course c order by lower(c.title), c.courseID", Course.class)
                .getResultList().stream().map(CourseView::of).toList();
    }

    public CourseView course(Long id) {
        return CourseView.of(findCourse(id));
    }

    @Transactional
    public CourseView createCourse(CourseInput input) {
        Course course = new Course();
        applyCourseInput(course, input);
        entities.persist(course);
        return CourseView.of(course);
    }

    @Transactional
    public CourseView updateCourse(Long id, CourseInput input) {
        Course course = findCourse(id);
        applyCourseInput(course, input);
        return CourseView.of(course);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void deleteCourse(Long id) {
        Course course = findCourse(id);
        // Use the same snapshot for finding modules and deleting their dependent rows.
        List<Long> moduleIds = entities.createQuery("""
                select m.moduleID from Module m where m.course.courseID = :id
                """, Long.class).setParameter("id", id).getResultList();
        deleteModuleContent(moduleIds);
        entities.createQuery("delete from Module m where m.course.courseID = :id")
                .setParameter("id", id).executeUpdate();
        entities.createQuery("delete from Enrollment e where e.course.courseID = :id")
                .setParameter("id", id).executeUpdate();
        entities.remove(course);
    }

    public List<ModuleView> modules() {
        return entities.createQuery("""
                select m.moduleID, m.course.courseID, m.title, m.sequenceOrder from Module m
                order by m.course.courseID, m.sequenceOrder nulls last, m.moduleID
                """, ModuleView.class).getResultList();
    }

    public ModuleView module(Long id) {
        return ModuleView.of(findModule(id));
    }

    @Transactional
    public ModuleView createModule(ModuleInput input, Long adminId) {
        Module module = new Module();
        applyModuleInput(module, input);
        module.setCreator(entities.getReference(User.class, adminId));
        entities.persist(module);
        return ModuleView.of(module);
    }

    @Transactional
    public ModuleView updateModule(Long id, ModuleInput input) {
        Module module = findModule(id);
        applyModuleInput(module, input);
        return ModuleView.of(module);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void deleteModule(Long id) {
        Module module = findModule(id);
        deleteModuleContent(List.of(id));
        entities.remove(module);
    }

    private Course findCourse(Long id) {
        Course course = entities.find(Course.class, id);
        if (course == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found.");
        return course;
    }

    private Module findModule(Long id) {
        Module module = entities.find(Module.class, id);
        if (module == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Module not found.");
        return module;
    }

    private void deleteModuleContent(List<Long> moduleIds) {
        if (moduleIds.isEmpty()) return;
        entities.createQuery("""
                delete from UserProgress p where p.page.pageID in (
                    select page.pageID from ContentPage page where page.module.moduleID in :moduleIds
                )
                """).setParameter("moduleIds", moduleIds).executeUpdate();
        entities.createQuery("delete from ContentPage p where p.module.moduleID in :moduleIds")
                .setParameter("moduleIds", moduleIds).executeUpdate();
    }

    private static void applyCourseInput(Course course, CourseInput input) {
        String description = input.description() == null ? "" : input.description().strip();
        if (description.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use up to 2,000 characters for the description.");
        }
        course.setTitle(requiredTitle(input.title()));
        course.setDescription(description.isEmpty() ? null : description);
    }

    private void applyModuleInput(Module module, ModuleInput input) {
        module.setTitle(requiredTitle(input.title()));
        Long courseId;
        try {
            courseId = Long.valueOf(input.courseId());
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a course.");
        }
        Course course = findCourse(courseId);
        Integer order = sequenceOrder(input.sequenceOrder());
        module.setCourse(course);
        module.setSequenceOrder(order == null ? nextModuleOrder(course) : order);
    }

    private Integer nextModuleOrder(Course course) {
        Integer last = entities.createQuery("select max(m.sequenceOrder) from Module m where m.course = :course", Integer.class)
                .setParameter("course", course).getSingleResult();
        return last == null ? 1 : (int) Math.min((long) last + 1, Integer.MAX_VALUE);
    }

    private static String requiredTitle(String value) {
        String title = value == null ? "" : value.strip();
        if (title.isEmpty() || title.length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a title of 1 to 255 characters.");
        }
        return title;
    }

    private static Integer sequenceOrder(BigDecimal value) {
        if (value == null) return null;
        try {
            int order = value.intValueExact();
            if (order >= 0) return order;
        } catch (ArithmeticException ignored) {
            // A fractional value or a number outside the database integer range uses the same error.
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a whole number from 0 to 2,147,483,647 for the order.");
    }

    public record CourseInput(String title, String description) {}

    public record ModuleInput(String title, String courseId, BigDecimal sequenceOrder) {}

    public record CourseView(String id, String title, String description) {
        static CourseView of(Course course) {
            return new CourseView(course.getCourseID().toString(), course.getTitle(), course.getDescription());
        }
    }

    public record ModuleView(String id, String courseId, String title, Integer sequenceOrder) {
        public ModuleView(Long id, Long courseId, String title, Integer sequenceOrder) {
            this(id.toString(), courseId.toString(), title, sequenceOrder);
        }

        static ModuleView of(Module module) {
            return new ModuleView(module.getModuleID(), module.getCourse().getCourseID(),
                    module.getTitle(), module.getSequenceOrder());
        }
    }
}
