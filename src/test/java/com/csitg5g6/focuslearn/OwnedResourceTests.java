package com.csitg5g6.focuslearn;

import com.csitg5g6.focuslearn.repository.UserRepository;
import com.csitg5g6.focuslearn.service.AccountService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class OwnedResourceTests {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserRepository users;

	@Autowired
	private AccountService accounts;

	/** Tests run against Supabase: remove their accounts (all @example.test, a reserved domain) before and after. */
	@BeforeEach
	@AfterEach
	void removeTestAccounts() {
		users.findByEmailEndingWith("@example.test").forEach(user -> accounts.deleteAccount(user.getUserID()));
	}

	private MockHttpSession register(String name) throws Exception {
		String body = "{\"username\":\"%s\",\"email\":\"%s@example.test\",\"password\":\"Demo123!\"}".formatted(name, name);
		return (MockHttpSession) mvc.perform(post("/api/auth/register").contentType("application/json").content(body))
				.andExpect(status().isCreated()).andReturn().getRequest().getSession(false);
	}

	private long idOf(String name) {
		return users.findByEmail(name + "@example.test").orElseThrow().getUserID();
	}

	@Test
	void anonymousRequestsAreRefused() throws Exception {
		mvc.perform(get("/api/users")).andExpect(status().isUnauthorized());
		mvc.perform(delete("/api/users/1")).andExpect(status().isUnauthorized());
		mvc.perform(get("/api/enrollments")).andExpect(status().isUnauthorized());
		mvc.perform(post("/api/enrollments").contentType("application/json").content("{\"courseId\":1}"))
				.andExpect(status().isUnauthorized());
		mvc.perform(get("/api/accessibility-profiles")).andExpect(status().isUnauthorized());
	}

	@Test
	void usersOnlyReachTheirOwnRecords() throws Exception {
		MockHttpSession alice = register("owner-alice");
		MockHttpSession bob = register("owner-bob");
		long aliceId = idOf("owner-alice");

		mvc.perform(get("/api/users").session(bob))
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].username").value("owner-bob"));
		mvc.perform(get("/api/users/" + aliceId).session(bob)).andExpect(status().isForbidden());
		mvc.perform(put("/api/users/" + aliceId).session(bob).contentType("application/json")
				.content("{\"username\":\"hacked\"}")).andExpect(status().isForbidden());
		mvc.perform(delete("/api/users/" + aliceId).session(bob)).andExpect(status().isForbidden());

		mvc.perform(put("/api/users/" + aliceId).session(alice).contentType("application/json")
				.content("{\"username\":null}")).andExpect(status().isBadRequest());
		mvc.perform(put("/api/users/" + aliceId).session(alice).contentType("application/json")
				.content("{\"username\":\"owner-bob\"}")).andExpect(status().isConflict());
		mvc.perform(put("/api/users/" + aliceId).session(alice).contentType("application/json")
				.content("{\"username\":\"owner-alice2\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.username").value("owner-alice2"));

		mvc.perform(post("/api/enrollments").session(alice).contentType("application/json")
				.content("{\"courseId\":999999}")).andExpect(status().isBadRequest());
	}

	@Test
	void accessibilityProfileSavesForSessionUserAndAccountDeletes() throws Exception {
		MockHttpSession carol = register("owner-carol");
		MockHttpSession dave = register("owner-dave");
		long carolId = idOf("owner-carol");

		String created = mvc.perform(post("/api/accessibility-profiles").session(carol).contentType("application/json")
						.content("{\"fontSize\":18,\"colorTheme\":\"dark\"}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.fontSize").value(18))
				.andReturn().getResponse().getContentAsString();
		String profileId = created.replaceAll(".*\"profileID\":(\\d+).*", "$1");

		mvc.perform(post("/api/accessibility-profiles").session(carol).contentType("application/json")
				.content("{\"fontSize\":20}")).andExpect(status().isConflict());
		mvc.perform(put("/api/accessibility-profiles/" + profileId).session(carol).contentType("application/json")
				.content("{\"fontSize\":22}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.fontSize").value(22));
		mvc.perform(get("/api/accessibility-profiles/" + profileId).session(dave)).andExpect(status().isNotFound());
		mvc.perform(delete("/api/accessibility-profiles/" + profileId).session(dave)).andExpect(status().isNotFound());

		mvc.perform(post("/api/accessibility-profiles").session(dave).contentType("application/json")
				.content("{\"fontSize\":500}")).andExpect(status().isBadRequest());
		mvc.perform(put("/api/accessibility-profiles/" + profileId).session(carol).contentType("application/json")
				.content("{\"fontFamily\":\"<script>\"}")).andExpect(status().isBadRequest());
		mvc.perform(put("/api/accessibility-profiles/" + profileId).session(carol).contentType("application/json")
				.content("{\"ttsSpeed\":99}")).andExpect(status().isBadRequest());

		mvc.perform(post("/api/auth/student-activity").session(carol)).andExpect(status().isOk());
		mvc.perform(delete("/api/users/" + carolId).session(carol)).andExpect(status().isBadRequest());
		mvc.perform(delete("/api/users/" + carolId).session(carol).contentType("application/json")
				.content("{\"password\":\"Wrong123!\"}")).andExpect(status().isForbidden());
		assertThat(users.findById(carolId)).isPresent();
		mvc.perform(delete("/api/users/" + carolId).session(carol).contentType("application/json")
				.content("{\"password\":\"Demo123!\"}")).andExpect(status().isNoContent());
		assertThat(users.findById(carolId)).isEmpty();
		mvc.perform(get("/api/auth/session").session(carol)).andExpect(status().isUnauthorized());
	}

	@Test
	void repeatedWrongPasswordsLockTheAccountForAWhile() throws Exception {
		register("owner-erin");
		String wrong = "{\"email\":\"owner-erin@example.test\",\"password\":\"Wrong123!\"}";
		for (int i = 0; i < 5; i++) {
			mvc.perform(post("/api/auth/login").contentType("application/json").content(wrong))
					.andExpect(status().isUnauthorized());
		}
		mvc.perform(post("/api/auth/login").contentType("application/json")
						.content(wrong.replace("Wrong123!", "Demo123!")))
				.andExpect(status().isTooManyRequests());
	}

	@Test
	void crossSiteWritesAreRefused() throws Exception {
		MockHttpSession frank = register("owner-frank");
		mvc.perform(post("/api/auth/student-activity").session(frank).header("Sec-Fetch-Site", "cross-site"))
				.andExpect(status().isForbidden());
		mvc.perform(post("/api/auth/student-activity").session(frank).header("Origin", "https://evil.example"))
				.andExpect(status().isForbidden());
		mvc.perform(post("/api/auth/student-activity").session(frank).header("Sec-Fetch-Site", "same-origin"))
				.andExpect(status().isOk());
		mvc.perform(post("/api/auth/student-activity").session(frank).header("Origin", "http://localhost"))
				.andExpect(status().isOk());
	}
}
