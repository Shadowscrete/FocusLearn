package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.repository.UserRepository;
import com.csitg5g6.focuslearn.service.AuthRateLimiter;
import com.csitg5g6.focuslearn.service.PasswordHasher;
import com.csitg5g6.focuslearn.service.StudentCatalogService;
import com.csitg5g6.focuslearn.service.StudentDashboardService;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LoginDatabaseFailureTests {
    @Test
    void loginReportsDatabaseUnavailabilityAsAServiceError() throws Exception {
        UserRepository users = mock(UserRepository.class);
        when(users.findByEmail("student@example.test"))
                .thenThrow(new DataAccessResourceFailureException("Connection pool exhausted"));
        var controller = new RegistrationController(users, mock(StudentDashboardService.class),
                mock(StudentCatalogService.class), new PasswordHasher(), new AuthRateLimiter());

        MockMvcBuilders.standaloneSetup(controller).build()
                .perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"student@example.test","password":"Example123!"}
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("FocusLearn could not reach the database. Try again in a moment."));
    }
}
