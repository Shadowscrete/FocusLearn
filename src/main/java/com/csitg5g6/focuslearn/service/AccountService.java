package com.csitg5g6.focuslearn.service;

import com.csitg5g6.focuslearn.entity.User;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {
    private final EntityManager entities;

    public AccountService(EntityManager entities) {
        this.entities = entities;
    }

    /**
     * Deletes a user and every row that points at them. Progress and enrollments are removed first
     * because User does not cascade to them; the accessibility profile and streak cascade from User.
     */
    @Transactional
    public boolean deleteAccount(Long userId) {
        User user = entities.find(User.class, userId);
        if (user == null) return false;
        entities.createQuery("delete from UserProgress p where p.user.userID = :id")
                .setParameter("id", userId).executeUpdate();
        entities.createQuery("delete from Enrollment e where e.user.userID = :id")
                .setParameter("id", userId).executeUpdate();
        entities.remove(user);
        return true;
    }
}
