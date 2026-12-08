package com.csitg5g6.focuslearn.service;

import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.entity.UserStreak;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentDashboardService {
    private final EntityManager entities;

    public StudentDashboardService(EntityManager entities) {
        this.entities = entities;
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
        UserStreak streak = findStreak(id);
        LocalDate yesterday = LocalDate.now(zone).minusDays(1);
        int current = streak != null && streak.getLastActiveDate() != null
                && !streak.getLastActiveDate().isBefore(yesterday) ? count(streak.getCurrentStreak()) : 0;
        return new Dashboard(user.getUserID().toString(), user.getUsername(), current,
                streak == null ? 0 : count(streak.getLongestStreak()), recentCourse(id),
                user.getAvatar(), user.getDyslexia(), "tour".equals(user.getOnboardingStage()));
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
                            RecentCourse recentCourse, String avatar, Boolean dyslexia, boolean tourPending) {}
    public record RecentCourse(String title, long completedPages, long totalPages) {}
}
