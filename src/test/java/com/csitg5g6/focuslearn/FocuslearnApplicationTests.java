package com.csitg5g6.focuslearn;

import com.csitg5g6.focuslearn.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockHttpSession;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@AutoConfigureMockMvc
class FocuslearnApplicationTests {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserRepository users;

	@Test
	void contextLoads() {
	}

	@Test
	void doesNotExposeUnauthenticatedCrudEndpoints() throws Exception {
		mvc.perform(get("/api/users")).andExpect(status().isNotFound());
		mvc.perform(delete("/api/users/1")).andExpect(status().isNotFound());
		mvc.perform(get("/api/enrollments")).andExpect(status().isNotFound());
		mvc.perform(get("/api/accessibility-profiles")).andExpect(status().isNotFound());
	}

	@Test
	void registersAccountAndRejectsDuplicate() throws Exception {
		String account = """
				{"username":"demo-student","email":"demo@example.test","password":"Demo123!"}
				""";
		var registration = mvc.perform(post("/api/auth/register").contentType("application/json").content(account))
				.andExpect(status().isCreated()).andReturn();
		var newSession = (MockHttpSession) registration.getRequest().getSession(false);
		mvc.perform(get("/api/auth/session").session(newSession))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.onboardingStage").value("setup"));
		assertThat(users.findByEmail("demo@example.test").orElseThrow().getPasswordHash())
				.startsWith("pbkdf2-sha256$600000$")
				.doesNotContain("Demo123!");
		mvc.perform(post("/api/auth/register").contentType("application/json").content(account))
				.andExpect(status().isConflict());
		mvc.perform(post("/api/auth/login").contentType("application/json")
				.content(account.replace("Demo123!", "incorrect password")))
				.andExpect(status().isUnauthorized());
		var login = mvc.perform(post("/api/auth/login").contentType("application/json").content(account))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.username").value("demo-student"))
				.andReturn();
		var session = (MockHttpSession) login.getRequest().getSession(false);
		mvc.perform(get("/api/auth/student-dashboard").session(session))
				.andExpect(status().isConflict());
		mvc.perform(post("/api/auth/student-onboarding").session(session).contentType("application/json")
				.content("{\"avatar\":\"Pebble\",\"dyslexia\":true}"))
				.andExpect(status().isBadRequest());
		mvc.perform(post("/api/auth/student-onboarding").session(session).contentType("application/json")
				.content("{\"birthdate\":\"2010-02-29\",\"avatar\":\"Pebble\"}"))
				.andExpect(status().isBadRequest());
		mvc.perform(post("/api/auth/student-onboarding").session(session).contentType("application/json")
				.content("{\"birthdate\":\"9999-01-01\",\"avatar\":\"Pebble\"}"))
				.andExpect(status().isBadRequest());
		mvc.perform(post("/api/auth/student-onboarding").session(session).contentType("application/json")
				.content("{\"birthdate\":\"2008-02-29\",\"avatar\":\"Unknown\"}"))
				.andExpect(status().isBadRequest());
		mvc.perform(post("/api/auth/student-onboarding").session(session).contentType("application/json")
				.content("{\"birthdate\":\"2008-02-29\",\"avatar\":\"Pebble\",\"dyslexia\":true}"))
				.andExpect(status().isNoContent());
		mvc.perform(get("/api/auth/student-dashboard").session(session))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.avatar").value("Pebble"))
				.andExpect(jsonPath("$.dyslexia").value(true))
				.andExpect(jsonPath("$.tourPending").value(true))
				.andExpect(jsonPath("$.currentStreak").value(0))
				.andExpect(jsonPath("$.longestStreak").value(0));
		mvc.perform(post("/api/auth/student-activity")).andExpect(status().isUnauthorized());
		mvc.perform(post("/api/auth/student-activity").session(session))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.currentStreak").value(1))
				.andExpect(jsonPath("$.longestStreak").value(1));
		mvc.perform(post("/api/auth/student-activity").session(session))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.currentStreak").value(1))
				.andExpect(jsonPath("$.longestStreak").value(1));
		mvc.perform(post("/api/auth/student-tour").session(session)).andExpect(status().isNoContent());
		var repeat = mvc.perform(post("/api/auth/login").contentType("application/json").content(account))
				.andExpect(status().isOk()).andReturn();
		var repeatSession = (MockHttpSession) repeat.getRequest().getSession(false);
		mvc.perform(get("/api/auth/student-dashboard").session(repeatSession))
				.andExpect(jsonPath("$.tourPending").value(false))
				.andExpect(jsonPath("$.currentStreak").value(1));
		String profile = """
				{"username":"updated-student"}
				""";
		mvc.perform(patch("/api/auth/student-profile").contentType("application/json").content(profile))
				.andExpect(status().isUnauthorized());
		mvc.perform(patch("/api/auth/student-profile").session(repeatSession)
				.contentType("application/json").content(profile))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.username").value("updated-student"));
		mvc.perform(get("/api/auth/student-dashboard").session(repeatSession))
				.andExpect(jsonPath("$.username").value("updated-student"));
		mvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());
		mvc.perform(get("/api/auth/session").session(session)).andExpect(status().isUnauthorized());
	}
}
