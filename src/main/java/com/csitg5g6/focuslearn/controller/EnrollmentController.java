package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.entity.Course;
import com.csitg5g6.focuslearn.entity.Enrollment;
import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.EnrollmentRepository;
import com.csitg5g6.focuslearn.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/**
 * Enrollment CRUD for the signed-in user. The user always comes from the session, never from the
 * request body, and responses carry no user details.
 */
@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {
  private final EnrollmentRepository repository;
  private final UserRepository users;
  private final EntityManager entities;

  public EnrollmentController(EnrollmentRepository repository, UserRepository users, EntityManager entities) {
    this.repository = repository;
    this.users = users;
    this.entities = entities;
  }

  @GetMapping
  public ResponseEntity<List<EnrollmentView>> getAll(HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    return ResponseEntity.ok(repository.findByUser_UserID(me).stream().map(EnrollmentView::of).toList());
  }

  @GetMapping("/{id}")
  public ResponseEntity<EnrollmentView> getById(@PathVariable Long id, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    return repository.findByEnrollmentIDAndUser_UserID(id, me)
        .map(e -> ResponseEntity.ok(EnrollmentView.of(e)))
        .orElse(ResponseEntity.notFound().build());
  }

  @PostMapping
  public ResponseEntity<?> create(@RequestBody EnrollmentRequest body, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    User user = users.findById(me).orElse(null);
    if (user == null) return ResponseEntity.status(401).build();
    Course course = course(body);
    if (course == null) return ResponseEntity.badRequest().body(Map.of("message", "Choose a course that exists."));

    Enrollment enrollment = new Enrollment();
    enrollment.setUser(user);
    enrollment.setCourse(course);
    return save(enrollment, 201);
  }

  @PutMapping("/{id}")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody EnrollmentRequest body, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    Enrollment enrollment = repository.findByEnrollmentIDAndUser_UserID(id, me).orElse(null);
    if (enrollment == null) return ResponseEntity.notFound().build();
    Course course = course(body);
    if (course == null) return ResponseEntity.badRequest().body(Map.of("message", "Choose a course that exists."));
    enrollment.setCourse(course);
    return save(enrollment, 200);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> delete(@PathVariable Long id, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    Enrollment enrollment = repository.findByEnrollmentIDAndUser_UserID(id, me).orElse(null);
    if (enrollment == null) return ResponseEntity.notFound().build();
    repository.delete(enrollment);
    return ResponseEntity.noContent().build();
  }

  private Course course(EnrollmentRequest body) {
    return body == null || body.courseId() == null ? null : entities.find(Course.class, body.courseId());
  }

  private ResponseEntity<?> save(Enrollment enrollment, int status) {
    try {
      return ResponseEntity.status(status).body(EnrollmentView.of(repository.saveAndFlush(enrollment)));
    } catch (DataIntegrityViolationException exception) {
      return ResponseEntity.status(409).body(Map.of("message", "You are already enrolled in that course."));
    }
  }

  public record EnrollmentRequest(Long courseId) {}

  public record EnrollmentView(Long enrollmentID, Long courseId, String courseTitle, OffsetDateTime dateEnrolled) {
    static EnrollmentView of(Enrollment e) {
      return new EnrollmentView(e.getEnrollmentID(), e.getCourse().getCourseID(), e.getCourse().getTitle(),
          e.getDateEnrolled());
    }
  }
}
