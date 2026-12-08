package com.csitg5g6.focuslearn.service;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fixed-window attempt counters for sign-in and sign-up. Held in memory, so the counts reset when
 * the app restarts and are not shared between instances.
 *
 * <p>Client addresses come from {@code request.getRemoteAddr()}. Behind a reverse proxy every
 * request then shares the proxy's address: set {@code server.forward-headers-strategy=native} only
 * when a trusted proxy sets X-Forwarded-For, never otherwise, or clients could pick their own address.
 */
@Service
public class AuthRateLimiter {
    /** Failed sign-ins allowed per account in one window: the brute-force limit. */
    static final int FAILURES_PER_ACCOUNT = 5;
    static final Duration ACCOUNT_WINDOW = Duration.ofMinutes(15);
    /** Sign-in attempts per address. High, because a school can put a whole class behind one address. */
    static final int LOGINS_PER_ADDRESS = 100;
    static final Duration LOGIN_ADDRESS_WINDOW = Duration.ofMinutes(15);
    static final int REGISTRATIONS_PER_ADDRESS = 30;
    static final Duration REGISTRATION_ADDRESS_WINDOW = Duration.ofHours(1);
    private static final int PRUNE_ABOVE = 10_000;

    private record Window(long startMillis, long lengthMillis, int count) {
        boolean expired(long now) {
            return now - startMillis >= lengthMillis;
        }
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    /** Counts a sign-in attempt from this address; false once the address is over its limit. */
    public boolean allowLoginFrom(String address) {
        return tryAcquire("login-address:" + address, LOGINS_PER_ADDRESS, LOGIN_ADDRESS_WINDOW);
    }

    /** Counts a sign-up attempt from this address; false once the address is over its limit. */
    public boolean allowRegistrationFrom(String address) {
        return tryAcquire("register-address:" + address, REGISTRATIONS_PER_ADDRESS, REGISTRATION_ADDRESS_WINDOW);
    }

    /** True while this account has too many recent wrong passwords to check another one. */
    public boolean accountLocked(String email) {
        Window window = windows.get(accountKey(email));
        return window != null && !window.expired(System.currentTimeMillis()) && window.count() >= FAILURES_PER_ACCOUNT;
    }

    public void recordFailure(String email) {
        increment(accountKey(email), ACCOUNT_WINDOW);
    }

    public void recordSuccess(String email) {
        windows.remove(accountKey(email));
    }

    private static String accountKey(String email) {
        return "account:" + email.toLowerCase(Locale.ROOT);
    }

    private boolean tryAcquire(String key, int limit, Duration length) {
        return increment(key, length) <= limit;
    }

    private int increment(String key, Duration length) {
        long now = System.currentTimeMillis();
        if (windows.size() > PRUNE_ABOVE) windows.values().removeIf(window -> window.expired(now));
        return windows.compute(key, (k, window) -> window == null || window.expired(now)
                ? new Window(now, length.toMillis(), 1)
                : new Window(window.startMillis(), window.lengthMillis(), window.count() + 1)).count();
    }
}
