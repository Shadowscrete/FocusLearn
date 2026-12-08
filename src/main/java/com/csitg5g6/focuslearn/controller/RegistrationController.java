package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.UserRepository;
import com.csitg5g6.focuslearn.service.AuthRateLimiter;
import com.csitg5g6.focuslearn.service.PasswordHasher;
import com.csitg5g6.focuslearn.service.StudentCatalogService;
import com.csitg5g6.focuslearn.service.StudentDashboardService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.*;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/auth")
public class RegistrationController {
    private static final Set<String> FREE_AVATARS = Set.of("Pebble", "Orbit", "Sprout", "Pixel", "Comet", "Nova");
    private static final Pattern BIRTHDATE_FORMAT = Pattern.compile("[0-9]{4}-[0-9]{2}-[0-9]{2}");
    private static final Pattern PASSWORD_COMPLEXITY =
            Pattern.compile("(?=.*\\p{Lu})(?=.*\\p{Ll})(?=.*\\p{Nd})(?=.*[\\p{P}\\p{S}]).*", Pattern.DOTALL);
    private static final String SESSION_USER = CurrentUser.SESSION_KEY;
    private static final String SESSION_ZONE = "focuslearnTimeZone";
    private final UserRepository users;
    private final StudentDashboardService dashboards;
    private final StudentCatalogService catalog;
    private final PasswordHasher passwords;
    private final AuthRateLimiter limiter;

