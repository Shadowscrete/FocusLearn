package com.csitg5g6.focuslearn.service;

import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.entity.UserStreak;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentDashboardService {
    private final EntityManager entities;
    private final StudentCatalogService catalog;

    public StudentDashboardService(EntityManager entities, StudentCatalogService catalog) {
        this.entities = entities;
        this.catalog = catalog;
    }

    @Transactional
    public void recordActivity(Long userId, ZoneId zone) {
        User user = entities.find(User.class, userId, LockModeType.PESSIMISTIC_WRITE);
        if (user == null) return; // account was deleted while the session was still open
        UserStreak streak = findStreak(userId);
        if (streak == null) {
            streak = new UserStreak();
            streak.setUser(user);
            entities.persist(streak);
        }

        LocalDate today = LocalDate.now(zone);
        LocalDate last = streak.getLastActiveDate();
        if (last != null && !last.isBefore(today)) return;

        int days = today.minusDays(1).equals(last) ? count(streak.getCurrentStreak()) + 1 : 1;
        streak.setCurrentStreak(days);
        streak.setLongestStreak(Math.max(days, count(streak.getLongestStreak())));
        streak.setLastActiveDate(today);
    }

    @Transactional(readOnly = true)
    public Dashboard overview(User user, ZoneId zone) {
        Long id = user.getUserID();
        Streak streak = streak(id, zone);
        return new Dashboard(id.toString(), user.getUsername(), streak.currentStreak(), streak.longestStreak(),
                recentCourse(id), user.getAvatar(), user.getDyslexia(), "tour".equals(user.getOnboardingStage()),
                catalog.courses());
    }

    @Transactional(readOnly = true)
    public Streak streak(Long userId, ZoneId zone) {
        UserStreak streak = findStreak(userId);
        LocalDate yesterday = LocalDate.now(zone).minusDays(1);
        int current = streak != null && streak.getLastActiveDate() != null
                && !streak.getLastActiveDate().isBefore(yesterday) ? count(streak.getCurrentStreak()) : 0;
        return new Streak(current, streak == null ? 0 : count(streak.getLongestStreak()));
    }

    private UserStreak findStreak(Long userId) {
        return entities.createQuery("select s from UserStreak s where s.user.userID = :userId", UserStreak.class)
                .setParameter("userId", userId).getResultList().stream().findFirst().orElse(null);
    }

    private RecentCourse recentCourse(Long userId) {
        var recent = entities.createQuery("""
                select p.page.module.course from UserProgress p
                where p.user.userID = :userId and p.lastAccessed is not null
                order by p.lastAccessed desc, p.progressID desc
                """, com.csitg5g6.focuslearn.entity.Course.class)
                .setParameter("userId", userId).setMaxResults(1).getResultList();
        if (recent.isEmpty()) return null;
        var course = recent.get(0);
        Long courseId = course.getCourseID();
        Long total = entities.createQuery("""
                select count(p) from ContentPage p where p.module.course.courseID = :courseId
                """, Long.class).setParameter("courseId", courseId).getSingleResult();
        Long completed = entities.createQuery("""
                select count(distinct p.page.pageID) from UserProgress p
                where p.user.userID = :userId and p.page.module.course.courseID = :courseId
                    and p.isCompleted = true
                """, Long.class).setParameter("userId", userId).setParameter("courseId", courseId).getSingleResult();
        return new RecentCourse(course.getTitle(), completed, total);
    }

    private int count(Integer value) {
        return value == null ? 0 : value;
    }

    public record Dashboard(String accountId, String username, int currentStreak, int longestStreak,
                            RecentCourse recentCourse, String avatar, Boolean dyslexia, boolean tourPending,
                            List<StudentCatalogService.CourseView> catalog) {}
    public record Streak(int currentStreak, int longestStreak) {}
    public record RecentCourse(String title, long completedPages, long totalPages) {}
}
