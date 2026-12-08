package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.service.AdminCatalogService;
import com.csitg5g6.focuslearn.service.AdminCatalogService.CourseInput;
import com.csitg5g6.focuslearn.service.AdminCatalogService.CourseView;
import com.csitg5g6.focuslearn.service.AdminCatalogService.ModuleInput;
import com.csitg5g6.focuslearn.service.AdminCatalogService.ModuleView;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminCatalogController {
    private final AdminCatalogService catalog;

    public AdminCatalogController(AdminCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/courses")
    public List<CourseView> courses() {
        return catalog.courses();
    }

    @GetMapping("/courses/{id}")
    public CourseView course(@PathVariable Long id) {
        return catalog.course(id);
    }

    @PostMapping("/courses")
    @ResponseStatus(HttpStatus.CREATED)
    public CourseView createCourse(@RequestBody CourseInput input) {
        return catalog.createCourse(input);
    }

    @PutMapping("/courses/{id}")
    public CourseView updateCourse(@PathVariable Long id, @RequestBody CourseInput input) {
        return catalog.updateCourse(id, input);
    }

    @DeleteMapping("/courses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCourse(@PathVariable Long id) {
        catalog.deleteCourse(id);
    }

    @GetMapping("/modules")
    public List<ModuleView> modules() {
        return catalog.modules();
    }

    @GetMapping("/modules/{id}")
    public ModuleView module(@PathVariable Long id) {
        return catalog.module(id);
    }

    @PostMapping("/modules")
    @ResponseStatus(HttpStatus.CREATED)
    public ModuleView createModule(@RequestBody ModuleInput input,
                                   @RequestAttribute(AdminAccessConfiguration.ADMIN_ID) Long adminId) {
        return catalog.createModule(input, adminId);
    }

    @PutMapping("/modules/{id}")
    public ModuleView updateModule(@PathVariable Long id, @RequestBody ModuleInput input) {
        return catalog.updateModule(id, input);
    }

    @DeleteMapping("/modules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteModule(@PathVariable Long id) {
        catalog.deleteModule(id);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail catalogError(ResponseStatusException exception) {
        return exception.getBody();
    }

    @ExceptionHandler({DataIntegrityViolationException.class, ConcurrencyFailureException.class})
    public ProblemDetail catalogConflict() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "The change conflicted with other catalog data. Reload the page and try again.");
    }
}