    public RegistrationController(UserRepository users, StudentDashboardService dashboards, StudentCatalogService catalog,
                                  PasswordHasher passwords, AuthRateLimiter limiter) {
        this.users = users;
        this.dashboards = dashboards;
        this.catalog = catalog;
        this.passwords = passwords;
        this.limiter = limiter;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@RequestBody Registration request, HttpServletRequest httpRequest) {
        if (!limiter.allowRegistrationFrom(httpRequest.getRemoteAddr())) return tooManyAttempts();
        String username = request.username() == null ? "" : request.username().strip();
        String email = request.email() == null ? "" : request.email().strip().toLowerCase(Locale.ROOT);
        String password = request.password();
        if (!validUsername(username) || email.length() > 254
                || !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            return ResponseEntity.badRequest().body(Map.of("message",
                    "Enter a username of 3–18 characters and a valid email."));
        }
        if (password != null && password.length() > 128) {
            return ResponseEntity.badRequest().body(Map.of("message", "Your password is too long."));
        }
        if (password == null || password.length() < 8 || !PASSWORD_COMPLEXITY.matcher(password).matches()) {
            return ResponseEntity.badRequest().body(Map.of("message",
                    "Use at least 8 characters, including an uppercase letter, a lowercase letter, a number, and a symbol."));
        }

        if (users.existsByUsernameIgnoreCase(username)) {
            return ResponseEntity.status(409).body(Map.of("message", "That username or email is already in use."));
        }
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setRole("STUDENT");
        user.setOnboardingStage("setup");
        user.setPasswordHash(passwords.hash(password));
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            return ResponseEntity.status(409).body(Map.of("message", "That username or email is already in use."));
        }
        startSession(user, timeZone(request.timeZone()), httpRequest);
        return ResponseEntity.status(201).body(Map.of("message", "Your account was created."));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Credentials credentials, HttpServletRequest request) {
        String email = credentials.email() == null ? "" : credentials.email().strip().toLowerCase(Locale.ROOT);
        String password = credentials.password();
        if (!limiter.allowLoginFrom(request.getRemoteAddr())) return tooManyAttempts();
        if (email.isEmpty() || email.length() > 254 || password == null || password.isEmpty() || password.length() > 128) {
            return invalidLogin();
        }
        if (limiter.accountLocked(email)) return tooManyAttempts();
        User user = users.findByEmail(email).orElse(null);
        if (!passwords.matches(password, user == null ? null : user.getPasswordHash())) {
            limiter.recordFailure(email);
            return invalidLogin();
        }
        limiter.recordSuccess(email);
        startSession(user, timeZone(credentials.timeZone()), request);
        return ResponseEntity.ok(signedInUser(user));
    }

    @ExceptionHandler({DataAccessResourceFailureException.class, CannotCreateTransactionException.class})
    public ResponseEntity<Map<String, String>> databaseUnavailable() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("message", "FocusLearn could not reach the database. Try again in a moment."));
    }

    private void startSession(User user, ZoneId zone, HttpServletRequest request) {
        HttpSession previous = request.getSession(false);
        if (previous != null) previous.invalidate();
        HttpSession session = request.getSession();
        session.setAttribute(SESSION_USER, user.getUserID());
        session.setAttribute(SESSION_ZONE, zone.getId());
    }

    @GetMapping("/session")
    public ResponseEntity<SignedInUser> session(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute(SESSION_USER) instanceof Long id) {
            return users.findById(id).map(user -> ResponseEntity.ok(signedInUser(user)))
                    .orElseGet(() -> ResponseEntity.status(401).build());
        }
        return ResponseEntity.status(401).build();
    }

    @PostMapping("/student-onboarding")
    public ResponseEntity<?> studentOnboarding(@RequestBody Onboarding profile, HttpServletRequest request) {
        User user = sessionUser(request);
        if (user == null) return ResponseEntity.status(401).build();
        if (!"STUDENT".equals(user.getRole())) return ResponseEntity.status(403).build();
        if (!"setup".equals(user.getOnboardingStage())) return ResponseEntity.noContent().build();

        LocalDate today = LocalDate.now(timeZone((String) request.getSession(false).getAttribute(SESSION_ZONE)));
        LocalDate birthdate = parseBirthdate(profile.birthdate());
        if (birthdate == null || birthdate.isAfter(today)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Enter a valid birthdate on or before today."));
        }
        if (profile.avatar() == null || !FREE_AVATARS.contains(profile.avatar())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Choose one of the free avatars."));
        }
        int age = Period.between(birthdate, today).getYears();
        users.completeSetup(user.getUserID(), age, profile.avatar(), Boolean.TRUE.equals(profile.dyslexia()));
        return ResponseEntity.noContent().build();
    }

    private LocalDate parseBirthdate(String value) {
        if (value == null || !BIRTHDATE_FORMAT.matcher(value).matches() || value.startsWith("0000")) return null;
        try {
            return LocalDate.parse(value);
        } catch (DateTimeException exception) {
            return null;
        }
    }

    @PostMapping("/student-tour")
    public ResponseEntity<Void> studentTour(HttpServletRequest request) {
        User user = sessionUser(request);
        if (user == null) return ResponseEntity.status(401).build();
        if (!"STUDENT".equals(user.getRole())) return ResponseEntity.status(403).build();
        if ("setup".equals(user.getOnboardingStage())) return ResponseEntity.status(409).build();
        users.completeTour(user.getUserID());
        return ResponseEntity.noContent().build();
    }

    private User sessionUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute(SESSION_USER) instanceof Long id
                ? users.findById(id).orElse(null) : null;
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/student-activity")
    public ResponseEntity<?> studentActivity(HttpServletRequest request) {
        User user = sessionUser(request);
        if (user == null) return ResponseEntity.status(401).build();
        if (!"STUDENT".equals(user.getRole())) return ResponseEntity.status(403).build();
        ZoneId zone = timeZone((String) request.getSession(false).getAttribute(SESSION_ZONE));
        dashboards.recordActivity(user.getUserID(), zone);
        return ResponseEntity.ok(dashboards.streak(user.getUserID(), zone));
    }

    @GetMapping("/student-catalog")
    public ResponseEntity<List<StudentCatalogService.CourseView>> studentCatalog(HttpServletRequest request) {
        User user = sessionUser(request);
        if (user == null) return ResponseEntity.status(401).build();
        if (!"STUDENT".equals(user.getRole())) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(catalog.courses());
    }

    @GetMapping("/student-dashboard")
    public ResponseEntity<StudentDashboardService.Dashboard> studentDashboard(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute(SESSION_USER) instanceof Long id)) {
            return ResponseEntity.status(401).build();
        }
        User user = users.findById(id).orElse(null);
        if (user == null) return ResponseEntity.status(401).build();
        if (!"STUDENT".equals(user.getRole())) return ResponseEntity.status(403).build();
        if ("setup".equals(user.getOnboardingStage())) return ResponseEntity.status(409).build();
        return ResponseEntity.ok(dashboards.overview(user, timeZone((String) session.getAttribute(SESSION_ZONE))));
    }

    private ZoneId timeZone(String value) {
        try {
            return value == null ? ZoneId.of("UTC") : ZoneId.of(value);
        } catch (DateTimeException exception) {
            return ZoneId.of("UTC");
        }
    }

    @PatchMapping("/student-profile")
    public ResponseEntity<?> updateStudentProfile(@RequestBody ProfileUpdate profile, HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute(SESSION_USER) instanceof Long id)) {
            return ResponseEntity.status(401).build();
        }
        User user = users.findById(id).orElse(null);
        if (user == null) return ResponseEntity.status(401).build();
        if (!"STUDENT".equals(user.getRole())) return ResponseEntity.status(403).build();

        String username = profile.username() == null ? "" : profile.username().strip();
        if (!validUsername(username)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Enter a username of 3 to 18 characters."));
        }
        if (users.existsByUsernameIgnoreCaseAndUserIDNot(username, user.getUserID())) {
            return ResponseEntity.status(409).body(Map.of("message", "That username is already in use."));
        }
        try {
            user.setUsername(username);
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            return ResponseEntity.status(409).body(Map.of("message", "That username is already in use."));
        }
        return ResponseEntity.ok(signedInUser(user));
    }

    private SignedInUser signedInUser(User user) {
        return new SignedInUser(user.getUsername(), user.getRole(), user.getOnboardingStage());
    }

    private ResponseEntity<Map<String, String>> invalidLogin() {
        return ResponseEntity.status(401).body(Map.of("message", "The email or password is incorrect."));
    }

    /** 3 to 18 characters, matching the users_username_check constraint in Supabase. */
    static boolean validUsername(String username) {
        int length = username.codePointCount(0, username.length());
        return length >= 3 && length <= 18;
    }

    private static ResponseEntity<Map<String, String>> tooManyAttempts() {
        return ResponseEntity.status(429).header("Retry-After", "900")
                .body(Map.of("message", "Too many attempts. Wait a few minutes and try again."));
    }

    public record Registration(String username, String email, String password, String timeZone) {
        @Override
        public String toString() {
            return "Registration[redacted]";
        }
    }

    public record Credentials(String email, String password, String timeZone) {
        @Override
        public String toString() {
            return "Credentials[redacted]";
        }
    }
    public record SignedInUser(String username, String role, String onboardingStage) {}
    public record Onboarding(String birthdate, String avatar, Boolean dyslexia) {
        @Override
        public String toString() {
            return "Onboarding[redacted]";
        }
    }
    public record ProfileUpdate(String username) {}
}
