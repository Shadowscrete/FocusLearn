package com.csitg5g6.focuslearn.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/** Reads the signed-in user's id from the session that RegistrationController starts. */
final class CurrentUser {
    static final String SESSION_KEY = "focuslearnUserId";

    private CurrentUser() {}

    /** The signed-in user's id, or null when nobody is signed in. */
    static Long id(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute(SESSION_KEY) instanceof Long id ? id : null;
    }
}
