package com.csitg5g6.focuslearn.repository;
import com.csitg5g6.focuslearn.entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    List<Enrollment> findByUser_UserID(Long userId);
    Optional<Enrollment> findByEnrollmentIDAndUser_UserID(Long enrollmentId, Long userId);
}
