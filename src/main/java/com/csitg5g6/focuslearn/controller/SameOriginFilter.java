package com.csitg5g6.focuslearn.controller;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.util.Locale;
import java.util.Set;

/**
 * CSRF defence for the session-cookie API: refuses a state-changing /api request that the browser
 * says came from another site. Browsers send Sec-Fetch-Site and Origin on these requests; clients
 * that send neither (curl, tests) are not browsers acting for a signed-in user, so they pass.
 */
@Component
public class SameOriginFilter extends OncePerRequestFilter {
    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS");

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return SAFE_METHODS.contains(request.getMethod()) || !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (crossSite(request)) {
            response.setStatus(403);
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"Cross-site requests are not allowed.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private static boolean crossSite(HttpServletRequest request) {
        String fetchSite = request.getHeader("Sec-Fetch-Site");
        // "same-site" is refused too: a sibling subdomain is not this app.
        if (fetchSite != null) return !fetchSite.equals("same-origin") && !fetchSite.equals("none");
        String origin = request.getHeader("Origin");
        if (origin == null) return false;
        try {
            String host = URI.create(origin).getHost();
            return host == null || !host.toLowerCase(Locale.ROOT).equals(request.getServerName().toLowerCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            return true;
        }
    }
}
