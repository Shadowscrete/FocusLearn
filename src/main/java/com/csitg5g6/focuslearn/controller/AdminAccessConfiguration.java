package com.csitg5g6.focuslearn.controller;

import com.csitg5g6.focuslearn.entity.User;
import com.csitg5g6.focuslearn.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration(proxyBeanMethods = false)
public class AdminAccessConfiguration implements WebMvcConfigurer {
    static final String ADMIN_ID = "focuslearnAdminId";

    private final UserRepository users;

    public AdminAccessConfiguration(UserRepository users) {
        this.users = users;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
                Long id = CurrentUser.id(request);
                User user = id == null ? null : users.findById(id).orElse(null);
                if (user == null) {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    return false;
                }
                if (!"ADMIN".equals(user.getRole())) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    return false;
                }
                request.setAttribute(ADMIN_ID, id);
                return true;
            }
        }).addPathPatterns("/api/admin/**");
    }
}
