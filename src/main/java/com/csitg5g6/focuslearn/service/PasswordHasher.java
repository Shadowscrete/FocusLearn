package com.csitg5g6.focuslearn.service;

import org.springframework.stereotype.Service;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/** PBKDF2-SHA256 password hashing, shared by sign-in and any action that re-checks a password. */
@Service
public class PasswordHasher {
    private static final int ITERATIONS = 600_000;
    private static final String HASH_PREFIX = "pbkdf2-sha256$" + ITERATIONS + "$";
    /** Checked when there is no account, so a missing account takes as long as a wrong password. */
    private static final String DUMMY_HASH = HASH_PREFIX + "AAAAAAAAAAAAAAAAAAAAAA==$"
            + "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
    private final SecureRandom random = new SecureRandom();

    public String hash(String password) {
        byte[] salt = new byte[16];
        random.nextBytes(salt);
        Base64.Encoder encoder = Base64.getEncoder();
        return HASH_PREFIX + encoder.encodeToString(salt) + "$" + encoder.encodeToString(deriveKey(password, salt));
    }

    /** True when the password matches; a null stored hash still costs a full hash and returns false. */
    public boolean matches(String password, String storedHash) {
        boolean known = storedHash != null;
        String hash = known ? storedHash : DUMMY_HASH;
        if (!hash.startsWith(HASH_PREFIX)) return false;
        String[] parts = hash.substring(HASH_PREFIX.length()).split("\\$", -1);
        if (parts.length != 2) return false;
        try {
            Base64.Decoder decoder = Base64.getDecoder();
            byte[] salt = decoder.decode(parts[0]);
            byte[] expected = decoder.decode(parts[1]);
            return salt.length == 16 && expected.length == 32
                    && MessageDigest.isEqual(expected, deriveKey(password, salt)) && known;
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    private byte[] deriveKey(String password, byte[] salt) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Could not hash account password", exception);
        } finally {
            spec.clearPassword();
        }
    }
}
