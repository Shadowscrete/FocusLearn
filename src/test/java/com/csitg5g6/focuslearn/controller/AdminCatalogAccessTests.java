package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.UserRepository;
import com.csitg5g6.focuslearn.service.AdminCatalogService;
import com.csitg5g6.focuslearn.service.AdminCatalogService.ModuleInput;
import com.csitg5g6.focuslearn.service.AdminCatalogService.ModuleView;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Optional;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminCatalogController.class)
class AdminCatalogAccessTests {
    @Autowired
    private MockMvc mvc;

    @MockBean
    private UserRepository users;

    @MockBean
    private AdminCatalogService catalog;

    @ParameterizedTest
    @ValueSource(strings = {"courses", "modules"})
    void requiresAnAdminForEveryCatalogOperation(String resource) throws Exception {
        String path = "/api/admin/" + resource;
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        mvc.perform(get(path + "/1")).andExpect(status().isUnauthorized());
        mvc.perform(post(path)).andExpect(status().isUnauthorized());
        mvc.perform(put(path + "/1")).andExpect(status().isUnauthorized());
        mvc.perform(delete(path + "/1")).andExpect(status().isUnauthorized());

        setRole("STUDENT");
        MockHttpSession student = signedInSession();
        mvc.perform(get(path).session(student)).andExpect(status().isForbidden());
        mvc.perform(get(path + "/1").session(student)).andExpect(status().isForbidden());
        mvc.perform(post(path).session(student)).andExpect(status().isForbidden());
        mvc.perform(put(path + "/1").session(student)).andExpect(status().isForbidden());
        mvc.perform(delete(path + "/1").session(student)).andExpect(status().isForbidden());
        verifyNoInteractions(catalog);
    }

    @Test
    void usesTheSessionAdminAsCreatorAndChecksTheCurrentRole() throws Exception {
        setRole("ADMIN");
        MockHttpSession admin = signedInSession();
        given(catalog.createModule(new ModuleInput("Practice", "8", BigDecimal.ONE), 42L))
                .willReturn(new ModuleView("12", "8", "Practice", 1));

        mvc.perform(post("/api/admin/modules").session(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Practice","courseId":"8","sequenceOrder":1,"creatorId":99}
                                """))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value("12"));

        setRole("STUDENT");
        mvc.perform(get("/api/admin/modules").session(admin)).andExpect(status().isForbidden());
        given(users.findById(42L)).willReturn(Optional.empty());
        mvc.perform(get("/api/admin/modules").session(admin)).andExpect(status().isUnauthorized());
    }

    private void setRole(String role) {
        User user = new User();
        user.setUserID(42L);
        user.setRole(role);
        given(users.findById(42L)).willReturn(Optional.of(user));
    }

    private MockHttpSession signedInSession() {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CurrentUser.SESSION_KEY, 42L);
        return session;
    }
}
