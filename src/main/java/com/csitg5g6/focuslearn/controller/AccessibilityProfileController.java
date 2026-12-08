package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.entity.AccessibilityProfile;
import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.AccessibilityProfileRepository;
import com.csitg5g6.focuslearn.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Accessibility profile CRUD for the signed-in user. Each user has at most one profile, and it is
 * always linked to the session user (the body cannot set the user).
 */
@RestController
@RequestMapping("/api/accessibility-profiles")
public class AccessibilityProfileController {
  private final AccessibilityProfileRepository repository;
  private final UserRepository users;

  public AccessibilityProfileController(AccessibilityProfileRepository repository, UserRepository users) {
    this.repository = repository;
    this.users = users;
  }

  @GetMapping
  public ResponseEntity<List<AccessibilityProfile>> getAll(HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    return ResponseEntity.ok(repository.findByUser_UserID(me).map(List::of).orElse(List.of()));
  }

  @GetMapping("/{id}")
  public ResponseEntity<AccessibilityProfile> getById(@PathVariable Long id, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    return own(id, me).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
  }

  @PostMapping
  public ResponseEntity<?> create(@RequestBody AccessibilityProfile item, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    User user = users.findById(me).orElse(null);
    if (user == null) return ResponseEntity.status(401).build();
    if (repository.findByUser_UserID(me).isPresent()) {
      return ResponseEntity.status(409).body(Map.of("message", "You already have an accessibility profile."));
    }
    String invalid = invalidSettings(item);
    if (invalid != null) return ResponseEntity.badRequest().body(Map.of("message", invalid));
    AccessibilityProfile profile = new AccessibilityProfile();
    profile.setUser(user);
    copySettings(item, profile);
    try {
      return ResponseEntity.status(201).body(repository.saveAndFlush(profile));
    } catch (DataIntegrityViolationException exception) {
      return ResponseEntity.status(409).body(Map.of("message", "You already have an accessibility profile."));
    }
  }

  @PutMapping("/{id}")
  public ResponseEntity<?> update(@PathVariable Long id, @RequestBody AccessibilityProfile item,
                                  HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    AccessibilityProfile existing = own(id, me).orElse(null);
    if (existing == null) return ResponseEntity.notFound().build();
    String invalid = invalidSettings(item);
    if (invalid != null) return ResponseEntity.badRequest().body(Map.of("message", invalid));
    copySettings(item, existing);
    return ResponseEntity.ok(repository.save(existing));
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<Void> delete(@PathVariable Long id, HttpServletRequest request) {
    Long me = CurrentUser.id(request);
    if (me == null) return ResponseEntity.status(401).build();
    AccessibilityProfile profile = own(id, me).orElse(null);
    if (profile == null) return ResponseEntity.notFound().build();
    repository.delete(profile);
    return ResponseEntity.noContent().build();
  }

  private java.util.Optional<AccessibilityProfile> own(Long id, Long me) {
    return repository.findByUser_UserID(me).filter(profile -> profile.getProfileID().equals(id));
  }

  private static final Pattern FONT_FAMILY = Pattern.compile("[\\p{L}\\p{N} '\\-]{1,100}");
  private static final Pattern COLOR_THEME = Pattern.compile("[A-Za-z0-9_\\-]{1,50}");

  /** A message naming the first setting out of range, or null when every given setting is valid. */
  private static String invalidSettings(AccessibilityProfile item) {
    if (item.getFontFamily() != null && !FONT_FAMILY.matcher(item.getFontFamily()).matches()) {
      return "Font family must be 1 to 100 letters, numbers, spaces, hyphens or apostrophes.";
    }
    if (item.getFontSize() != null && (item.getFontSize() < 8 || item.getFontSize() > 72)) {
      return "Font size must be between 8 and 72.";
    }
    if (item.getColorTheme() != null && !COLOR_THEME.matcher(item.getColorTheme()).matches()) {
      return "Color theme must be 1 to 50 letters, numbers, hyphens or underscores.";
    }
    if (outside(item.getTtsSpeed(), 0.5f, 3.0f)) return "Speech speed must be between 0.5 and 3.";
    if (outside(item.getLineSpacing(), 1.0f, 3.0f)) return "Line spacing must be between 1 and 3.";
    if (outside(item.getLetterSpacing(), 0.0f, 1.0f)) return "Letter spacing must be between 0 and 1.";
    return null;
  }

  /** True for a given value outside [min, max]; NaN counts as outside. */
  private static boolean outside(Float value, float min, float max) {
    return value != null && !(value >= min && value <= max);
  }

  /** Copies only the settings; the id and owning user stay as they are. */
  private static void copySettings(AccessibilityProfile from, AccessibilityProfile to) {
    if (from.getFontFamily() != null) to.setFontFamily(from.getFontFamily());
    if (from.getFontSize() != null) to.setFontSize(from.getFontSize());
    if (from.getColorTheme() != null) to.setColorTheme(from.getColorTheme());
    if (from.getFocusModeDefault() != null) to.setFocusModeDefault(from.getFocusModeDefault());
    if (from.getTtsSpeed() != null) to.setTtsSpeed(from.getTtsSpeed());
    if (from.getLineSpacing() != null) to.setLineSpacing(from.getLineSpacing());
    if (from.getLetterSpacing() != null) to.setLetterSpacing(from.getLetterSpacing());
  }
}
