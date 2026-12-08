package com.csitg5g6.focuslearn.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "user_streak")
public class UserStreak {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) @jakarta.persistence.Column(name = "streak_id")
    private Long streakID;

    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    private Integer currentStreak = 0;
    private Integer longestStreak = 0;
    @jakarta.persistence.Column(name = "last_goal_met_date")
    private LocalDate lastActiveDate;

    public Long getStreakID() {
        return streakID;
    }

    public void setStreakID(Long streakID) {
        this.streakID = streakID;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Integer getCurrentStreak() {
        return currentStreak;
    }

    public void setCurrentStreak(Integer currentStreak) {
        this.currentStreak = currentStreak;
    }

    public Integer getLongestStreak() {
        return longestStreak;
    }

    public void setLongestStreak(Integer longestStreak) {
        this.longestStreak = longestStreak;
    }

    public LocalDate getLastActiveDate() {
        return lastActiveDate;
    }

    public void setLastActiveDate(LocalDate lastActiveDate) {
        this.lastActiveDate = lastActiveDate;
    }
}
