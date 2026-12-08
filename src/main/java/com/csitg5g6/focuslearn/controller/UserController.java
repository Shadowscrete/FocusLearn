package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.UserRepository;
import com.csitg5g6.focuslearn.service.AccountService;
import com.csitg5g6.focuslearn.service.AuthRateLimiter;
import com.csitg5g6.focuslearn.service.PasswordHasher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** User CRUD. Every endpoint needs a signed-in user and only reaches that user's own account. */
@RestController
@RequestMapping("/api/users")
public class UserController {
  private final UserRepository repository;
  private final AccountService accounts;
  private final PasswordHasher passwords;
  private final AuthRateLimiter limiter;

  public UserController(UserRepository repository, AccountService accounts, PasswordHasher passwords,
                        AuthRateLimiter limiter) {
    this.repository = repository;
    this.accounts = accounts;
    this.passwords = passwords;
    this.limiter = limiter;
  }

  @GetMapping
  public ResponseEntity<List<User>> getAll(HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    return ResponseEntity.ok(repository.findById(me).map(List::of).orElse(List.of()));
  }

  @GetMapping("/{id}")
  public ResponseEntity<User> getById(@PathVariable Long id, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    if (!me.equals(id)) return ResponseEntity.status(403).build();
    return repository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
  }

  @PutMapping("/{id}")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody User item, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    if (!me.equals(id)) return ResponseEntity.status(403).build();
    User existing = repository.findById(id).orElse(null);
    if (existing == null) return ResponseEntity.notFound().build();

    String username = item.getUsername() == null ? "" : item.getUsername().strip();
    if (!RegistrationController.validUsername(username)) {
      return ResponseEntity.badRequest().body(Map.of("message", "Enter a username of 3 to 18 characters."));
    }
    if (repository.existsByUsernameIgnoreCaseAndUserIDNot(username, id)) {
      return ResponseEntity.status(409).body(Map.of("message", "That username is already in use."));
    }
    try {
      existing.setUsername(username);
      return ResponseEntity.ok(repository.saveAndFlush(existing));
    } catch (DataIntegrityViolationException exception) {
      return ResponseEntity.status(409).body(Map.of("message", "That username is already in use."));
    }
  }

  /** Deletes the signed-in account. The body must repeat the account's password. */
  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable Long id, @RequestBody(required = false) DeleteRequest body,
                                  HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    if (!me.equals(id)) return ResponseEntity.status(403).build();
    User user = repository.findById(id).orElse(null);
    if (user == null) return ResponseEntity.notFound().build();
    String password = body == null ? null : body.password();
    if (password == null || password.isEmpty() || password.length() > 128) {
      return ResponseEntity.badRequest().body(Map.of("message", "Enter your password to delete your account."));
    }
    // Shares the sign-in failure count, so this cannot be used to guess passwords past the sign-in limit.
    if (limiter.accountLocked(user.getEmail())) {
      return ResponseEntity.status(429).header("Retry-After", "900")
          .body(Map.of("message", "Too many attempts. Wait a few minutes and try again."));
    }
    if (!passwords.matches(password, user.getPasswordHash())) {
      limiter.recordFailure(user.getEmail());
      return ResponseEntity.status(403).body(Map.of("message", "That password is incorrect."));
    }
    limiter.recordSuccess(user.getEmail());
    if (!accounts.deleteAccount(id)) return ResponseEntity.notFound().build();
    HttpSession session = request.getSession(false);
    if (session != null) session.invalidate();
    return ResponseEntity.noContent().build();
  }

  public record DeleteRequest(String password) {
    @Override
    public String toString() {
      return "DeleteRequest[redacted]";
    }
  }
}
