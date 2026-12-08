package com.csitg5g6.focuslearn.repository;
import com.csitg5g6.focuslearn.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    List<User> findByEmailEndingWith(String suffix);

    /** The Supabase users table has no unique constraint on username, so uniqueness is checked here. */
    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByUsernameIgnoreCaseAndUserIDNot(String username, Long userId);

    @Transactional
    @Modifying
    @Query("update User u set u.age = :age, u.avatar = :avatar, u.dyslexia = :dyslexia, u.onboardingStage = 'tour' "
            + "where u.userID = :id and u.onboardingStage = 'setup'")
    int completeSetup(Long id, Integer age, String avatar, Boolean dyslexia);

    @Transactional
    @Modifying
    @Query("update User u set u.onboardingStage = 'complete' where u.userID = :id and u.onboardingStage = 'tour'")
    void completeTour(Long id);
}
