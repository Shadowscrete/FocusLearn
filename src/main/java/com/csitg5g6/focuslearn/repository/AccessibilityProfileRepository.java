package com.csitg5g6.focuslearn.repository;
import com.csitg5g6.focuslearn.entity.AccessibilityProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface AccessibilityProfileRepository extends JpaRepository<AccessibilityProfile, Long> {
    Optional<AccessibilityProfile> findByUser_UserID(Long userId);
}
