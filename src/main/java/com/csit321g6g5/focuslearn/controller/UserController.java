package com.csitg5g6.focuslearn.controller;
import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.UserRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.List;
@RestController
@RequestMapping("/api/users")
@CrossOrigin
public class UserController {
  private final UserRepository repository;
  public UserController(UserRepository repository) { 
    this.repository=repository; 
  }
  @GetMapping public List<User> getAll() { 
    return repository.findAll(); 
  }

  @GetMapping("/{id}") 
  public ResponseEntity<User> getById(@PathVariable Long id) {
    return repository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
  }
  
  @PutMapping("/{id}") public ResponseEntity<User> update(@PathVariable Long id,@RequestBody User item) {
    return repository.findById(id).map(existing -> {
      existing.setUsername(item.getUsername());
      return ResponseEntity.ok(repository.save(existing));
    }).orElse(ResponseEntity.notFound().build());
  }
  @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) {
    if(!repository.existsById(id)) return ResponseEntity.notFound().build();
    repository.deleteById(id); return ResponseEntity.noContent().build();
  }
}
